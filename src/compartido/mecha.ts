/* Lo que enseña una partida de «Mecha corta» en las pantallas y en los móviles. */
import type { Cara } from "../datos/grupo";
import type { Letra } from "../datos/letras";
import type { Pregunta, TipoPregunta } from "../datos/pregunta";
import { ganadorDe, type EstadoMecha } from "../motor/mecha";
import type { Fase } from "../motor/tipos";
import type { Decorado } from "./vista";

export type FaseMecha = Exclude<Fase, "configuracion">;

/**
 * Lo que puede ver todo el mundo. La pregunta en juego no está: solo sale en el móvil de quien tiene la bomba.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface PartidaMecha {
  jugadores: { nombre: string; cara: Cara | null; vidas: number; conectado: boolean }[];
  /** Vidas con las que se empieza. */
  vidas: number;
  turno: number | null;
  /** Número de la pregunta en juego. */
  numero: number;
  /** Segundos que faltan para que arda la mecha. */
  espera: number;
  segundos: number;
  /** Lo que dura esta mecha. */
  duracion: number;
  pista: { letra: Letra; tipo: TipoPregunta } | null;
  /** Cómo acabó la pregunta anterior, con su respuesta. Solo mientras se espera, y al final. */
  ultima: { tipo: "acierto" | "explosion"; jugador: number; definicion: string; respuesta: string } | null;
  /** Lo último que ha escrito quien tiene la bomba, que no era. */
  intento: { numero: number; texto: string } | null;
  ganador: number | null;
}

/** Lo que se manda al servidor. Él reparte la pregunta solo a quien le toca. */
export interface EnvioMecha {
  decorado: Decorado;
  fase: FaseMecha;
  /** Identificador de cada jugador, en el mismo orden que en la partida. */
  ids: string[];
  partida: PartidaMecha;
  definicion: string | null;
}

/** Lo que escribe un jugador. */
export interface RespuestaMovil {
  id: string;
  numero: number;
  texto: string;
}

export interface Intento {
  /** Pregunta a la que se contestaba. */
  pregunta: number;
  numero: number;
  texto: string;
}

const enSegundos = (ms: number) => Math.ceil(ms / 1000);

export function crearPartidaMecha(
  estado: EstadoMecha,
  vidas: number,
  preguntas: readonly Pregunta[],
  quienes: (id: string) => { nombre: string; cara: Cara | null; conectado: boolean },
  intento: Intento | null
): PartidaMecha {
  const { fase, jugadores, turno, pregunta: numero, esperaMs, restanteMs, mechaMs } = estado;
  const enJuego = fase === "jugando" || fase === "pausa";
  const arde = enJuego && esperaMs <= 0;
  const pregunta = preguntas[numero];
  const anterior = estado.ultima && preguntas[estado.ultima.pregunta];
  const ganador = ganadorDe(estado);
  return {
    jugadores: jugadores.map(({ id, vidas }) => ({ ...quienes(id), vidas })),
    vidas,
    turno,
    numero,
    espera: enJuego ? enSegundos(esperaMs) : 0,
    segundos: enSegundos(restanteMs),
    duracion: enSegundos(mechaMs),
    pista: arde && pregunta ? { letra: pregunta.letra, tipo: pregunta.tipo } : null,
    ultima:
      estado.ultima && anterior && !arde
        ? {
            tipo: estado.ultima.tipo,
            jugador: estado.ultima.jugador,
            definicion: anterior.definicion,
            respuesta: anterior.respuesta
          }
        : null,
    intento: arde && intento?.pregunta === numero ? { numero: intento.numero, texto: intento.texto } : null,
    ganador: ganador === null ? null : jugadores.findIndex((j) => j.id === ganador)
  };
}

/** Quién sale con la bomba en la mano: tras una explosión, todavía quien la tenía. */
export function enMano({ turno, ultima, espera }: PartidaMecha): number | null {
  return ultima?.tipo === "explosion" && espera > 1 ? ultima.jugador : turno;
}
