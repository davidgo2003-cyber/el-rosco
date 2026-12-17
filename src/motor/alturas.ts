/* Cinco alturas: tablero de categorías con cinco alturas. Por turnos, cada equipo elige una carta; si falla, los demás pueden robarla. Solo números. */
import type { Fase } from "./tipos";

export const MIN_ALTURAS = 1;
export const MAX_ALTURAS = 4;
export const CARTAS = 25;
/** Alturas por categoría: la carta n vale (n % 5) + 1. */
const POR_CATEGORIA = 5;
export const MIN_RONDAS_ALTURAS = 1;
export const MIN_SEGUNDOS_ALTURAS = 10;
export const MAX_SEGUNDOS_ALTURAS = 60;
/** Tiempo para robar. */
export const ROBO_ALTURAS_MS = 10_000;
/** Al corregir se vuelve con al menos este tiempo. */
const MIN_CORRECCION_MS = 5000;

/** Rondas posibles: cada equipo elige una carta por ronda y no puede haber más cartas que las del tablero. */
export const maxRondas = (equipos: number) => Math.min(10, Math.floor(CARTAS / Math.max(1, equipos)));

/** Lo que vale cada carta: su altura, de 1 a 5. */
export const valorCarta = (carta: number) => (carta % POR_CATEGORIA) + 1;
/** Robarla vale la mitad, redondeando hacia arriba. */
export const valorRobo = (carta: number) => Math.ceil(valorCarta(carta) / 2);

/**
 * "eligiendo": el equipo del turno elige carta. "respondiendo": contesta. "robo": falló y los demás pueden robarla.
 * "resultado": la carta está resuelta.
 */
export type PasoAlturas = "eligiendo" | "respondiendo" | "robo" | "resultado";

/** Cómo acabó cada carta: libre, ganada por un equipo o perdida. */
export type EstadoCarta = { equipo: string } | "perdida" | null;

export interface EstadoAlturas {
  fase: Fase;
  equipos: readonly { id: string; puntos: number }[];
  rondas: number;
  duracionMs: number;
  turno: number;
  paso: PasoAlturas;
  cartas: readonly EstadoCarta[];
  /** La carta en juego, o null eligiendo. */
  carta: number | null;
  restanteMs: number;
  marca: number | null;
  /** Quién se llevó la última carta y cuánto, o null si se perdió. */
  ultima: { equipo: string; puntos: number } | null;
  ganadores: readonly string[] | null;
  antes: EstadoAlturas | null;
}

export type AccionAlturas =
  | { tipo: "configurar"; equipos: readonly string[]; rondas: number; segundos: number }
  | { tipo: "elegir"; carta: number }
  /** En el robo hay que decir qué equipo la ha robado. */
  | { tipo: "acierto"; equipo?: string }
  /** fallo: el equipo del turno falla (pasa al robo) o nadie la roba. */
  | { tipo: "empezar" | "fallo" | "siguiente" | "corregir" | "pausar" | "reanudar" | "tick" | "volver" };

export const alturasInicial = (): EstadoAlturas => ({
  fase: "configuracion",
  equipos: [],
  rondas: 5,
  duracionMs: 30_000,
  turno: 0,
  paso: "eligiendo",
  cartas: Array.from({ length: CARTAS }, () => null),
  carta: null,
  restanteMs: 0,
  marca: null,
  ultima: null,
  ganadores: null,
  antes: null
});

export const equipoDeAlturas = ({ equipos, turno }: EstadoAlturas): string =>
  equipos[turno % Math.max(1, equipos.length)]?.id ?? "";

export const turnosDeAlturas = ({ rondas, equipos }: Pick<EstadoAlturas, "rondas" | "equipos">) => rondas * equipos.length;

const entero = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
const conAntes = (estado: EstadoAlturas): EstadoAlturas => ({ ...estado, antes: { ...estado, antes: null } });
const corriendo = (paso: PasoAlturas) => paso === "respondiendo" || paso === "robo";

/** La carta se queda para alguien, o se pierde. */
function resolver(estado: EstadoAlturas, equipo: string | null, puntos: number): EstadoAlturas {
  const carta = estado.carta!;
  return {
    ...estado,
    equipos: estado.equipos.map((e) => (e.id === equipo ? { ...e, puntos: e.puntos + puntos } : e)),
    cartas: estado.cartas.map((c, i) => (i === carta ? (equipo ? { equipo } : "perdida") : c)),
    paso: "resultado",
    restanteMs: 0,
    marca: null,
    ultima: equipo ? { equipo, puntos } : null
  };
}

/** Falla el equipo del turno: si hay más equipos, pueden robarla; si no, se pierde. */
function fallar(estado: EstadoAlturas, ahora: number): EstadoAlturas {
  if (estado.paso === "respondiendo" && estado.equipos.length > 1) {
    return { ...estado, paso: "robo", restanteMs: ROBO_ALTURAS_MS, marca: ahora };
  }
  return resolver(estado, null, 0);
}

function alDia(estado: EstadoAlturas, ahora: number): EstadoAlturas {
  if (estado.fase !== "jugando" || estado.marca === null) return estado;
  const pasado = Math.max(0, ahora - estado.marca);
  if (pasado === 0) return estado;
  const nuevo = { ...estado, restanteMs: Math.max(0, estado.restanteMs - pasado), marca: ahora };
  return nuevo.restanteMs > 0 ? nuevo : fallar(conAntes(nuevo), ahora);
}

function siguiente(estado: EstadoAlturas): EstadoAlturas {
  const turno = estado.turno + 1;
  const quedan = estado.cartas.some((c) => c === null);
  if (turno < turnosDeAlturas(estado) && quedan) {
    return { ...estado, turno, paso: "eligiendo", carta: null, ultima: null, antes: null };
  }
  // Con empate, ganan todos los empatados
  const mejor = Math.max(...estado.equipos.map((e) => e.puntos));
  const ganadores = estado.equipos.filter((e) => e.puntos === mejor).map((e) => e.id);
  return { ...estado, fase: "fin", marca: null, ganadores, antes: null };
}

export function reducirAlturas(estado: EstadoAlturas, accion: AccionAlturas, ahora: number): EstadoAlturas {
  const { fase } = estado;
  const jugando = fase === "jugando";
  switch (accion.tipo) {
    case "configurar": {
      const { equipos, rondas, segundos } = accion;
      const valido =
        !jugando &&
        fase !== "pausa" &&
        equipos.length >= MIN_ALTURAS &&
        equipos.length <= MAX_ALTURAS &&
        new Set(equipos).size === equipos.length &&
        entero(rondas, MIN_RONDAS_ALTURAS, maxRondas(equipos.length)) &&
        entero(segundos, MIN_SEGUNDOS_ALTURAS, MAX_SEGUNDOS_ALTURAS);
      if (!valido) return estado;
      return {
        ...alturasInicial(),
        fase: "listo",
        equipos: equipos.map((id) => ({ id, puntos: 0 })),
        rondas,
        duracionMs: segundos * 1000
      };
    }
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando" } : estado;
    case "elegir": {
      const { carta } = accion;
      if (!jugando || estado.paso !== "eligiendo" || !entero(carta, 0, CARTAS - 1) || estado.cartas[carta] !== null) return estado;
      return { ...conAntes(estado), paso: "respondiendo", carta, restanteMs: estado.duracionMs, marca: ahora };
    }
    case "tick":
      return alDia(estado, ahora);
    case "acierto": {
      if (!jugando || !corriendo(estado.paso)) return estado;
      const nuevo = alDia(estado, ahora);
      if (!corriendo(nuevo.paso)) return nuevo;
      const delTurno = equipoDeAlturas(nuevo);
      const robo = nuevo.paso === "robo";
      const equipo = robo ? accion.equipo : delTurno;
      if (!equipo || (robo && equipo === delTurno) || !nuevo.equipos.some((e) => e.id === equipo)) return nuevo;
      const carta = nuevo.carta!;
      return resolver(conAntes(nuevo), equipo, robo ? valorRobo(carta) : valorCarta(carta));
    }
    case "fallo": {
      if (!jugando || !corriendo(estado.paso)) return estado;
      const nuevo = alDia(estado, ahora);
      return corriendo(nuevo.paso) ? fallar(conAntes(nuevo), ahora) : nuevo;
    }
    case "siguiente":
      return jugando && estado.paso === "resultado" ? siguiente(estado) : estado;
    case "corregir": {
      const { antes } = estado;
      if (!antes || fase === "configuracion" || fase === "fin") return estado;
      const vuelto = { ...antes, fase: "pausa" as const, marca: null };
      if (!corriendo(vuelto.paso)) return vuelto;
      return { ...vuelto, restanteMs: Math.max(MIN_CORRECCION_MS, antes.restanteMs) };
    }
    case "pausar": {
      const nuevo = alDia(estado, ahora);
      return jugando && nuevo.fase === "jugando" ? { ...nuevo, fase: "pausa", marca: null } : nuevo;
    }
    case "reanudar":
      if (fase !== "pausa") return estado;
      return { ...estado, fase: "jugando", marca: corriendo(estado.paso) ? ahora : null };
    case "volver":
      return jugando || fase === "configuracion" ? estado : alturasInicial();
  }
}
