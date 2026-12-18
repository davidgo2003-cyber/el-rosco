/* Tarjetas de Palabras vetadas: la palabra y las que no se pueden decir. Solo para la ventana del presentador. */
import { type Filtro } from "./banco";
import { barajarPalabras } from "./mimica";
import type { Dificultad } from "./pregunta";
import { TEMATICA_GENERAL } from "./tematica";
import { normalizar } from "./validacion";
import datos from "./vetadas.json";

export const MIN_VETADAS = 3;
export const MAX_VETADAS = 5;

export interface TarjetaVetada {
  /** "ve-" y la palabra sin tildes ni mayúsculas: no cambiar las palabras que ya existen. */
  id: string;
  palabra: string;
  vetadas: string[];
  categoria: string;
  tematica: string;
  dificultad: Dificultad;
}

const texto = (valor: unknown): valor is string => typeof valor === "string" && valor.trim() !== "";

/** Comprueba las tarjetas leídas de JSON, agrupadas por categoría. */
export function leerVetadas(lista: unknown): TarjetaVetada[] {
  if (!Array.isArray(lista)) throw new Error("Las tarjetas de Palabras vetadas no son una lista");
  const ids = new Set<string>();
  return lista.flatMap((dato: unknown, i) => {
    const { categoria, tematica, tarjetas } = (dato ?? {}) as Record<string, unknown>;
    const donde = `Grupo ${i + 1}`;
    if (!texto(categoria) || !texto(tematica) || !Array.isArray(tarjetas) || tarjetas.length === 0) {
      throw new Error(`${donde}: falta la categoría, la temática o las tarjetas`);
    }
    return tarjetas.map((t: unknown) => {
      const { palabra, vetadas, dificultad } = (t ?? {}) as Record<string, unknown>;
      if (!texto(palabra)) throw new Error(`${donde}: hay una palabra vacía`);
      if (![1, 2, 3].includes(dificultad as number)) throw new Error(`${donde}: «${palabra}» no tiene una dificultad de 1 a 3`);
      if (!Array.isArray(vetadas) || vetadas.length < MIN_VETADAS || vetadas.length > MAX_VETADAS || !vetadas.every(texto)) {
        throw new Error(`${donde}: «${palabra}» necesita de ${MIN_VETADAS} a ${MAX_VETADAS} palabras vetadas`);
      }
      const claves = vetadas.map(normalizar);
      if (new Set(claves).size < claves.length || claves.includes(normalizar(palabra))) {
        throw new Error(`${donde}: «${palabra}» repite una vetada o se veta a sí misma`);
      }
      const id = `ve-${normalizar(palabra).replace(/[^\p{L}\p{N}]+/gu, "-")}`;
      if (ids.has(id)) throw new Error(`${donde}: «${palabra}» está repetida`);
      ids.add(id);
      return { id, palabra: palabra.trim(), vetadas: vetadas.map((v) => v.trim()), categoria, tematica, dificultad: dificultad as Dificultad };
    });
  });
}

export const TARJETAS_VETADAS: readonly TarjetaVetada[] = leerVetadas(datos);

/** Temáticas que tienen tarjetas, con General la primera. */
export function tematicasVetadas(tarjetas: readonly TarjetaVetada[] = TARJETAS_VETADAS): string[] {
  const todas = new Set(tarjetas.map((t) => t.tematica));
  return [TEMATICA_GENERAL, ...[...todas].filter((t) => t !== TEMATICA_GENERAL).sort()].filter((t) => todas.has(t));
}

/** Como en Mímica: primero las de la temática y el nivel que no han salido. */
export const barajarVetadas = (tarjetas: readonly TarjetaVetada[], filtro: Filtro, vistas: readonly string[] = [], azar = Math.random) =>
  barajarPalabras(tarjetas, filtro, vistas, azar);
