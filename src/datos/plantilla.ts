/* Los futbolistas propios, agrupados por tema. Incluye respuestas: no importar desde el concursante. */
import { FORMACIONES, puestoDe, type Formacion } from "./formaciones";
import { normalizar } from "./validacion";
import type { Futbolista } from "./futbol";

export interface FutbolistaPropio extends Futbolista {
  tema: string;
}

export const temasDe = (propios: readonly FutbolistaPropio[]) =>
  [...new Set(propios.map((f) => f.tema))].sort((a, b) => a.localeCompare(b, "es"));

export const delTema = (propios: readonly FutbolistaPropio[], tema: string) => propios.filter((f) => f.tema === tema);

/** Cambia de una vez todos los de un tema. Con una lista vacía, el tema desaparece. */
export const guardarTema = (propios: readonly FutbolistaPropio[], tema: string, suyos: readonly FutbolistaPropio[]) => [
  ...suyos.map((f) => ({ ...f, tema })),
  ...propios.filter((f) => f.tema !== tema)
];

/** Posiciones de una formación que ese tema no llega a cubrir. */
export function cuantosFaltan(suyos: readonly Futbolista[], formacion: Formacion): number {
  const libres = suyos.map((f) => f.puesto);
  return FORMACIONES[formacion].filter(({ posicion }) => {
    const i = libres.indexOf(puestoDe(posicion));
    if (i >= 0) libres.splice(i, 1);
    return i < 0;
  }).length;
}

/** El mismo futbolista puede estar en dos temas, o en un tema y en el juego, con otro id y otro nombre. */
export function esElMismo(a: Pick<Futbolista, "nombre" | "alternativas">, b: Pick<Futbolista, "nombre" | "alternativas">) {
  const [suyo, otro] = [normalizar(a.nombre), normalizar(b.nombre)];
  return (
    suyo === otro ||
    a.alternativas.some((x) => normalizar(x) === otro) ||
    b.alternativas.some((x) => normalizar(x) === suyo)
  );
}
