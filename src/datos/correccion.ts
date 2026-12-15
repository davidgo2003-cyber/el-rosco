import type { Pregunta } from "./pregunta";
import { normalizar } from "./validacion";

const ARTICULO = /^(el|la|los|las|un|una|unos|unas) (?=.)/;

/** Deja solo lo que cuenta: sin tildes, mayúsculas, signos, espacios de más ni artículo delante. */
function simplificar(texto: string): string {
  return normalizar(texto)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(ARTICULO, "");
}

/** Comprueba una respuesta escrita contra la de la pregunta y sus alternativas. */
export function esCorrecta(escrito: string, pregunta: Pick<Pregunta, "respuesta" | "alternativas">): boolean {
  const limpio = simplificar(escrito);
  if (limpio === "") return false;
  return [pregunta.respuesta, ...pregunta.alternativas].some((valida) => simplificar(valida) === limpio);
}
