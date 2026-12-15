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
