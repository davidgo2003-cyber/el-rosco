import type { Casilla } from "../datos/formaciones";

export type Fase = "configuracion" | "listo" | "jugando" | "pausa" | "fin";
export type EstadoLetra = "pendiente" | "acierto" | "fallo";
/** "turno": en un duelo, el otro jugador está a punto de empezar. */
export type MotivoPausa = "manual" | "pasar" | "deshacer" | "turno";
export type MotivoFin = "completado" | "tiempo";
export type TipoJugada = "acierto" | "fallo" | "pasar";

export interface Configuracion {
  duracionMs: number;
  /** Si es true, pasar palabra deja la partida en pausa. */
  pasarDetieneTiempo: boolean;
}

export interface CasillaRosco {
  /** Una letra en el rosco o una posición en el fútbol. No se repite. */
  readonly letra: Casilla;
  readonly estado: EstadoLetra;
}

/** Cada uno de los dos jugadores de un duelo. Con un solo concursante, siempre 0. */
export type Turno = 0 | 1;
export type Ganador = Turno | "empate";

/** Lo que cada jugador tiene por separado. */
export interface Lado {
  readonly rosco: readonly CasillaRosco[];
  /** Posición de la letra en juego, o null si no hay ninguna. En un duelo, null es que ya ha acabado. */
  readonly actual: number | null;
  readonly restanteMs: number;
}

export interface Jugada {
  readonly tipo: TipoJugada;
  /** Posición de la letra en el rosco. */
  readonly indice: number;
  /** Tiempo que quedaba al hacer la jugada. */
  readonly restanteMs: number;
  /** Quién la hizo. */
  readonly turno: Turno;
}

/**
 * Estado completo de la partida. Es inmutable y se puede convertir a JSON.
 * En un duelo, el rosco, la letra y el tiempo son siempre los de quien tiene el turno.
 */
export interface EstadoPartida extends Lado {
  readonly fase: Fase;
  readonly configuracion: Readonly<Configuracion>;
  /** null con un solo concursante. */
  readonly duelo: { readonly turno: Turno; readonly rival: Lado } | null;
  /** Momento en que se calculó restanteMs. Solo existe mientras corre el tiempo. */
  readonly marcaMs: number | null;
  readonly historial: readonly Jugada[];
  readonly motivoPausa: MotivoPausa | null;
  readonly motivoFin: MotivoFin | null;
}

/** Acciones que envía la interfaz. La hora la añade el motor. */
export type Accion =
  | {
      tipo: "configurar";
      letras: readonly Casilla[];
      configuracion?: Partial<Configuracion>;
      /** Para jugar 1 contra 1. Los dos tienen las mismas letras y el mismo tiempo. */
      duelo?: { empieza: Turno };
    }
  | { tipo: "empezar" }
  | { tipo: TipoJugada }
  | { tipo: "deshacer" }
  | { tipo: "pausar" }
  | { tipo: "reanudar" }
  | { tipo: "tick" }
  | { tipo: "volver" };
