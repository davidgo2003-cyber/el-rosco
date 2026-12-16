import type { Casilla } from "./formaciones";
import type { Letra } from "./letras";

export type TipoPregunta = "empieza" | "contiene";
export type Dificultad = 1 | 2 | 3;

/** Formato de cada pregunta en los archivos JSON. */
export interface Pregunta {
  id: string;
  letra: Letra;
  tipo: TipoPregunta;
  definicion: string;
  respuesta: string;
  /** Otras respuestas que también se dan por buenas. */
  alternativas: string[];
  dificultad: Dificultad;
  tematica: string;
}

/** Lo que hace falta para jugar una casilla, sea del rosco o del fútbol. Una Pregunta también vale. */
export interface Ficha {
  id: string;
  letra: Casilla;
  /** null en el fútbol. */
  tipo: TipoPregunta | null;
  definicion: string;
  respuesta: string;
  alternativas: string[];
}
