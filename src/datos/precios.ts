/* Cartas de Sin pasarse: un precio u otra cifra (huesos, metros, un año...). Solo para la ventana del presentador. */
import datos from "./precios.json";
import { TEMATICA_GENERAL } from "./tematica";
import { normalizar } from "./validacion";

export const MAX_CIFRA = 10_000_000_000;
export const MAX_UNIDAD = 20;

export interface ObjetoPrecio {
  /** "pr-" y el objeto sin tildes ni mayúsculas: no cambiar los objetos que ya existen. */
  id: string;
  /** Lo que hay que adivinar: «Una lavadora», «Huesos del cuerpo de un adulto». */
  objeto: string;
  /** Detalle que ayuda a calcular (tamaño, dónde se compra...). Puede ir vacía. */
  pista: string;
  /** Un número entero: euros sin céntimos, metros, un año... */
  cifra: number;
  /** Lo que va detrás de la cifra: «€», «huesos», «km». Vacía para un año. */
  unidad: string;
  categoria: string;
  tematica: string;
}

const texto = (valor: unknown): valor is string => typeof valor === "string" && valor.trim() !== "";

/** Comprueba los objetos leídos de JSON, agrupados por categoría. */
export function leerPrecios(lista: unknown): ObjetoPrecio[] {
  if (!Array.isArray(lista)) throw new Error("Los objetos de Sin pasarse no son una lista");
  const ids = new Set<string>();
  return lista.flatMap((dato: unknown, i) => {
    const { categoria, tematica, objetos } = (dato ?? {}) as Record<string, unknown>;
    const donde = `Grupo ${i + 1}`;
    if (!texto(categoria) || !texto(tematica) || !Array.isArray(objetos) || objetos.length === 0) {
      throw new Error(`${donde}: falta la categoría, la temática o los objetos`);
    }
    return objetos.map((o: unknown) => {
      const { objeto, pista = "", cifra, unidad = "" } = (o ?? {}) as Record<string, unknown>;
      if (!texto(objeto)) throw new Error(`${donde}: hay un objeto sin nombre`);
      if (typeof pista !== "string") throw new Error(`${donde}: la pista de «${objeto}» no es un texto`);
      if (typeof unidad !== "string" || unidad.length > MAX_UNIDAD) throw new Error(`${donde}: la unidad de «${objeto}» no vale`);
      if (!Number.isInteger(cifra) || (cifra as number) < 0 || (cifra as number) > MAX_CIFRA) {
        throw new Error(`${donde}: la cifra de «${objeto}» tiene que ser un número entero`);
      }
      const id = `pr-${normalizar(objeto).replace(/[^\p{L}\p{N}]+/gu, "-")}`;
      if (ids.has(id)) throw new Error(`${donde}: «${objeto}» está repetido`);
      ids.add(id);
      return { id, objeto: objeto.trim(), pista: pista.trim(), cifra: cifra as number, unidad: unidad.trim(), categoria, tematica };
    });
  });
}

export const OBJETOS_PRECIO: readonly ObjetoPrecio[] = leerPrecios(datos);

/** Temáticas que tienen objetos, con General la primera. */
export function tematicasPrecios(objetos: readonly ObjetoPrecio[] = OBJETOS_PRECIO): string[] {
  const todas = new Set(objetos.map((o) => o.tematica));
  return [TEMATICA_GENERAL, ...[...todas].filter((t) => t !== TEMATICA_GENERAL).sort()].filter((t) => todas.has(t));
}

/**
 * Los objetos en el orden en que saldrán: primero los de la temática que no han salido, después General
 * y las demás, y al final los ya vistos, del más antiguo al más reciente.
 */
export function barajarPrecios(
  objetos: readonly ObjetoPrecio[],
  tematica: string,
  vistas: readonly string[] = [],
  azar: () => number = Math.random
): ObjetoPrecio[] {
  const cuando = new Map(vistas.map((id, i) => [id, i]));
  const prioridad = (o: ObjetoPrecio) => (o.tematica === tematica ? 0 : o.tematica === TEMATICA_GENERAL ? 1 : 2);
  return objetos
    .map((o) => ({ o, vista: cuando.get(o.id) ?? -1, prioridad: prioridad(o), azar: azar() }))
    .sort((a, b) => {
      if ((a.vista < 0) !== (b.vista < 0)) return a.vista < 0 ? -1 : 1;
      return a.prioridad - b.prioridad || a.vista - b.vista || a.azar - b.azar;
    })
    .map(({ o }) => o);
}

/** Lo que se escribe al apostar: «1.250», «1250 €», «1250,00» o «1250 huesos» valen 1250. null si no es una cifra. */
export function leerApuesta(texto: string): number | null {
  const limpio = texto
    .replace(/[^\d.,]+$/u, "")
    .replace(/\s/g, "")
    .replace(/[.,]00?$/, "")
    .replace(/\./g, "");
  if (!/^\d{1,11}$/.test(limpio)) return null;
  const n = Number(limpio);
  return n <= MAX_CIFRA ? n : null;
}
