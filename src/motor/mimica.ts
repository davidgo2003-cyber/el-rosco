/*
 * Mímica Contrarreloj: por turnos, cada equipo representa tantas palabras como pueda. Solo cuentas y tiempos, sin las palabras.
 * Palabras vetadas usa las mismas reglas, más «vetada»: se dijo una palabra prohibida, resta 1 y sale la siguiente.
 */
import type { Fase } from "./tipos";

export const MIN_MIMICA = 2;
export const MAX_MIMICA = 4;
export const MIN_TURNOS = 1;
export const MAX_TURNOS = 5;
export const MIN_SEGUNDOS_MIMICA = 30;
export const MAX_SEGUNDOS_MIMICA = 120;
/** Al corregir se vuelve al turno con al menos este tiempo. */
const MIN_CORRECCION_MS = 5000;

/** "preparado": el equipo se coloca y el reloj está parado. "actuando": corre el tiempo. */
export type PasoMimica = "preparado" | "actuando" | "resultado";

export interface EstadoMimica {
  fase: Fase;
  equipos: readonly { id: string; puntos: number }[];
  /** Turnos de cada equipo, sin los de desempate. */
  turnos: number;
  duracionMs: number;
  /** Turno en juego, desde 0. En el desempate vuelve a empezar. */
  turno: number;
  paso: PasoMimica;
  /** Número de la palabra en juego, contando desde el principio de la partida. */
  palabra: number;
  /** Números de las palabras acertadas y pasadas en este turno. */
  aciertos: readonly number[];
  pasadas: readonly number[];
  /** Solo en Palabras vetadas: las que se perdieron por decir una vetada. Cada una resta 1. */
  vetadas: readonly number[];
  restanteMs: number;
  /** Hora de la última cuenta, o null con el reloj parado. */
  marca: number | null;
  /** Los que siguen empatados. null fuera del desempate. */
  empatados: readonly string[] | null;
  ganadores: readonly string[] | null;
  /** Cómo estaba todo antes de la última jugada, para corregirla. */
  antes: EstadoMimica | null;
}

export type AccionMimica =
  | { tipo: "configurar"; equipos: readonly string[]; turnos: number; segundos: number }
  /** empezar: la partida. arrancar: el reloj del turno. siguiente: pasa al equipo que toca. */
  | {
      tipo:
        | "empezar"
        | "arrancar"
        | "acierto"
        | "pasar"
        | "vetada"
        | "siguiente"
        | "corregir"
        | "pausar"
        | "reanudar"
        | "tick"
        | "volver";
    };

export const mimicaInicial = (): EstadoMimica => ({
  fase: "configuracion",
  equipos: [],
  turnos: 2,
  duracionMs: 60_000,
  turno: 0,
  paso: "preparado",
  palabra: 0,
  aciertos: [],
  pasadas: [],
  vetadas: [],
  restanteMs: 0,
  marca: null,
  empatados: null,
  ganadores: null,
  antes: null
});

/** Los que juegan en este tramo: todos o, en el desempate, los empatados. */
const enLiza = ({ empatados, equipos }: EstadoMimica): readonly string[] => empatados ?? equipos.map((e) => e.id);

/** El equipo al que le toca. */
export const equipoEnJuego = (estado: EstadoMimica): string => {
  const lista = enLiza(estado);
  return lista[estado.turno % lista.length] ?? "";
};

/** Turnos que tiene el tramo: todos los de la partida o una vuelta en el desempate. */
const turnosDelTramo = (estado: EstadoMimica) =>
  estado.empatados ? estado.empatados.length : estado.turnos * estado.equipos.length;

const entero = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

const conAntes = (estado: EstadoMimica): EstadoMimica => ({ ...estado, antes: { ...estado, antes: null } });

/** Se acaba el turno: suma lo acertado. La palabra en juego se queda en el aire. */
function cerrar(estado: EstadoMimica): EstadoMimica {
  const quien = equipoEnJuego(estado);
  const suma = estado.aciertos.length - estado.vetadas.length;
  return {
    ...estado,
    equipos: estado.equipos.map((e) => (e.id === quien ? { ...e, puntos: e.puntos + suma } : e)),
    paso: "resultado",
    restanteMs: 0,
    marca: null
  };
}

/** Descuenta el tiempo pasado. Si se acaba, se cierra el turno. */
function alDia(estado: EstadoMimica, ahora: number): EstadoMimica {
  if (estado.fase !== "jugando" || estado.marca === null) return estado;
  const pasado = Math.max(0, ahora - estado.marca);
  if (pasado === 0) return estado;
  const nuevo = { ...estado, restanteMs: Math.max(0, estado.restanteMs - pasado), marca: ahora };
  return nuevo.restanteMs > 0 ? nuevo : cerrar(conAntes(nuevo));
}

/** Prepara un turno: la palabra que se quedó en el aire no vuelve a salir. */
function alPreparar(estado: EstadoMimica, turno: number): EstadoMimica {
  const sigue = estado.paso === "resultado" ? estado.palabra + 1 : estado.palabra;
  return {
    ...estado,
    turno,
    paso: "preparado",
    palabra: sigue,
    aciertos: [],
    pasadas: [],
    vetadas: [],
    restanteMs: estado.duracionMs,
    marca: null,
    antes: null
  };
}

function siguiente(estado: EstadoMimica): EstadoMimica {
  const turno = estado.turno + 1;
  if (turno < turnosDelTramo(estado)) return alPreparar(estado, turno);
  const aspiran = estado.equipos.filter((e) => enLiza(estado).includes(e.id));
  const mejor = Math.max(...aspiran.map((e) => e.puntos));
  const lideres = aspiran.filter((e) => e.puntos === mejor).map((e) => e.id);
  if (lideres.length > 1) return alPreparar({ ...estado, empatados: lideres }, 0);
  return { ...estado, fase: "fin", marca: null, ganadores: lideres, antes: null };
}

/** Acertar, pasar o decir una vetada: la palabra queda apuntada y sale la siguiente. */
function resolver(estado: EstadoMimica, ahora: number, como: "aciertos" | "pasadas" | "vetadas"): EstadoMimica {
  if (estado.fase !== "jugando" || estado.paso !== "actuando") return estado;
  const nuevo = alDia(estado, ahora);
  if (nuevo.paso !== "actuando") return nuevo;
  const { palabra } = nuevo;
  return {
    ...conAntes(nuevo),
    palabra: palabra + 1,
    [como]: [...nuevo[como], palabra]
  };
}

export function reducirMimica(estado: EstadoMimica, accion: AccionMimica, ahora: number): EstadoMimica {
  const { fase } = estado;
  const jugando = fase === "jugando";
  switch (accion.tipo) {
    case "configurar": {
      const { equipos, turnos, segundos } = accion;
      const valido =
        !jugando &&
        fase !== "pausa" &&
        equipos.length >= MIN_MIMICA &&
        equipos.length <= MAX_MIMICA &&
        new Set(equipos).size === equipos.length &&
        entero(turnos, MIN_TURNOS, MAX_TURNOS) &&
        entero(segundos, MIN_SEGUNDOS_MIMICA, MAX_SEGUNDOS_MIMICA);
      if (!valido) return estado;
      const nuevo: EstadoMimica = {
        ...mimicaInicial(),
        equipos: equipos.map((id) => ({ id, puntos: 0 })),
        turnos,
        duracionMs: segundos * 1000
      };
      return { ...alPreparar(nuevo, 0), fase: "listo" };
    }
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando" } : estado;
    case "arrancar":
      if (!jugando || estado.paso !== "preparado") return estado;
      return { ...conAntes(estado), paso: "actuando", marca: ahora };
    case "tick":
      return alDia(estado, ahora);
    case "acierto":
      return resolver(estado, ahora, "aciertos");
    case "pasar":
      return resolver(estado, ahora, "pasadas");
    case "vetada":
      return resolver(estado, ahora, "vetadas");
    case "siguiente":
      return jugando && estado.paso === "resultado" ? siguiente(estado) : estado;
    case "corregir": {
      const { antes } = estado;
      if (!antes || fase === "configuracion" || fase === "fin") return estado;
      // Se vuelve en pausa; si estaba actuando, con algo de tiempo para seguir
      const vuelto = { ...antes, fase: "pausa" as const, marca: null };
      if (vuelto.paso !== "actuando") return vuelto;
      return { ...vuelto, restanteMs: Math.max(MIN_CORRECCION_MS, antes.restanteMs) };
    }
    case "pausar": {
      const nuevo = alDia(estado, ahora);
      return jugando && nuevo.fase === "jugando" ? { ...nuevo, fase: "pausa", marca: null } : nuevo;
    }
    case "reanudar":
      if (fase !== "pausa") return estado;
      return { ...estado, fase: "jugando", marca: estado.paso === "actuando" ? ahora : null };
    case "volver":
      return jugando || fase === "configuracion" ? estado : mimicaInicial();
  }
}
