import type { Pregunta } from "./pregunta";
import { normalizar, problemasDe } from "./validacion";

/** Lo que cambia el usuario sobre las preguntas del juego. Es lo que se guarda en el archivo. */
export interface Coleccion {
  propias: Pregunta[];
  /** Versiones corregidas de preguntas del juego, con el mismo id. */
  corregidas: Pregunta[];
  /** Ids de preguntas del juego que no se quieren usar. */
  ocultas: string[];
}

export const COLECCION_VACIA: Coleccion = { propias: [], corregidas: [], ocultas: [] };

export type Origen = "juego" | "corregida" | "oculta" | "propia";

export interface Ficha {
  pregunta: Pregunta;
  origen: Origen;
}

/** Todas las preguntas, también las ocultas, con su procedencia. */
export function listarFichas(base: readonly Pregunta[], coleccion: Coleccion): Ficha[] {
  const corregidas = new Map(coleccion.corregidas.map((p) => [p.id, p]));
  const ocultas = new Set(coleccion.ocultas);
  return [
    ...coleccion.propias.map((pregunta): Ficha => ({ pregunta, origen: "propia" })),
    ...base.map((original): Ficha => {
      const corregida = corregidas.get(original.id);
      const origen = ocultas.has(original.id) ? "oculta" : corregida ? "corregida" : "juego";
      return { pregunta: corregida ?? original, origen };
    })
  ];
}

/** Las preguntas con las que se juega. */
export function combinar(base: readonly Pregunta[], coleccion: Coleccion): Pregunta[] {
  return listarFichas(base, coleccion).flatMap(({ pregunta, origen }) => (origen === "oculta" ? [] : [pregunta]));
}

const sin = (lista: Pregunta[], id: string) => lista.filter((p) => p.id !== id);
const cambiar = (lista: Pregunta[], nueva: Pregunta) =>
  lista.some((p) => p.id === nueva.id) ? lista.map((p) => (p.id === nueva.id ? nueva : p)) : [nueva, ...lista];

/** Crea o cambia una pregunta. Las del juego no se tocan: se guarda su corrección aparte. */
export function guardarPregunta(base: readonly Pregunta[], c: Coleccion, pregunta: Pregunta): Coleccion {
  return base.some((p) => p.id === pregunta.id)
    ? { ...c, corregidas: cambiar(c.corregidas, pregunta) }
    : { ...c, propias: cambiar(c.propias, pregunta) };
}

export const borrarPropia = (c: Coleccion, id: string): Coleccion => ({ ...c, propias: sin(c.propias, id) });
export const ocultar = (c: Coleccion, id: string): Coleccion => ({ ...c, ocultas: [...new Set([...c.ocultas, id])] });
export const mostrar = (c: Coleccion, id: string): Coleccion => ({ ...c, ocultas: c.ocultas.filter((x) => x !== id) });
export const restaurar = (c: Coleccion, id: string): Coleccion => ({ ...c, corregidas: sin(c.corregidas, id) });

/** Si ya existe una temática igual salvo mayúsculas o tildes, usa esa: "Cine" y "cine" son la misma. */
export function unificarTematica(texto: string, existentes: readonly string[]): string {
  const limpia = texto.trim().replace(/\s+/g, " ");
  return existentes.find((t) => normalizar(t) === normalizar(limpia)) ?? limpia;
}

export interface Importacion {
  validas: Pregunta[];
  repetidas: number;
  /** Qué pregunta del archivo falla (desde 1) y por qué. */
  erroneas: { numero: number; problema: string }[];
}

const contenido = (p: Pregunta) => [p.letra, p.tematica, p.respuesta, p.definicion].map(normalizar).join("|");

/** Revisa un archivo sin guardar nada. Devuelve null si no contiene una lista de preguntas. */
export function analizarImportacion(
  datos: unknown,
  existentes: readonly Pregunta[],
  nuevoId: () => string
): Importacion | null {
  const lista = Array.isArray(datos) ? datos : (datos as { preguntas?: unknown } | null)?.preguntas;
  if (!Array.isArray(lista)) return null;

  const resultado: Importacion = { validas: [], repetidas: 0, erroneas: [] };
  const vistos = new Set(existentes.map(contenido));
  const ids = new Set(existentes.map((p) => p.id));
  const tematicas = [...new Set(existentes.map((p) => p.tematica))];

  for (const [i, dato] of lista.entries()) {
    const problemas = problemasDe(dato);
    if (problemas.length > 0) {
      resultado.erroneas.push({ numero: i + 1, problema: problemas.join("; ") });
      continue;
    }
    const p = dato as Pregunta;
    const tematica = unificarTematica(p.tematica, tematicas);
    if (!tematicas.includes(tematica)) tematicas.push(tematica);

    const pregunta: Pregunta = {
      id: ids.has(p.id) ? nuevoId() : p.id,
      letra: p.letra,
      tipo: p.tipo,
      definicion: p.definicion.trim(),
      respuesta: p.respuesta.trim(),
      alternativas: p.alternativas.map((a) => a.trim()),
      dificultad: p.dificultad,
      tematica
    };
    if (vistos.has(contenido(pregunta))) {
      resultado.repetidas++;
      continue;
    }
    vistos.add(contenido(pregunta));
    ids.add(pregunta.id);
    resultado.validas.push(pregunta);
  }
  return resultado;
}
