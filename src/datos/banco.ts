import { LETRAS } from "./letras";
import type { Dificultad, Pregunta } from "./pregunta";
import general from "./preguntas/general.json";
import navidad from "./preguntas/navidad.json";
import { TEMATICA_GENERAL } from "./tematica";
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

export const BANCO_LOCAL: readonly Pregunta[] = leerPreguntas([...general, ...navidad]);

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

export { TEMATICA_GENERAL };

/** Cuántas letras tienen alguna pregunta de la temática. */
export function letrasCubiertas(banco: readonly Pregunta[], tematica: string): number {
  return new Set(banco.filter((p) => p.tematica === tematica).map((p) => p.letra)).size;
}

/**
 * Grupos de preguntas para el sorteo, del preferido al último recurso. Si a una temática
 * le faltan letras, se completa con General.
 */
export function gruposPara(banco: readonly Pregunta[], { tematica, nivel }: Filtro): Pregunta[][] {
  const deTematica = (nombre: string) => banco.filter((p) => p.tematica === nombre);
  return [
    filtrarPreguntas(banco, { tematica, nivel }),
    deTematica(tematica),
    filtrarPreguntas(banco, { tematica: TEMATICA_GENERAL, nivel }),
    deTematica(TEMATICA_GENERAL)
  ];
}

/**
 * Elige una al azar, mejor si todavía no ha salido. Si ya han salido todas, de la mitad más antigua.
 * @param vistas ids que ya han salido, del más antiguo al más reciente
 * @param azar número entre 0 (incluido) y 1 (sin incluir)
 */
export function elegirAlAzar<T extends { id: string }>(
  candidatas: readonly T[],
  vistas: readonly string[],
  azar: () => number
): T | undefined {
  const turno = new Map(vistas.map((id, i) => [id, i]));
  const nuevas = candidatas.filter((p) => !turno.has(p.id));
  const antiguas = candidatas
    .toSorted((a, b) => (turno.get(a.id) ?? -1) - (turno.get(b.id) ?? -1))
    .slice(0, Math.ceil(candidatas.length / 2));
  const opciones = nuevas.length > 0 ? nuevas : antiguas;
  return opciones[Math.floor(azar() * opciones.length)];
}

/**
 * Elige al azar una pregunta por letra, en el orden del rosco.
 * @param grupos para cada letra se usa el primer grupo que la tenga
 */
export function sortearRosco(
  grupos: readonly (readonly Pregunta[])[],
  vistas: readonly string[] = [],
  azar: () => number = Math.random
): Pregunta[] {
  return LETRAS.map((letra) => {
    const candidatas = grupos.map((g) => g.filter((p) => p.letra === letra)).find((g) => g.length > 0) ?? [];
    const elegida = elegirAlAzar(candidatas, vistas, azar);
    if (!elegida) throw new Error(`No hay preguntas para la letra ${letra}`);
    return elegida;
  });
}

/** A partir de aquí, leer una pregunta en voz alta se come el tiempo de un juego rápido. */
const LARGA = 80;

/**
 * Elige unas cuantas preguntas cortas para un juego rápido, cada una de una letra distinta y en
 * cualquier orden. Prefiere las que no han salido y, entre ellas, las que se leen antes.
 */
export function sortearRapidas(
  grupos: readonly (readonly Pregunta[])[],
  cuantas: number,
  vistas: readonly string[] = [],
  azar: () => number = Math.random
): Pregunta[] {
  const salidas = new Set(vistas);
  return sortearRosco(grupos, vistas, azar)
    .map((pregunta) => ({
      pregunta,
      orden: (salidas.has(pregunta.id) ? 2 : 0) + (pregunta.definicion.length > LARGA ? 1 : 0) + azar()
    }))
    .sort((a, b) => a.orden - b.orden)
    .slice(0, cuantas)
    .map(({ pregunta }) => pregunta)
    .map((pregunta) => ({ pregunta, orden: azar() }))
    .sort((a, b) => a.orden - b.orden)
    .map(({ pregunta }) => pregunta);
}
