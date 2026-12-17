/* Preguntas de Cinco alturas: por categoría y altura (1 fácil a 5 extremo). Solo para la ventana del presentador. */
import { elegirAlAzar } from "./banco";
import datos from "./alturas.json";
import { TEMATICA_GENERAL } from "./tematica";
import { normalizar } from "./validacion";

export const ALTURAS = 5;
export const CATEGORIAS_TABLERO = 5;
export const NOMBRES_ALTURA = ["Fácil", "Medio", "Difícil", "Muy difícil", "Extremo"] as const;

export interface CartaAltura {
  /** Sale de la categoría, la altura y la respuesta: no cambiar las que ya existen. */
  id: string;
  pregunta: string;
  respuesta: string;
}

export interface CategoriaAltura {
  categoria: string;
  tematica: string;
  /** Una lista por altura, de la 1 a la 5. */
  alturas: readonly (readonly CartaAltura[])[];
}

/** Lo que se juega en una partida: 5 categorías con una carta por altura. */
export type Tablero = readonly { categoria: string; cartas: readonly CartaAltura[] }[];

const texto = (valor: unknown): valor is string => typeof valor === "string" && valor.trim() !== "";
const trozo = (t: string) => normalizar(t).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

export function leerAlturas(lista: unknown): CategoriaAltura[] {
  if (!Array.isArray(lista)) throw new Error("Las preguntas de Cinco alturas no son una lista");
  const ids = new Set<string>();
  return lista.map((dato: unknown, i) => {
    const { categoria, tematica = TEMATICA_GENERAL, alturas } = (dato ?? {}) as Record<string, unknown>;
    const donde = `Categoría ${i + 1}`;
    if (!texto(categoria) || !texto(tematica) || typeof alturas !== "object" || alturas === null) {
      throw new Error(`${donde}: falta la categoría o las alturas`);
    }
    const leidas = Array.from({ length: ALTURAS }, (_, a) => {
      const cartas = (alturas as Record<string, unknown>)[String(a + 1)];
      if (!Array.isArray(cartas) || cartas.length === 0) throw new Error(`${donde}: falta la altura ${a + 1}`);
      return cartas.map((carta: unknown) => {
        if (!Array.isArray(carta) || carta.length !== 2 || !carta.every(texto)) throw new Error(`${donde}: carta mal escrita`);
        const [pregunta, respuesta] = carta as [string, string];
        const id = `al-${trozo(categoria)}-${a + 1}-${trozo(respuesta)}`;
        if (ids.has(id)) throw new Error(`${donde}: «${respuesta}» está repetida en la altura ${a + 1}`);
        ids.add(id);
        return { id, pregunta, respuesta };
      });
    });
    return { categoria, tematica, alturas: leidas };
  });
}

export const CATEGORIAS_ALTURAS: readonly CategoriaAltura[] = leerAlturas(datos);

/** Temáticas que tienen categorías, con General la primera. */
export function tematicasAlturas(categorias: readonly CategoriaAltura[] = CATEGORIAS_ALTURAS): string[] {
  const todas = new Set(categorias.map((c) => c.tematica));
  return [TEMATICA_GENERAL, ...[...todas].filter((t) => t !== TEMATICA_GENERAL).sort()].filter((t) => todas.has(t));
}

function barajar<T>(lista: readonly T[], azar: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j]!, copia[i]!];
  }
  return copia;
}

/**
 * Sortea el tablero: primero las categorías de la temática elegida y después las demás, al azar.
 * En cada altura, una carta que no haya salido o, si no queda, la que salió hace más tiempo.
 * @param vistas ids que ya han salido, del más antiguo al más reciente
 */
export function sortearTablero(
  categorias: readonly CategoriaAltura[],
  tematica: string,
  vistas: readonly string[] = [],
  azar: () => number = Math.random
): Tablero {
  const propias = barajar(categorias.filter((c) => c.tematica === tematica), azar);
  const otras = barajar(categorias.filter((c) => c.tematica !== tematica), azar);
  return [...propias, ...otras].slice(0, CATEGORIAS_TABLERO).map(({ categoria, alturas }) => ({
    categoria,
    cartas: alturas.map((cartas) => elegirAlAzar(cartas, vistas, azar)!)
  }));
}
