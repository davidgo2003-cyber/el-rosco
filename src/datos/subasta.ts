/* Temas de La Subasta: cada uno con todas las respuestas que se dan por buenas. Solo para la ventana del presentador. */
import { elegirAlAzar } from "./banco";
import { esCorrecta } from "./correccion";
import datos from "./subastas.json";
import { TEMATICA_GENERAL } from "./tematica";

/** Respuestas mínimas para que un tema dé juego. */
export const MIN_RESPUESTAS = 15;

export interface RespuestaSubasta {
  respuesta: string;
  alternativas: string[];
}

export interface TemaSubasta {
  id: string;
  tema: string;
  tematica: string;
  respuestas: readonly RespuestaSubasta[];
}

const texto = (valor: unknown): valor is string => typeof valor === "string" && valor.trim() !== "";

/** Comprueba los temas leídos de JSON. En cada respuesta, la primera forma es la que se enseña. */
export function leerTemas(lista: unknown): TemaSubasta[] {
  if (!Array.isArray(lista)) throw new Error("Los temas de La Subasta no son una lista");
  const ids = new Set<string>();
  return lista.map((dato: unknown, i) => {
    const { id, tema, tematica, respuestas } = (dato ?? {}) as Record<string, unknown>;
    const donde = `Tema ${i + 1}`;
    if (!texto(id) || ids.has(id)) throw new Error(`${donde}: falta el id o está repetido`);
    ids.add(id);
    if (!texto(tema) || !texto(tematica)) throw new Error(`${donde}: falta el tema o la temática`);
    if (!Array.isArray(respuestas) || respuestas.length < MIN_RESPUESTAS) {
      throw new Error(`${donde}: necesita al menos ${MIN_RESPUESTAS} respuestas`);
    }
    const leidas = respuestas.map((r: unknown) => {
      const formas: unknown[] = Array.isArray(r) ? r : [r];
      if (formas.length === 0 || !formas.every(texto)) throw new Error(`${donde}: hay una respuesta vacía`);
      const [respuesta, ...alternativas] = formas as string[];
      return { respuesta: respuesta!, alternativas };
    });
    const repetida = leidas.find((r, j) => leidas.some((otra, k) => k < j && coincide(otra, r)));
    if (repetida) throw new Error(`${donde}: «${repetida.respuesta}» está repetida`);
    return { id, tema, tematica, respuestas: leidas };
  });
}

/** Dos respuestas son la misma si alguna de sus formas coincide. */
function coincide(a: RespuestaSubasta, b: RespuestaSubasta): boolean {
  return [b.respuesta, ...b.alternativas].some((forma) => esCorrecta(forma, a));
}

export const TEMAS_SUBASTA: readonly TemaSubasta[] = leerTemas(datos);

/** Temáticas que tienen temas, con General la primera. */
export function tematicasSubasta(temas: readonly TemaSubasta[] = TEMAS_SUBASTA): string[] {
  const todas = new Set(temas.map((t) => t.tematica));
  return [TEMATICA_GENERAL, ...[...todas].filter((t) => t !== TEMATICA_GENERAL).sort()].filter((t) => todas.has(t));
}

/**
 * Elige un tema. Primero los de la temática que no han salido; si no quedan, los de General, y solo entonces repite.
 * @param usados los de esta partida, que no vuelven a salir mientras haya otros
 * @param vistos los que ya han salido en otras partidas, del más antiguo al más reciente
 */
export function sortearTema(
  temas: readonly TemaSubasta[],
  tematica: string,
  usados: readonly string[] = [],
  vistos: readonly string[] = [],
  azar: () => number = Math.random
): TemaSubasta {
  const fuera = new Set(usados);
  const libres = temas.filter((t) => !fuera.has(t.id));
  const de = (nombre: string) => libres.filter((t) => t.tematica === nombre);
  const grupos = [de(tematica), de(TEMATICA_GENERAL), libres, [...temas]];
  const nuevos = grupos.map((g) => g.filter((t) => !vistos.includes(t.id))).find((g) => g.length > 0);
  const elegido = elegirAlAzar(nuevos ?? grupos.find((g) => g.length > 0) ?? [], vistos, azar);
  if (!elegido) throw new Error("No hay temas para La Subasta");
  return elegido;
}

/** La respuesta de la lista que corresponde a lo escrito, sin mirar tildes, mayúsculas ni artículo. */
export const buscarRespuesta = (tema: TemaSubasta, escrito: string): RespuestaSubasta | null =>
  tema.respuestas.find((r) => esCorrecta(escrito, r)) ?? null;
