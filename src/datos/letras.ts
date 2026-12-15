/** Letras del rosco: abecedario español de 25 letras, sin K ni W. */
export const LETRAS = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "L", "M", "N",
  "Ñ", "O", "P", "Q", "R", "S", "T", "U", "V", "X", "Y", "Z"
] as const;

export type Letra = (typeof LETRAS)[number];
