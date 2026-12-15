import { LETRAS, type Letra } from "./letras";
import type { Pregunta, TipoPregunta } from "./pregunta";

/** Pasa a minúsculas y quita tildes y diéresis, pero respeta la ñ. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/(?<!n)̃|[̀-̂̄-ͯ]/gi, "")
    .normalize("NFC")
    .toLowerCase()
    .trim();
}

export function cumpleLetra(palabra: string, letra: Letra, tipo: TipoPregunta): boolean {
  const limpia = normalizar(palabra);
  const buscada = normalizar(letra);
  return tipo === "empieza" ? limpia.startsWith(buscada) : limpia.includes(buscada);
}

/** Tamaños máximos: la definición tiene que caber en el centro del rosco. */
export const LIMITES = { definicion: 110, respuesta: 40, alternativas: 10, tematica: 30 } as const;

const FALTAS = {
  id: "falta el identificador",
  definicion: "falta la definición",
  respuesta: "falta la respuesta",
  tematica: "falta la temática"
} as const;

const esTexto = (valor: unknown): valor is string => typeof valor === "string" && valor.trim() !== "";
const enPalabras = (texto: string) => ` ${normalizar(texto).replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/** Devuelve los problemas de una pregunta; si la lista está vacía, es válida. */
export function problemasDe(dato: unknown): string[] {
  if (typeof dato !== "object" || dato === null) return ["no es un objeto"];
  const p = dato as Record<string, unknown>;
  const problemas: string[] = [];

  for (const [campo, falta] of Object.entries(FALTAS)) {
    if (!esTexto(p[campo])) problemas.push(falta);
  }
  if (!LETRAS.includes(p.letra as Letra)) problemas.push("la letra no está en el rosco");
  if (p.tipo !== "empieza" && p.tipo !== "contiene") problemas.push("el tipo no es válido");
  if (p.dificultad !== 1 && p.dificultad !== 2 && p.dificultad !== 3) {
    problemas.push("la dificultad tiene que ser 1, 2 o 3");
  }
  if (!Array.isArray(p.alternativas) || !p.alternativas.every(esTexto)) {
    problemas.push("las alternativas tienen que ser una lista de textos");
  }
  if (problemas.length > 0) return problemas;

  const pregunta = dato as Pregunta;
  const palabras = [pregunta.respuesta, ...pregunta.alternativas];
  if (pregunta.id.length > 100) problemas.push("el identificador es demasiado largo");
  if (pregunta.definicion.trim().length > LIMITES.definicion) {
    problemas.push(`la definición pasa de ${LIMITES.definicion} caracteres`);
  }
  if (palabras.some((palabra) => palabra.trim().length > LIMITES.respuesta)) {
    problemas.push(`las respuestas no pueden pasar de ${LIMITES.respuesta} caracteres`);
  }
  if (pregunta.alternativas.length > LIMITES.alternativas) {
    problemas.push(`no puede haber más de ${LIMITES.alternativas} alternativas`);
  }
  if (pregunta.tematica.trim().length > LIMITES.tematica) {
    problemas.push(`la temática pasa de ${LIMITES.tematica} caracteres`);
  }
  for (const palabra of palabras) {
    if (!cumpleLetra(palabra, pregunta.letra, pregunta.tipo)) {
      problemas.push(`"${palabra}" no cumple la pista de la ${pregunta.letra}`);
    }
    if (enPalabras(pregunta.definicion).includes(enPalabras(palabra))) {
      problemas.push(`la definición incluye la respuesta "${palabra}"`);
    }
  }
  return problemas;
}
