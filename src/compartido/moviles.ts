import type { EnvioMecha } from "./mecha";
import type { EnvioPulsadores } from "./pulsadores";

/* Lo que se cuentan el juego y los móviles de los jugadores. El servidor está en electron/moviles.js. */

export interface JugadorMovil {
  id: string;
  nombre: string;
  conectado: boolean;
  /** Cuántas veces ha saludado desde su móvil. */
  saludos: number;
}

/** Cómo está la sala, para la ventana del presentador. */
export interface SalaMoviles {
  abierta: boolean;
  error: "puerto" | null;
  /** Direcciones en las que atiende, primero la más probable. */
  direcciones: string[];
  codigo: string;
  /** Cuántos jugadores caben. */
  plazas: number;
  /** En la Noche de concurso, los equipos que se eligen desde el móvil; si no, null. */
  equipos: string[] | null;
  jugadores: JugadorMovil[];
}

/** Lo que recibe un móvil. */
export type MensajeMovil =
  | { tipo: "sala"; yo: string; jugadores: Omit<JugadorMovil, "saludos">[] }
  /** `yo` es su sitio en la partida. La definición solo llega a quien tiene la bomba. */
  | ({ tipo: "partida"; yo: number } & Omit<EnvioMecha, "ids">)
  | ({ tipo: "pulsadores"; yo: number } & Omit<EnvioPulsadores, "ids" | "juego">)
  /** Le han quitado de la sala, o se ha cerrado. */
  | { tipo: "fuera" }
  | { tipo: "cerrada" };

/** Por qué no se ha podido entrar. */
export type ErrorEntrar = "codigo" | "nombre" | "equipo" | "repetido" | "llena" | "empezada" | "espera" | "red";

/** Dirección con el código puesto, para el QR. Detrás de la almohadilla no sale del móvil. */
export const direccionConCodigo = (direccion: string, codigo: string) => `${direccion}/#${codigo}`;
