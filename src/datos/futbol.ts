/* Los futbolistas del juego y el sorteo del once. Incluye las respuestas: no importar desde el concursante. */
import { elegirAlAzar, NIVELES, type Nivel } from "./banco";
import { FORMACIONES, PUESTOS, puestoDe, type Formacion, type Puesto } from "./formaciones";
import datos from "./futbolistas.json";
import type { Dificultad, Ficha } from "./pregunta";
import { normalizar } from "./validacion";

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

/** Comprueba la lista leída de JSON. Lanza un error si alguno no es válido. */
export function leerFutbolistas(lista: unknown): Futbolista[] {
  if (!Array.isArray(lista)) throw new TypeError("Los futbolistas tienen que ser una lista");
  const ids = new Set<string>();
  for (const f of lista as Futbolista[]) {
    const valido =
      esTexto(f?.id) &&
      !ids.has(f.id) &&
      PUESTOS.includes(f.puesto) &&
      esTexto(f.nombre) &&
      esTexto(f.pista) &&
      Array.isArray(f.alternativas) &&
      f.alternativas.every(esTexto) &&
      [1, 2, 3].includes(f.dificultad);
    if (!valido) throw new TypeError(`Futbolista no válido o repetido: ${f?.id}`);
    // La pista no puede decir el nombre
    const palabras = new Set(normalizar(f.pista).split(/[^\p{L}]+/u));
    const delata = [f.nombre, ...f.alternativas].some((n) =>
      normalizar(n).split(/[^\p{L}]+/u).some((palabra) => palabra.length > 3 && palabras.has(palabra))
    );
    if (delata) throw new TypeError(`La pista de ${f.id} contiene su nombre`);
    ids.add(f.id);
  }
  return lista as Futbolista[];
}

export const FUTBOLISTAS: readonly Futbolista[] = leerFutbolistas(datos);

/**
 * Elige un futbolista por posición, sin repetir ninguno y en el orden de la formación.
 * Si en un puesto no quedan del nivel elegido, sirve cualquiera de ese puesto.
 */
export function sortearOnce(
  formacion: Formacion,
  nivel: Nivel,
  vistas: readonly string[] = [],
  azar: () => number = Math.random,
  futbolistas: readonly Futbolista[] = FUTBOLISTAS
): Ficha[] {
  const dificultades: readonly Dificultad[] = NIVELES[nivel];
  const usados = new Set<string>();

  return FORMACIONES[formacion].map(({ posicion }) => {
    const libres = futbolistas.filter((f) => f.puesto === puestoDe(posicion) && !usados.has(f.id));
    const delNivel = libres.filter((f) => dificultades.includes(f.dificultad));
    const elegido = elegirAlAzar(delNivel.length > 0 ? delNivel : libres, vistas, azar);
    if (!elegido) throw new Error(`No hay futbolistas para ${posicion}`);
    usados.add(elegido.id);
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
