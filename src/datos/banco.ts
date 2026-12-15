import { LETRAS } from "./letras";
import type { Dificultad, Pregunta } from "./pregunta";
import general from "./preguntas/general.json";
import { problemasDe } from "./validacion";

/** Comprueba una lista de preguntas leída de JSON. Lanza un error si alguna no es válida. */
export function leerPreguntas(datos: unknown): Pregunta[] {
  if (!Array.isArray(datos)) throw new TypeError("El banco tiene que ser una lista de preguntas");

  const ids = new Set<string>();
  for (const [i, dato] of datos.entries()) {
    const problemas = problemasDe(dato);
    if (problemas.length > 0) throw new TypeError(`Pregunta ${i + 1}: ${problemas.join("; ")}`);
    const { id } = dato as Pregunta;
    if (ids.has(id)) throw new TypeError(`Pregunta ${i + 1}: el id "${id}" está repetido`);
    ids.add(id);
  }
  return datos as Pregunta[];
}

export const BANCO_LOCAL: readonly Pregunta[] = leerPreguntas(general);

/** Niveles que se pueden elegir y qué dificultades incluye cada uno. */
export const NIVELES = {
  facil: [1],
  mezclado: [1, 2, 3],
  dificil: [2, 3]
} as const satisfies Record<string, readonly Dificultad[]>;

export type Nivel = keyof typeof NIVELES;

export interface Filtro {
  tematica: string;
  nivel: Nivel;
}

export function filtrarPreguntas(banco: readonly Pregunta[], { tematica, nivel }: Filtro): Pregunta[] {
  const dificultades: readonly Dificultad[] = NIVELES[nivel];
  return banco.filter((p) => p.tematica === tematica && dificultades.includes(p.dificultad));
}

export function listarTematicas(banco: readonly Pregunta[]): string[] {
  return [...new Set(banco.map((pregunta) => pregunta.tematica))].sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * Elige al azar una pregunta por letra, en el orden del rosco.
 * @param evitar ids que solo se usan si una letra no tiene otra opción
 * @param azar número entre 0 (incluido) y 1 (sin incluir)
 */
export function sortearRosco(
  banco: readonly Pregunta[],
  evitar: ReadonlySet<string> = new Set(),
  azar: () => number = Math.random
): Pregunta[] {
  return LETRAS.map((letra) => {
    const todas = banco.filter((pregunta) => pregunta.letra === letra);
    const nuevas = todas.filter((pregunta) => !evitar.has(pregunta.id));
    const opciones = nuevas.length > 0 ? nuevas : todas;
    const elegida = opciones[Math.floor(azar() * opciones.length)];
    if (!elegida) throw new Error(`No hay preguntas para la letra ${letra}`);
    return elegida;
  });
}
