/*
 * Sin pasarse: sale un objeto y cada equipo dice en secreto cuánto cuesta. Gana la ronda quien más se acerca
 * sin pasarse (1 punto); quien lo clava, 3. Solo números: los objetos y sus precios van en el mazo del presentador.
 */
import type { Fase } from "./tipos";

export const MIN_EQUIPOS_PRECIO = 2;
export const MAX_EQUIPOS_PRECIO = 4;
export const MIN_RONDAS_PRECIO = 5;
export const MAX_RONDAS_PRECIO = 15;
export const MIN_SEGUNDOS_PRECIO = 15;
export const MAX_SEGUNDOS_PRECIO = 60;
export const PUNTOS_CERCA = 1;
export const PUNTOS_CLAVADO = 3;
const MAX_APUESTA = 1_000_000;

/** "pensando": se apuntan los precios y corre el reloj. "resultado": se ve el precio y quién gana la ronda. */
export type PasoPrecio = "pensando" | "resultado";

export interface EstadoPrecio {
  fase: Fase;
  equipos: readonly { id: string; puntos: number }[];
  rondas: number;
  duracionMs: number;
  /** Ronda en juego, desde 0. En el desempate sigue contando. */
  ronda: number;
  /** Número del objeto en juego, contando desde el principio de la partida. */
  objeto: number;
  /** Precio del objeto en juego. Lo pone la ventana del presentador al empezar cada ronda. */
  precio: number;
  paso: PasoPrecio;
  /** Lo que ha dicho cada equipo, por su id. Quien no ha dicho nada no está. */
  apuestas: Readonly<Record<string, number>>;
  /** Puntos que ha ganado cada equipo en la ronda, solo en el resultado. */
  ganados: Readonly<Record<string, number>>;
  restanteMs: number;
  marca: number | null;
  /** Los que siguen empatados. null fuera del desempate. */
  empatados: readonly string[] | null;
  ganadores: readonly string[] | null;
  antes: EstadoPrecio | null;
}

export type AccionPrecio =
  | { tipo: "configurar"; equipos: readonly string[]; rondas: number; segundos: number; precio: number }
  | { tipo: "apostar"; equipo: string; cantidad: number }
  | { tipo: "quitar"; equipo: string }
  /** siguiente: la ronda siguiente, con el precio de su objeto. */
  | { tipo: "siguiente"; precio: number }
  | { tipo: "empezar" | "revelar" | "corregir" | "pausar" | "reanudar" | "tick" | "volver" };

export const precioInicial = (): EstadoPrecio => ({
  fase: "configuracion",
  equipos: [],
  rondas: 8,
  duracionMs: 30_000,
  ronda: 0,
  objeto: 0,
  precio: 0,
  paso: "pensando",
  apuestas: {},
  ganados: {},
  restanteMs: 0,
  marca: null,
  empatados: null,
  ganadores: null,
  antes: null
});

const entero = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

/** Los que juegan la ronda: todos o, en el desempate, los empatados. */
export const enRonda = (estado: EstadoPrecio): readonly string[] => estado.empatados ?? estado.equipos.map((e) => e.id);

/**
 * Puntos de una ronda: quien clava el precio se lleva 3; si nadie lo clava, el más cercano sin pasarse, 1.
 * Con empate, todos los empatados. Si todos se pasan, nadie.
 */
export function puntosDeRonda(apuestas: Readonly<Record<string, number>>, precio: number): Record<string, number> {
  const validas = Object.entries(apuestas).filter(([, a]) => a <= precio);
  if (validas.length === 0) return {};
  const clavados = validas.filter(([, a]) => a === precio);
  if (clavados.length > 0) return Object.fromEntries(clavados.map(([id]) => [id, PUNTOS_CLAVADO]));
  const mejor = Math.max(...validas.map(([, a]) => a));
  return Object.fromEntries(validas.filter(([, a]) => a === mejor).map(([id]) => [id, PUNTOS_CERCA]));
}

const conAntes = (estado: EstadoPrecio): EstadoPrecio => ({ ...estado, antes: { ...estado, antes: null } });

/** Se destapa el precio y se reparten los puntos. */
function revelar(estado: EstadoPrecio): EstadoPrecio {
  const ganados = puntosDeRonda(estado.apuestas, estado.precio);
  return {
    ...estado,
    paso: "resultado",
    marca: null,
    restanteMs: 0,
    ganados,
    equipos: estado.equipos.map((e) => ({ ...e, puntos: e.puntos + (ganados[e.id] ?? 0) }))
  };
}

function alDia(estado: EstadoPrecio, ahora: number): EstadoPrecio {
  if (estado.fase !== "jugando" || estado.marca === null) return estado;
  const pasado = Math.max(0, ahora - estado.marca);
  if (pasado === 0) return estado;
  const nuevo = { ...estado, restanteMs: Math.max(0, estado.restanteMs - pasado), marca: ahora };
  // Al acabarse el tiempo se destapa con lo que haya
  return nuevo.restanteMs > 0 ? nuevo : revelar(conAntes(nuevo));
}

const alEmpezarRonda = (estado: EstadoPrecio, precio: number, ahora: number | null): EstadoPrecio => ({
  ...estado,
  precio,
  paso: "pensando",
  apuestas: {},
  ganados: {},
  restanteMs: estado.duracionMs,
  marca: ahora,
  antes: null
});

function siguiente(estado: EstadoPrecio, precio: number, ahora: number): EstadoPrecio {
  const otra = { ...estado, ronda: estado.ronda + 1, objeto: estado.objeto + 1 };
  if (otra.ronda < estado.rondas && !estado.empatados) return alEmpezarRonda(otra, precio, ahora);
  // Fin de las rondas (o de una ronda de desempate): o hay ganador o desempatan los mejores
  const aspiran = estado.equipos.filter((e) => enRonda(estado).includes(e.id));
  const mejor = Math.max(...aspiran.map((e) => e.puntos));
  const lideres = aspiran.filter((e) => e.puntos === mejor).map((e) => e.id);
  if (lideres.length > 1) return alEmpezarRonda({ ...otra, empatados: lideres }, precio, ahora);
  return { ...estado, fase: "fin", marca: null, ganadores: lideres, antes: null };
}

export function reducirPrecio(estado: EstadoPrecio, accion: AccionPrecio, ahora: number): EstadoPrecio {
  const { fase } = estado;
  const jugando = fase === "jugando";
  switch (accion.tipo) {
    case "configurar": {
      const { equipos, rondas, segundos, precio } = accion;
      const valido =
        !jugando &&
        fase !== "pausa" &&
        equipos.length >= MIN_EQUIPOS_PRECIO &&
        equipos.length <= MAX_EQUIPOS_PRECIO &&
        new Set(equipos).size === equipos.length &&
        entero(rondas, MIN_RONDAS_PRECIO, MAX_RONDAS_PRECIO) &&
        entero(segundos, MIN_SEGUNDOS_PRECIO, MAX_SEGUNDOS_PRECIO) &&
        entero(precio, 1, MAX_APUESTA);
      if (!valido) return estado;
      const nuevo = { ...precioInicial(), equipos: equipos.map((id) => ({ id, puntos: 0 })), rondas, duracionMs: segundos * 1000 };
      return { ...alEmpezarRonda(nuevo, precio, null), fase: "listo" };
    }
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando", marca: ahora } : estado;
    case "tick":
      return alDia(estado, ahora);
    case "apostar":
    case "quitar": {
      if (!jugando || estado.paso !== "pensando") return estado;
      const nuevo = alDia(estado, ahora);
      if (nuevo.paso !== "pensando" || !enRonda(nuevo).includes(accion.equipo)) return nuevo;
      const { [accion.equipo]: _, ...resto } = nuevo.apuestas;
      if (accion.tipo === "quitar") return { ...nuevo, apuestas: resto };
      if (!entero(accion.cantidad, 0, MAX_APUESTA)) return nuevo;
      return { ...nuevo, apuestas: { ...resto, [accion.equipo]: accion.cantidad } };
    }
    case "revelar":
      if (!jugando || estado.paso !== "pensando") return estado;
      return revelar(conAntes(alDia(estado, ahora)));
    case "siguiente":
      if (!jugando || estado.paso !== "resultado" || !entero(accion.precio, 1, MAX_APUESTA)) return estado;
      return siguiente(estado, accion.precio, ahora);
    case "corregir": {
      // Deshace el destape: vuelve a la ronda en pausa, con las apuestas puestas y algo de tiempo
      const { antes } = estado;
      if (!antes || estado.paso !== "resultado" || (fase !== "jugando" && fase !== "pausa")) return estado;
      return { ...antes, fase: "pausa", marca: null, restanteMs: Math.max(10_000, antes.restanteMs) };
    }
    case "pausar": {
      const nuevo = alDia(estado, ahora);
      return jugando && nuevo.fase === "jugando" ? { ...nuevo, fase: "pausa", marca: null } : nuevo;
    }
    case "reanudar":
      if (fase !== "pausa") return estado;
      return { ...estado, fase: "jugando", marca: estado.paso === "pensando" ? ahora : null };
    case "volver":
      return jugando || fase === "configuracion" ? estado : precioInicial();
  }
}
