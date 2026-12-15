import type { Letra } from "../datos/letras";

export type Fase = "configuracion" | "listo" | "jugando" | "pausa" | "fin";
export type EstadoLetra = "pendiente" | "acierto" | "fallo";
export type MotivoPausa = "manual" | "pasar" | "deshacer";
export type MotivoFin = "completado" | "tiempo";
export type TipoJugada = "acierto" | "fallo" | "pasar";

export interface Configuracion {
  duracionMs: number;
  /** Si es true, pasar palabra deja la partida en pausa. */
  pasarDetieneTiempo: boolean;
}

export interface CasillaRosco {
  readonly letra: Letra;
  readonly estado: EstadoLetra;
}

export interface Jugada {
  readonly tipo: TipoJugada;
  /** Posición de la letra en el rosco. */
  readonly indice: number;
  /** Tiempo que quedaba al hacer la jugada. */
  readonly restanteMs: number;
}

/** Estado completo de la partida. Es inmutable y se puede convertir a JSON. */
export interface EstadoPartida {
  readonly fase: Fase;
  readonly configuracion: Readonly<Configuracion>;
  readonly rosco: readonly CasillaRosco[];
  /** Posición de la letra en juego, o null si no hay ninguna. */
  readonly actual: number | null;
  readonly restanteMs: number;
  /** Momento en que se calculó restanteMs. Solo existe mientras corre el tiempo. */
  readonly marcaMs: number | null;
  readonly historial: readonly Jugada[];
  readonly motivoPausa: MotivoPausa | null;
  readonly motivoFin: MotivoFin | null;
}

/** Acciones que envía la interfaz. La hora la añade el motor. */
export type Accion =
  | { tipo: "configurar"; letras: readonly Letra[]; configuracion?: Partial<Configuracion> }
  | { tipo: "empezar" }
  | { tipo: TipoJugada }
  | { tipo: "deshacer" }
  | { tipo: "pausar" }
  | { tipo: "reanudar" }
  | { tipo: "tick" }
  | { tipo: "volver" };
