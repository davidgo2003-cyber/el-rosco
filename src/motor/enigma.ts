/* Enigma: por turnos, cada equipo descifra una palabra en clave. Las pistas restan; si no llega, los demás pueden robarla. Solo puntos y tiempos. */
import type { Fase } from "./tipos";

export const MIN_ENIGMA = 1;
export const MAX_ENIGMA = 4;
export const MIN_RONDAS_ENIGMA = 1;
export const MAX_RONDAS_ENIGMA = 6;
export const MIN_SEGUNDOS_ENIGMA = 30;
export const MAX_SEGUNDOS_ENIGMA = 120;
/** Lo que vale un enigma sin pistas. Cada pista resta uno. */
export const VALOR_ENIGMA = 3;
export const MAX_PISTAS = 2;
/** Tiempo para robar y lo que vale. */
export const REBOTE_MS = 15_000;
export const VALOR_REBOTE = 1;
/** Al corregir se vuelve con al menos este tiempo. */
const MIN_CORRECCION_MS = 5000;

/**
 * "preparado": el reloj está parado. "descifrando": contesta el equipo del turno.
 * "rebote": se acabó su tiempo y los demás pueden robarlo. "resuelto" y "fallado": cómo acabó.
 */
export type PasoEnigma = "preparado" | "descifrando" | "rebote" | "resuelto" | "fallado";

export interface EstadoEnigma {
  fase: Fase;
  equipos: readonly { id: string; puntos: number }[];
  /** Enigmas de cada equipo. */
  rondas: number;
  duracionMs: number;
  /** Turno en juego, desde 0. Es también el número del enigma. */
  turno: number;
  paso: PasoEnigma;
  pistas: number;
  restanteMs: number;
  /** Hora de la última cuenta, o null con el reloj parado. */
  marca: number | null;
  /** Quién lo resolvió y cuánto ganó, con el enigma acabado. */
  ultima: { equipo: string; puntos: number } | null;
  ganadores: readonly string[] | null;
  /** Cómo estaba todo antes de la última jugada, para corregirla. */
  antes: EstadoEnigma | null;
}

export type AccionEnigma =
  | { tipo: "configurar"; equipos: readonly string[]; rondas: number; segundos: number }
  /** En el rebote hay que decir qué equipo lo ha robado. */
  | { tipo: "acierto"; equipo?: string }
  /** rendirse: el equipo del turno no lo saca (pasa al rebote) o nadie lo roba (se acaba). */
  | {
      tipo: "empezar" | "arrancar" | "pista" | "rendirse" | "siguiente" | "corregir" | "pausar" | "reanudar" | "tick" | "volver";
    };

export const enigmaInicial = (): EstadoEnigma => ({
  fase: "configuracion",
  equipos: [],
  rondas: 3,
  duracionMs: 60_000,
  turno: 0,
  paso: "preparado",
  pistas: 0,
  restanteMs: 0,
  marca: null,
  ultima: null,
  ganadores: null,
  antes: null
});

/** El equipo al que le toca. */
export const equipoDelEnigma = ({ equipos, turno }: EstadoEnigma): string =>
  equipos[turno % Math.max(1, equipos.length)]?.id ?? "";

export const turnosDelEnigma = ({ rondas, equipos }: Pick<EstadoEnigma, "rondas" | "equipos">) => rondas * equipos.length;

/** Lo que vale ahora mismo para quien lo resuelva. */
export const valorEnigma = ({ paso, pistas }: Pick<EstadoEnigma, "paso" | "pistas">) =>
  paso === "rebote" ? VALOR_REBOTE : VALOR_ENIGMA - pistas;

const entero = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

const conAntes = (estado: EstadoEnigma): EstadoEnigma => ({ ...estado, antes: { ...estado, antes: null } });

/** Se acaba el tiempo del equipo: si hay más equipos, rebota; si no, se pierde. */
function agotar(estado: EstadoEnigma, ahora: number): EstadoEnigma {
  if (estado.paso === "descifrando" && estado.equipos.length > 1) {
    return { ...estado, paso: "rebote", restanteMs: REBOTE_MS, marca: ahora };
  }
  return { ...estado, paso: "fallado", restanteMs: 0, marca: null };
}

/** Descuenta el tiempo pasado. Si se acaba, rebota o se pierde. */
function alDia(estado: EstadoEnigma, ahora: number): EstadoEnigma {
  if (estado.fase !== "jugando" || estado.marca === null) return estado;
  const pasado = Math.max(0, ahora - estado.marca);
  if (pasado === 0) return estado;
  const nuevo = { ...estado, restanteMs: Math.max(0, estado.restanteMs - pasado), marca: ahora };
  return nuevo.restanteMs > 0 ? nuevo : agotar(conAntes(nuevo), ahora);
}

function alPreparar(estado: EstadoEnigma, turno: number): EstadoEnigma {
  return {
    ...estado,
    turno,
    paso: "preparado",
    pistas: 0,
    restanteMs: estado.duracionMs,
    marca: null,
    ultima: null,
    antes: null
  };
}

function siguiente(estado: EstadoEnigma): EstadoEnigma {
  const turno = estado.turno + 1;
  if (turno < turnosDelEnigma(estado)) return alPreparar(estado, turno);
  // Con empate, ganan todos los empatados
  const mejor = Math.max(...estado.equipos.map((e) => e.puntos));
  const ganadores = estado.equipos.filter((e) => e.puntos === mejor).map((e) => e.id);
  return { ...estado, fase: "fin", marca: null, ganadores, antes: null };
}

const corriendo = (paso: PasoEnigma) => paso === "descifrando" || paso === "rebote";

export function reducirEnigma(estado: EstadoEnigma, accion: AccionEnigma, ahora: number): EstadoEnigma {
  const { fase } = estado;
  const jugando = fase === "jugando";
  switch (accion.tipo) {
    case "configurar": {
      const { equipos, rondas, segundos } = accion;
      const valido =
        !jugando &&
        fase !== "pausa" &&
        equipos.length >= MIN_ENIGMA &&
        equipos.length <= MAX_ENIGMA &&
        new Set(equipos).size === equipos.length &&
        entero(rondas, MIN_RONDAS_ENIGMA, MAX_RONDAS_ENIGMA) &&
        entero(segundos, MIN_SEGUNDOS_ENIGMA, MAX_SEGUNDOS_ENIGMA);
      if (!valido) return estado;
      const nuevo: EstadoEnigma = {
        ...enigmaInicial(),
        equipos: equipos.map((id) => ({ id, puntos: 0 })),
        rondas,
        duracionMs: segundos * 1000
      };
      return { ...alPreparar(nuevo, 0), fase: "listo" };
    }
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando" } : estado;
    case "arrancar":
      if (!jugando || estado.paso !== "preparado") return estado;
      return { ...conAntes(estado), paso: "descifrando", marca: ahora };
    case "tick":
      return alDia(estado, ahora);
    case "pista": {
      if (!jugando || estado.paso !== "descifrando" || estado.pistas >= MAX_PISTAS) return estado;
      const nuevo = alDia(estado, ahora);
      return nuevo.paso === "descifrando" ? { ...conAntes(nuevo), pistas: nuevo.pistas + 1 } : nuevo;
    }
    case "acierto": {
      if (!jugando || !corriendo(estado.paso)) return estado;
      const nuevo = alDia(estado, ahora);
      if (!corriendo(nuevo.paso)) return nuevo;
      const delTurno = equipoDelEnigma(nuevo);
      const equipo = nuevo.paso === "descifrando" ? delTurno : accion.equipo;
      const valido = equipo !== undefined && equipo !== (nuevo.paso === "rebote" ? delTurno : "") && nuevo.equipos.some((e) => e.id === equipo);
      if (!valido) return nuevo;
      const puntos = valorEnigma(nuevo);
      return {
        ...conAntes(nuevo),
        equipos: nuevo.equipos.map((e) => (e.id === equipo ? { ...e, puntos: e.puntos + puntos } : e)),
        paso: "resuelto",
        marca: null,
        ultima: { equipo, puntos }
      };
    }
    case "rendirse": {
      if (!jugando || !corriendo(estado.paso)) return estado;
      const nuevo = alDia(estado, ahora);
      return corriendo(nuevo.paso) ? agotar(conAntes(nuevo), ahora) : nuevo;
    }
    case "siguiente":
      return jugando && (estado.paso === "resuelto" || estado.paso === "fallado") ? siguiente(estado) : estado;
    case "corregir": {
      const { antes } = estado;
      if (!antes || fase === "configuracion" || fase === "fin") return estado;
      // Se vuelve en pausa; si corría el reloj, con algo de tiempo para seguir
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
      return jugando || fase === "configuracion" ? estado : enigmaInicial();
  }
}
