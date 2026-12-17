/* Desactiva la Bomba: cada equipo, en su turno, se enfrenta a bombas cada vez más difíciles. Cada acierto corta un cable. Solo números, sin preguntas. */
import type { Fase } from "./tipos";

export const MIN_DESACTIVA = 1;
export const MAX_DESACTIVA = 4;
export const MIN_RONDAS_BOMBA = 1;
export const MAX_RONDAS_BOMBA = 3;
export const MIN_BOMBAS = 2;
export const MAX_BOMBAS = 5;
export const MIN_SEGUNDOS_BOMBA = 30;
export const MAX_SEGUNDOS_BOMBA = 120;
/** Un fallo quita este tiempo a la cuenta atrás. */
export const CASTIGO_MS = 10_000;
/** Al corregir se vuelve a la bomba con al menos este tiempo. */
const MIN_CORRECCION_MS = 5000;

/** Cables de cada bomba: la primera tiene 3 y cada una, uno más. */
export const cablesDe = (bomba: number) => 3 + bomba;

/** Cuánto se lleva el equipo por desactivar cada bomba: la primera 1, la segunda 2... */
export const valorDe = (bomba: number) => bomba + 1;

/**
 * "preparada": el reloj está parado. "desactivando": corre la cuenta atrás.
 * "desactivada" y "explotada": cómo acabó la bomba.
 */
export type PasoBomba = "preparada" | "desactivando" | "desactivada" | "explotada";

export interface EstadoDesactiva {
  fase: Fase;
  equipos: readonly { id: string; puntos: number }[];
  /** Turnos de cada equipo. */
  rondas: number;
  /** Bombas de cada turno. */
  bombas: number;
  duracionMs: number;
  /** Turno en juego, desde 0. */
  turno: number;
  /** Bomba en juego dentro del turno, desde 0. */
  bomba: number;
  cortados: number;
  paso: PasoBomba;
  /** Número de la pregunta en juego, contando desde el principio de la partida. */
  pregunta: number;
  /** Lo último que pasó en la bomba, para la animación. */
  ultima: "acierto" | "fallo" | null;
  restanteMs: number;
  /** Hora de la última cuenta, o null con el reloj parado. */
  marca: number | null;
  ganadores: readonly string[] | null;
  /** Cómo estaba todo antes de la última jugada, para corregirla. */
  antes: EstadoDesactiva | null;
}

export type AccionDesactiva =
  | { tipo: "configurar"; equipos: readonly string[]; rondas: number; bombas: number; segundos: number }
  /** arrancar: empieza la cuenta atrás de la bomba. siguiente: la bomba siguiente o el equipo siguiente. */
  | {
      tipo: "empezar" | "arrancar" | "acierto" | "fallo" | "siguiente" | "corregir" | "pausar" | "reanudar" | "tick" | "volver";
    };

export const desactivaInicial = (): EstadoDesactiva => ({
  fase: "configuracion",
  equipos: [],
  rondas: 1,
  bombas: 3,
  duracionMs: 60_000,
  turno: 0,
  bomba: 0,
  cortados: 0,
  paso: "preparada",
  pregunta: 0,
  ultima: null,
  restanteMs: 0,
  marca: null,
  ganadores: null,
  antes: null
});

/** El equipo al que le toca. */
export const equipoConBomba = ({ equipos, turno }: EstadoDesactiva): string =>
  equipos[turno % Math.max(1, equipos.length)]?.id ?? "";

/** Turnos que tiene la partida. */
export const turnosDe = ({ rondas, equipos }: Pick<EstadoDesactiva, "rondas" | "equipos">) => rondas * equipos.length;

const entero = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

const conAntes = (estado: EstadoDesactiva): EstadoDesactiva => ({ ...estado, antes: { ...estado, antes: null } });

const explotar = (estado: EstadoDesactiva): EstadoDesactiva => ({
  ...estado,
  paso: "explotada",
  restanteMs: 0,
  marca: null
});

/** Descuenta el tiempo pasado. Si se acaba, la bomba explota. */
function alDia(estado: EstadoDesactiva, ahora: number): EstadoDesactiva {
  if (estado.fase !== "jugando" || estado.marca === null) return estado;
  const pasado = Math.max(0, ahora - estado.marca);
  if (pasado === 0) return estado;
  const nuevo = { ...estado, restanteMs: Math.max(0, estado.restanteMs - pasado), marca: ahora };
  return nuevo.restanteMs > 0 ? nuevo : explotar(conAntes(nuevo));
}

/** Prepara una bomba: la pregunta que quedó sin contestar no vuelve a salir. */
function alPreparar(estado: EstadoDesactiva, turno: number, bomba: number): EstadoDesactiva {
  const sigue = estado.paso === "explotada" ? estado.pregunta + 1 : estado.pregunta;
  return {
    ...estado,
    turno,
    bomba,
    cortados: 0,
    paso: "preparada",
    pregunta: sigue,
    ultima: null,
    restanteMs: estado.duracionMs,
    marca: null,
    antes: null
  };
}

function siguiente(estado: EstadoDesactiva): EstadoDesactiva {
  if (estado.paso === "desactivada" && estado.bomba + 1 < estado.bombas) {
    return alPreparar(estado, estado.turno, estado.bomba + 1);
  }
  const turno = estado.turno + 1;
  if (turno < turnosDe(estado)) return alPreparar(estado, turno, 0);
  // Con empate, ganan todos los empatados
  const mejor = Math.max(...estado.equipos.map((e) => e.puntos));
  const ganadores = estado.equipos.filter((e) => e.puntos === mejor).map((e) => e.id);
  return { ...estado, fase: "fin", marca: null, ganadores, antes: null };
}

function contestar(estado: EstadoDesactiva, ahora: number, acierto: boolean): EstadoDesactiva {
  if (estado.fase !== "jugando" || estado.paso !== "desactivando") return estado;
  const nuevo = alDia(estado, ahora);
  if (nuevo.paso !== "desactivando") return nuevo;
  const base = { ...conAntes(nuevo), pregunta: nuevo.pregunta + 1, ultima: acierto ? ("acierto" as const) : ("fallo" as const) };
  if (!acierto) {
    const restanteMs = Math.max(0, nuevo.restanteMs - CASTIGO_MS);
    return restanteMs > 0 ? { ...base, restanteMs } : explotar({ ...base, pregunta: nuevo.pregunta });
  }
  const cortados = nuevo.cortados + 1;
  if (cortados < cablesDe(nuevo.bomba)) return { ...base, cortados };
  const quien = equipoConBomba(nuevo);
  return {
    ...base,
    cortados,
    paso: "desactivada",
    marca: null,
    equipos: nuevo.equipos.map((e) => (e.id === quien ? { ...e, puntos: e.puntos + valorDe(nuevo.bomba) } : e))
  };
}

export function reducirDesactiva(estado: EstadoDesactiva, accion: AccionDesactiva, ahora: number): EstadoDesactiva {
  const { fase } = estado;
  const jugando = fase === "jugando";
  switch (accion.tipo) {
    case "configurar": {
      const { equipos, rondas, bombas, segundos } = accion;
      const valido =
        !jugando &&
        fase !== "pausa" &&
        equipos.length >= MIN_DESACTIVA &&
        equipos.length <= MAX_DESACTIVA &&
        new Set(equipos).size === equipos.length &&
        entero(rondas, MIN_RONDAS_BOMBA, MAX_RONDAS_BOMBA) &&
        entero(bombas, MIN_BOMBAS, MAX_BOMBAS) &&
        entero(segundos, MIN_SEGUNDOS_BOMBA, MAX_SEGUNDOS_BOMBA);
      if (!valido) return estado;
      const nuevo: EstadoDesactiva = {
        ...desactivaInicial(),
        equipos: equipos.map((id) => ({ id, puntos: 0 })),
        rondas,
        bombas,
        duracionMs: segundos * 1000
      };
      return { ...alPreparar(nuevo, 0, 0), fase: "listo" };
    }
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando" } : estado;
    case "arrancar":
      if (!jugando || estado.paso !== "preparada") return estado;
      return { ...conAntes(estado), paso: "desactivando", marca: ahora };
    case "tick":
      return alDia(estado, ahora);
    case "acierto":
      return contestar(estado, ahora, true);
    case "fallo":
      return contestar(estado, ahora, false);
    case "siguiente":
      return jugando && (estado.paso === "desactivada" || estado.paso === "explotada") ? siguiente(estado) : estado;
    case "corregir": {
      const { antes } = estado;
      if (!antes || fase === "configuracion" || fase === "fin") return estado;
      // Se vuelve en pausa; si la bomba corría, con algo de tiempo para seguir
      const vuelto = { ...antes, fase: "pausa" as const, marca: null };
      if (vuelto.paso !== "desactivando") return vuelto;
      return { ...vuelto, restanteMs: Math.max(MIN_CORRECCION_MS, antes.restanteMs) };
    }
    case "pausar": {
      const nuevo = alDia(estado, ahora);
      return jugando && nuevo.fase === "jugando" ? { ...nuevo, fase: "pausa", marca: null } : nuevo;
    }
    case "reanudar":
      if (fase !== "pausa") return estado;
      return { ...estado, fase: "jugando", marca: estado.paso === "desactivando" ? ahora : null };
    case "volver":
      return jugando || fase === "configuracion" ? estado : desactivaInicial();
  }
}
