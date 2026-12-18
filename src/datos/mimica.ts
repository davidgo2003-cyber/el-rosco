/* Palabras de Mímica Contrarreloj. Solo para la ventana del presentador. */
import { NIVELES, type Filtro } from "./banco";
import { normalizar } from "./validacion";
import datos from "./mimica.json";
import type { Dificultad } from "./pregunta";
import { TEMATICA_GENERAL } from "./tematica";

export interface PalabraMimica {
  /** "mi-" y la palabra sin tildes ni mayúsculas: no cambiar las palabras que ya existen. */
  id: string;
  palabra: string;
  categoria: string;
  tematica: string;
  dificultad: Dificultad;
}

const texto = (valor: unknown): valor is string => typeof valor === "string" && valor.trim() !== "";

/** Comprueba las palabras leídas de JSON, agrupadas por categoría y dificultad. */
export function leerPalabras(lista: unknown): PalabraMimica[] {
  if (!Array.isArray(lista)) throw new Error("Las palabras de Mímica no son una lista");
  const ids = new Set<string>();
  return lista.flatMap((dato: unknown, i) => {
    const { categoria, tematica, palabras } = (dato ?? {}) as Record<string, unknown>;
    const donde = `Grupo ${i + 1}`;
    if (!texto(categoria) || !texto(tematica) || typeof palabras !== "object" || palabras === null) {
      throw new Error(`${donde}: falta la categoría, la temática o las palabras`);
    }
    return Object.entries(palabras).flatMap(([nivel, lista]) => {
      const dificultad = Number(nivel);
      if (![1, 2, 3].includes(dificultad) || !Array.isArray(lista)) throw new Error(`${donde}: dificultad «${nivel}» no válida`);
      return lista.map((palabra: unknown) => {
        if (!texto(palabra)) throw new Error(`${donde}: hay una palabra vacía`);
        const id = `mi-${normalizar(palabra).replace(/[^\p{L}\p{N}]+/gu, "-")}`;
        if (ids.has(id)) throw new Error(`${donde}: «${palabra}» está repetida`);
        ids.add(id);
        return { id, palabra, categoria, tematica, dificultad: dificultad as Dificultad };
      });
    });
  });
}

export const PALABRAS_MIMICA: readonly PalabraMimica[] = leerPalabras(datos);

/** Temáticas que tienen palabras, con General la primera. */
export function tematicasMimica(palabras: readonly PalabraMimica[] = PALABRAS_MIMICA): string[] {
  const todas = new Set(palabras.map((p) => p.tematica));
  return [TEMATICA_GENERAL, ...[...todas].filter((t) => t !== TEMATICA_GENERAL).sort()].filter((t) => todas.has(t));
}

/**
 * Todas las palabras en el orden en que saldrán: primero las de la temática y el nivel que no han salido,
 * después las de la temática con otro nivel, después General y, al final, las ya vistas, de la más antigua a la más reciente.
 * @param vistas ids que ya han salido, del más antiguo al más reciente
 */
export function barajarPalabras<P extends Pick<PalabraMimica, "id" | "tematica" | "dificultad">>(
  palabras: readonly P[],
  filtro: Filtro,
  vistas: readonly string[] = [],
  azar: () => number = Math.random
): P[] {
  const niveles: readonly Dificultad[] = NIVELES[filtro.nivel];
  const cuando = new Map(vistas.map((id, i) => [id, i]));
  const prioridad = (p: P) => {
    const tema = p.tematica === filtro.tematica ? 0 : p.tematica === TEMATICA_GENERAL ? 1 : 2;
    return tema * 2 + (niveles.includes(p.dificultad) ? 0 : 1);
  };
  return palabras
    .map((p) => ({ p, vista: cuando.get(p.id) ?? -1, prioridad: prioridad(p), azar: azar() }))
    .sort((a, b) => {
      // Las no vistas antes que las vistas; entre las vistas, la más antigua primero
      if ((a.vista < 0) !== (b.vista < 0)) return a.vista < 0 ? -1 : 1;
      return a.prioridad - b.prioridad || a.vista - b.vista || a.azar - b.azar;
    })
    .map(({ p }) => p);
}
