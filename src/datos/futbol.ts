/* Los futbolistas del juego y el sorteo del once. Incluye las respuestas: no importar desde el concursante. */
import { elegirAlAzar, NIVELES, type Nivel } from "./banco";
import { FORMACIONES, PUESTOS, puestoDe, type Formacion, type Puesto } from "./formaciones";
import datos from "./futbolistas.json";
import type { Dificultad, Ficha } from "./pregunta";
import { esElMismo } from "./plantilla";
import { LIMITES, normalizar } from "./validacion";

export interface Futbolista {
  /** No cambiarlo: con él se recuerda quién ha salido ya. */
  id: string;
  puesto: Puesto;
  nombre: string;
  alternativas: string[];
  pista: string;
  dificultad: Dificultad;
}

const esTexto = (valor: unknown): valor is string => typeof valor === "string" && valor.trim() !== "";

/** Devuelve los problemas de un futbolista; si la lista está vacía, es válido. */
export function problemasDeFutbolista(f: Futbolista): string[] {
  const problemas: string[] = [];
  if (!esTexto(f?.id)) problemas.push("falta el identificador");
  if (!PUESTOS.includes(f?.puesto)) problemas.push("el puesto no es válido");
  if (!esTexto(f?.nombre)) problemas.push("falta el nombre");
  if (!esTexto(f?.pista)) problemas.push("falta la pista");
  if (!Array.isArray(f?.alternativas) || !f.alternativas.every(esTexto)) {
    problemas.push("las alternativas tienen que ser una lista de textos");
  }
  if (![1, 2, 3].includes(f?.dificultad)) problemas.push("la dificultad tiene que ser 1, 2 o 3");
  if (problemas.length > 0) return problemas;

  if (f.pista.trim().length > LIMITES.definicion) problemas.push(`la pista pasa de ${LIMITES.definicion} caracteres`);
  if (f.nombre.trim().length > LIMITES.respuesta) problemas.push(`el nombre pasa de ${LIMITES.respuesta} caracteres`);
  // La pista no puede decir el nombre
  const palabras = new Set(normalizar(f.pista).split(/[^\p{L}]+/u));
  const delata = [f.nombre, ...f.alternativas].some((n) =>
    normalizar(n).split(/[^\p{L}]+/u).some((palabra) => palabra.length > 3 && palabras.has(palabra))
  );
  if (delata) problemas.push("la pista contiene su nombre");
  return problemas;
}

/** Comprueba la lista leída de JSON. Lanza un error si alguno no es válido. */
export function leerFutbolistas(lista: unknown): Futbolista[] {
  if (!Array.isArray(lista)) throw new TypeError("Los futbolistas tienen que ser una lista");
  const ids = new Set<string>();
  for (const f of lista as Futbolista[]) {
    const problemas = problemasDeFutbolista(f);
    if (ids.has(f?.id)) problemas.push("está repetido");
    if (problemas.length > 0) throw new TypeError(`Futbolista ${f?.id}: ${problemas.join("; ")}`);
    ids.add(f.id);
  }
  return lista as Futbolista[];
}

export const FUTBOLISTAS: readonly Futbolista[] = leerFutbolistas(datos);

interface Sorteo {
  /** Ids que ya han salido, del más antiguo al más reciente. */
  vistas?: readonly string[];
  azar?: () => number;
  /** Los del tema elegido, que tienen preferencia. Los puestos que falten salen de los del juego. */
  propios?: readonly Futbolista[];
  /** El once del otro jugador: nadie puede estar en los dos. */
  rival?: readonly Ficha[];
  /** Los del juego con las correcciones del usuario. Si ha ocultado demasiados, se completa con todos. */
  juego?: readonly Futbolista[];
}

/**
 * Elige un futbolista por posición, sin repetir ninguno y en el orden de la formación.
 * Si en un puesto no quedan del nivel elegido, sirve cualquiera de ese puesto.
 */
export function sortearOnce(
  formacion: Formacion,
  nivel: Nivel,
  { vistas = [], azar = Math.random, propios = [], rival = [], juego = FUTBOLISTAS }: Sorteo = {}
): Ficha[] {
  const dificultades: readonly Dificultad[] = NIVELES[nivel];
  const delNivel = (lista: readonly Futbolista[]) => lista.filter((f) => dificultades.includes(f.dificultad));
  const grupos = [delNivel(propios), propios, delNivel(juego), juego, FUTBOLISTAS];
  const usados = rival.map((f) => ({ nombre: f.respuesta, alternativas: f.alternativas }));

  return FORMACIONES[formacion].map(({ posicion }) => {
    const sirve = (f: Futbolista) => f.puesto === puestoDe(posicion) && !usados.some((u) => esElMismo(u, f));
    const candidatos = grupos.map((g) => g.filter(sirve)).find((g) => g.length > 0) ?? [];
    const elegido = elegirAlAzar(candidatos, vistas, azar);
    if (!elegido) throw new Error(`No hay futbolistas para ${posicion}`);
    usados.push(elegido);
    return {
      id: elegido.id,
      letra: posicion,
      tipo: null,
      definicion: elegido.pista,
      respuesta: elegido.nombre,
      alternativas: elegido.alternativas
    };
  });
}
