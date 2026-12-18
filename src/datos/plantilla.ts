/* Los futbolistas propios, agrupados por tema. Incluye respuestas: no importar desde el concursante. */
import { FORMACIONES, puestoDe, type Formacion } from "./formaciones";
import { normalizar } from "./validacion";
import type { Futbolista } from "./futbol";

export interface FutbolistaPropio extends Futbolista {
  tema: string;
}

/** Temas reservados: las correcciones y los ocultos de los futbolistas del juego (con su mismo id). */
export const CORREGIDOS = "@corregidos";
export const OCULTOS = "@ocultos";
const esReservado = (tema: string) => tema.startsWith("@");

export const temasDe = (propios: readonly FutbolistaPropio[]) =>
  [...new Set(propios.map((f) => f.tema))].filter((t) => !esReservado(t)).sort((a, b) => a.localeCompare(b, "es"));

/** Los futbolistas del juego con las correcciones del usuario y sin los que ha ocultado. */
export function delJuegoCorregidos(juego: readonly Futbolista[], propios: readonly FutbolistaPropio[]): Futbolista[] {
  const ocultos = new Set(delTema(propios, OCULTOS).map((f) => f.id));
  const corregidos = new Map(delTema(propios, CORREGIDOS).map(({ tema: _, ...f }) => [f.id, f]));
  return juego.filter((f) => !ocultos.has(f.id)).map((f) => corregidos.get(f.id) ?? f);
}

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

export interface Importacion {
  futbolistas: FutbolistaPropio[];
  /** Temas que entran, con el nombre que se quedan. */
  temas: string[];
  descartados: number;
}

/**
 * Añade los futbolistas de un archivo exportado. Un tema que ya existe entra con otro nombre,
 * para no mezclar ni pisar nada, y un id repetido se cambia por otro nuevo.
 */
export function importarPlantilla(
  propios: readonly FutbolistaPropio[],
  datos: unknown,
  valido: (f: FutbolistaPropio) => boolean,
  nuevoId: () => string
): Importacion | null {
  const lista = (datos as { futbolistas?: unknown } | null)?.futbolistas;
  if (!Array.isArray(lista)) return null;
  const ocupados = new Set(temasDe(propios).map(normalizar));
  const ids = new Set(propios.map((f) => f.id));
  const renombre = new Map<string, string>();
  const futbolistas: FutbolistaPropio[] = [];
  let descartados = 0;
  for (const dato of lista as FutbolistaPropio[]) {
    // Las correcciones de otro ordenador no se importan: sus futbolistas del juego pueden ser otros
    const tema = typeof dato?.tema === "string" ? dato.tema.trim().slice(0, 60) : "";
    if (esReservado(tema)) {
      descartados++;
      continue;
    }
    if (!tema || !valido(dato)) {
      descartados++;
      continue;
    }
    if (!renombre.has(tema)) {
      let nombre = tema;
      for (let n = 2; ocupados.has(normalizar(nombre)); n++) nombre = `${tema} (${n})`;
      ocupados.add(normalizar(nombre));
      renombre.set(tema, nombre);
    }
    const id = ids.has(dato.id) ? nuevoId() : dato.id;
    ids.add(id);
    futbolistas.push({ ...dato, id, alternativas: [...dato.alternativas], tema: renombre.get(tema)! });
  }
  return { futbolistas, temas: [...renombre.values()], descartados };
}
