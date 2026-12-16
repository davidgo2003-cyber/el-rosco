/* Preguntas del árbol: qué dificultad lleva cada reto, las tres opciones y las letras que se destapan. */
import type { Reto } from "../motor/arbol";
import { elegirAlAzar, TEMATICA_GENERAL, type Filtro, type Nivel } from "./banco";
import type { Dificultad, Pregunta } from "./pregunta";
import { normalizar } from "./validacion";

/** Cuanto más vale un reto, más difícil. */
const DIFICULTADES: Record<Nivel, Record<Reto, readonly Dificultad[]>> = {
  facil: { opciones: [1], definicion: [1], letras: [2], estrella: [3] },
  mezclado: { opciones: [1, 2], definicion: [1, 2], letras: [3], estrella: [3] },
  dificil: { opciones: [2, 3], definicion: [2, 3], letras: [3], estrella: [3] }
};

/**
 * Elige una pregunta para un reto. Primero las de la temática que no han salido; si se han
 * acabado, las de General, y solo entonces repite.
 * @param usadas las de esta partida, que no pueden volver a salir
 */
export function sortearReto(
  banco: readonly Pregunta[],
  reto: Reto,
  { tematica, nivel }: Filtro,
  usadas: readonly string[] = [],
  vistas: readonly string[] = [],
  azar: () => number = Math.random
): Pregunta {
  const fuera = new Set(usadas);
  const salidas = new Set(vistas);
  const libres = banco.filter((p) => !fuera.has(p.id));
  const delReto = libres.filter((p) => DIFICULTADES[nivel][reto].includes(p.dificultad));
  const de = (lista: readonly Pregunta[], nombre: string) => lista.filter((p) => p.tematica === nombre);
  const grupos = [de(delReto, tematica), de(delReto, TEMATICA_GENERAL)];
  const elegibles =
    grupos.map((g) => g.filter((p) => !salidas.has(p.id))).find((g) => g.length > 0) ??
    [...grupos, libres].find((g) => g.length > 0);
  const elegida = elegibles && elegirAlAzar(elegibles, vistas, azar);
  if (!elegida) throw new Error("No quedan preguntas");
  return elegida;
}

const palabras = (texto: string) => normalizar(texto).match(/\p{L}{4,}/gu) ?? [];

/** Tres respuestas, con la buena en un sitio al azar. Las otras son de preguntas que se parecen. */
export function opcionesPara(pregunta: Pregunta, banco: readonly Pregunta[], azar: () => number = Math.random): string[] {
  const [clave, ...resto] = palabras(pregunta.definicion);
  const suyas = new Set(resto);
  const validas = new Set([pregunta.respuesta, ...pregunta.alternativas].map(normalizar));
  const parecidas = banco
    .filter((p) => ![p.respuesta, ...p.alternativas].some((r) => validas.has(normalizar(r))))
    .map((p) => {
      const [primera, ...otras] = palabras(p.definicion);
      // "Animal que…", "Lugar donde…": la primera palabra dice de qué tipo de cosa se trata
      const puntos =
        (primera === clave ? 5 : 0) +
        Math.min(2, otras.filter((o) => suyas.has(o)).length) +
        (p.tematica === pregunta.tematica ? 1 : 0) +
        (p.letra === pregunta.letra ? 1 : 0);
      return { respuesta: p.respuesta, orden: puntos + azar() * 2 };
    })
    .sort((a, b) => b.orden - a.orden);

  const falsas: string[] = [];
  for (const { respuesta } of parecidas) {
    if (falsas.length === 2) break;
    if (!falsas.some((f) => normalizar(f) === normalizar(respuesta))) falsas.push(respuesta);
  }
  return falsas.toSpliced(Math.floor(azar() * 3), 0, pregunta.respuesta);
}
