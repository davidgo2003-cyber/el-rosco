/* Mecha corta: la bomba pasa de mano en mano y explota si nadie acierta a tiempo. Sin preguntas ni nombres. */
import type { Fase } from "./tipos";

export const MIN_JUGADORES = 2;
/** También en electron/minijuegos.js. Un test comprueba que coincide. */
export const MAX_JUGADORES = 12;

/** Pausas antes de que arda la mecha: al empezar, al pasar la bomba y tras una explosión. */
export const ESPERA_INICIO_MS = 3000;
export const ESPERA_ACIERTO_MS = 1500;
export const ESPERA_EXPLOSION_MS = 4500;

/** En cada vuelta la mecha se acorta un poco, hasta la mitad. */
const RITMO = 0.92;
const TOPE = 0.5;

export interface JugadorMecha {
  id: string;
  vidas: number;
}

export interface EstadoMecha {
  fase: Fase;
  duracionMs: number;
  jugadores: readonly JugadorMecha[];
  /** Quién tiene la bomba, por su sitio en la lista. null al acabar. */
  turno: number | null;
  vuelta: number;
  /** Número de la pregunta en juego. Cambia cada vez que la bomba pasa o explota. */
  pregunta: number;
  esperaMs: number;
  /** Lo que dura esta mecha entera y lo que le queda. */
  mechaMs: number;
  restanteMs: number;
  /** Lo último que ha pasado, con la pregunta a la que se refiere. */
  ultima: { tipo: "acierto" | "explosion"; jugador: number; pregunta: number } | null;
  marca: number | null;
}

export type AccionMecha =
  | { tipo: "configurar"; jugadores: readonly string[]; vidas: number; duracionMs: number }
  | { tipo: "acierto"; jugador: string; pregunta: number }
  /** Deja la partida: pierde todas las vidas. */
  | { tipo: "abandonar"; jugador: string }
  /** Devuelve la vida de la última explosión, por si la respuesta era buena. */
  | { tipo: "perdonar" }
  | { tipo: "empezar" | "pausar" | "reanudar" | "tick" | "volver" };

export const mechaInicial = (): EstadoMecha => ({
  fase: "configuracion",
  duracionMs: 20_000,
  jugadores: [],
  turno: null,
  vuelta: 0,
  pregunta: 0,
  esperaMs: 0,
  mechaMs: 20_000,
  restanteMs: 20_000,
  ultima: null,
  marca: null
});

export const mechaDe = (duracionMs: number, vuelta: number) => Math.round(duracionMs * Math.max(TOPE, RITMO ** vuelta));

const quedan = (jugadores: readonly JugadorMecha[]) => jugadores.filter((j) => j.vidas > 0).length;

/** Quien gana, o null si todavía no se sabe. */
export function ganadorDe({ fase, jugadores }: Pick<EstadoMecha, "fase" | "jugadores">): string | null {
  return fase === "fin" ? (jugadores.find((j) => j.vidas > 0)?.id ?? null) : null;
}

/** Pasa la bomba al siguiente con vidas. Si solo queda uno, se acaba la partida. */
function pasar(estado: EstadoMecha, desde: number, esperaMs: number): EstadoMecha {
  const { jugadores, duracionMs } = estado;
  const pregunta = estado.pregunta + 1;
  if (quedan(jugadores) <= 1) {
    return { ...estado, fase: "fin", turno: null, pregunta, esperaMs: 0, restanteMs: 0, marca: null };
  }
  let turno = desde;
  do turno = (turno + 1) % jugadores.length;
  while (jugadores[turno]!.vidas <= 0);
  const vuelta = estado.vuelta + (turno <= desde ? 1 : 0);
  const mechaMs = mechaDe(duracionMs, vuelta);
  return { ...estado, turno, vuelta, pregunta, esperaMs, mechaMs, restanteMs: mechaMs };
}

const conVidas = (jugadores: readonly JugadorMecha[], sitio: number, vidas: number) =>
  jugadores.with(sitio, { ...jugadores[sitio]!, vidas });

function alDia(estado: EstadoMecha, ahora: number): EstadoMecha {
  const { fase, marca, turno } = estado;
  if (fase !== "jugando" || marca === null || turno === null) return estado;
  const pasado = Math.max(0, ahora - marca);
  if (pasado === 0) return estado;
  const esperaMs = Math.max(0, estado.esperaMs - pasado);
  const restanteMs = estado.restanteMs - Math.max(0, pasado - estado.esperaMs);
  const nuevo = { ...estado, esperaMs, restanteMs, marca: ahora };
  if (restanteMs > 0) return nuevo;

  const jugadores = conVidas(estado.jugadores, turno, estado.jugadores[turno]!.vidas - 1);
  const ultima = { tipo: "explosion", jugador: turno, pregunta: estado.pregunta } as const;
  return pasar({ ...nuevo, jugadores, ultima }, turno, ESPERA_EXPLOSION_MS);
}

export function reducirMecha(estado: EstadoMecha, accion: AccionMecha, ahora: number): EstadoMecha {
  const { fase } = estado;
  const enMarcha = fase === "jugando" || fase === "pausa";
  switch (accion.tipo) {
    case "configurar": {
      const { jugadores, vidas, duracionMs } = accion;
      const cuantos = new Set(jugadores).size;
      const valido =
        cuantos === jugadores.length && cuantos >= MIN_JUGADORES && cuantos <= MAX_JUGADORES && vidas >= 1 && duracionMs > 0;
      if (enMarcha || !valido) return estado;
      return {
        ...mechaInicial(),
        fase: "listo",
        duracionMs,
        jugadores: jugadores.map((id) => ({ id, vidas })),
        turno: 0,
        esperaMs: ESPERA_INICIO_MS,
        mechaMs: duracionMs,
        restanteMs: duracionMs
      };
    }
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando", marca: ahora } : estado;
    case "tick":
      return alDia(estado, ahora);
    case "acierto": {
      if (fase !== "jugando") return estado;
      // Una respuesta que llega tarde, o de quien no tiene la bomba, no cuenta
      const nuevo = alDia(estado, ahora);
      const { turno } = nuevo;
      const suya = turno !== null && nuevo.jugadores[turno]!.id === accion.jugador && nuevo.pregunta === accion.pregunta;
      if (!suya || nuevo.esperaMs > 0) return nuevo;
      const ultima = { tipo: "acierto", jugador: turno, pregunta: nuevo.pregunta } as const;
      return pasar({ ...nuevo, ultima }, turno, ESPERA_ACIERTO_MS);
    }
    case "abandonar": {
      const nuevo = alDia(estado, ahora);
      const sitio = nuevo.jugadores.findIndex((j) => j.id === accion.jugador);
      const activa = nuevo.fase === "jugando" || nuevo.fase === "pausa";
      if (!activa || sitio < 0 || nuevo.jugadores[sitio]!.vidas <= 0) return nuevo;
      const sinEl = { ...nuevo, jugadores: conVidas(nuevo.jugadores, sitio, 0), ultima: null };
      const sigue = nuevo.turno !== sitio && quedan(sinEl.jugadores) > 1;
      return sigue ? sinEl : pasar(sinEl, nuevo.turno ?? sitio, ESPERA_ACIERTO_MS);
    }
    case "perdonar": {
      const nuevo = alDia(estado, ahora);
      const { ultima } = nuevo;
      if (ultima?.tipo !== "explosion" || fase === "configuracion" || fase === "listo") return nuevo;
      const devuelta = {
        ...nuevo,
        jugadores: conVidas(nuevo.jugadores, ultima.jugador, nuevo.jugadores[ultima.jugador]!.vidas + 1),
        ultima: null
      };
      // Si era la última vida, la partida sigue, en pausa, por el siguiente
      return nuevo.fase === "fin" ? pasar({ ...devuelta, fase: "pausa" }, ultima.jugador, ESPERA_ACIERTO_MS) : devuelta;
    }
    case "pausar": {
      const nuevo = alDia(estado, ahora);
      return nuevo.fase === "jugando" ? { ...nuevo, fase: "pausa", marca: null } : nuevo;
    }
    case "reanudar":
      return fase === "pausa" ? { ...estado, fase: "jugando", marca: ahora } : estado;
    case "volver":
      return fase === "jugando" || fase === "configuracion" ? estado : mechaInicial();
  }
}
