/*
 * Contenidos propios de La Subasta, Mímica, Cinco alturas, Palabras vetadas y Sin pasarse. Se guardan con la
 * misma forma que los archivos del juego (subastas.json, mimica.json, alturas.json, vetadas.json y precios.json),
 * así que los revisan las mismas funciones.
 * Incluye respuestas: solo para la ventana del presentador.
 */
import { CATEGORIAS_ALTURAS, leerAlturas, NOMBRES_ALTURA, type CategoriaAltura } from "./alturas";
import { leerPalabras, PALABRAS_MIMICA, type PalabraMimica } from "./mimica";
import { leerPrecios, OBJETOS_PRECIO, type ObjetoPrecio } from "./precios";
import { leerTemas, TEMAS_SUBASTA, type TemaSubasta } from "./subasta";
import { leerVetadas, TARJETAS_VETADAS, type TarjetaVetada } from "./vetadas";
import { normalizar } from "./validacion";

/** Un tema de La Subasta como en subastas.json: cada respuesta, un texto o una lista con sus alternativas. */
export interface TemaGuardado {
  id: string;
  tema: string;
  tematica: string;
  respuestas: (string | string[])[];
}

/** Una categoría de Mímica como en mimica.json. */
export interface GrupoGuardado {
  categoria: string;
  tematica: string;
  palabras: Partial<Record<"1" | "2" | "3", string[]>>;
}

/** Una categoría de Cinco alturas como en alturas.json: pregunta y respuesta por altura. */
export interface CategoriaGuardada {
  categoria: string;
  tematica: string;
  alturas: Record<"1" | "2" | "3" | "4" | "5", [string, string][]>;
}

/** Una categoría de Palabras vetadas como en vetadas.json. */
export interface VetadasGuardadas {
  categoria: string;
  tematica: string;
  tarjetas: { palabra: string; vetadas: string[]; dificultad: 1 | 2 | 3 }[];
}

/** Una categoría de Sin pasarse como en precios.json. */
export interface PreciosGuardados {
  categoria: string;
  tematica: string;
  objetos: { objeto: string; pista: string; cifra: number; unidad: string }[];
}

export interface JuegosPropios {
  subasta: TemaGuardado[];
  mimica: GrupoGuardado[];
  alturas: CategoriaGuardada[];
  vetadas: VetadasGuardadas[];
  precios: PreciosGuardados[];
}

/** Cualquier elemento guardado. */
export type Guardado = JuegosPropios[JuegoPropio][number];

export type JuegoPropio = keyof JuegosPropios;

export const SIN_PROPIOS: JuegosPropios = { subasta: [], mimica: [], alturas: [], vetadas: [], precios: [] };
export const JUEGOS_PROPIOS: readonly JuegoPropio[] = ["subasta", "mimica", "alturas", "vetadas", "precios"];

/** El problema de un elemento, o "" si vale. Usa las mismas reglas que los archivos del juego. */
export function problemaDe<J extends JuegoPropio>(juego: J, dato: JuegosPropios[J][number]): string {
  try {
    if (juego === "subasta") leerTemas([dato]);
    else if (juego === "mimica") leerPalabras([dato]);
    else if (juego === "vetadas") leerVetadas([dato]);
    else if (juego === "precios") leerPrecios([dato]);
    else leerAlturas([dato]);
    return "";
  } catch (error) {
    // Los mensajes empiezan por «Tema 1: », «Grupo 1: »...
    return String((error as Error).message).replace(/^[^:]*: /, "");
  }
}

/** Se queda con lo que vale y cuenta lo que no. */
export function revisarPropios(datos: Partial<JuegosPropios> | null | undefined): { propios: JuegosPropios; descartados: number } {
  let descartados = 0;
  const filtrar = <J extends JuegoPropio>(juego: J): JuegosPropios[J] => {
    const lista = Array.isArray(datos?.[juego]) ? (datos[juego] as JuegosPropios[J]) : [];
    return lista.filter((d) => {
      const vale = problemaDe(juego, d) === "";
      if (!vale) descartados++;
      return vale;
    }) as JuegosPropios[J];
  };
  const propios = {
    subasta: filtrar("subasta"),
    mimica: filtrar("mimica"),
    alturas: filtrar("alturas"),
    vetadas: filtrar("vetadas"),
    precios: filtrar("precios")
  };
  return { propios, descartados };
}

/**
 * Lo del juego más lo propio, listo para sortear. Lo propio que se llama igual que algo del juego
 * (mismo id en La Subasta, misma categoría en los demás) lo sustituye: así se corrige lo del juego.
 */
export function juntarSubasta(propios: readonly TemaGuardado[]): TemaSubasta[] {
  const suyos = propios.flatMap((t) => leerTemas([t]));
  const ids = new Set(suyos.map((t) => t.id));
  return [...TEMAS_SUBASTA.filter((t) => !ids.has(t.id)), ...suyos];
}

export function juntarMimica(propios: readonly GrupoGuardado[]): PalabraMimica[] {
  const suyas = propios.flatMap((g) => leerPalabras([g]));
  const categorias = new Set(propios.map((g) => normalizar(g.categoria)));
  const todas = [...PALABRAS_MIMICA.filter((p) => !categorias.has(normalizar(p.categoria))), ...suyas];
  const ids = new Set<string>();
  return todas.filter((p) => !ids.has(p.id) && (ids.add(p.id), true));
}

/** Lo propio de una categoría sustituye a la categoría del juego que se llama igual. */
function juntarPorCategoria<T extends { id: string; categoria: string }>(delJuego: readonly T[], suyos: readonly T[]): T[] {
  const categorias = new Set(suyos.map((x) => normalizar(x.categoria)));
  const ids = new Set<string>();
  return [...delJuego.filter((x) => !categorias.has(normalizar(x.categoria))), ...suyos].filter((x) => !ids.has(x.id) && (ids.add(x.id), true));
}

export const juntarVetadas = (propios: readonly VetadasGuardadas[]): TarjetaVetada[] =>
  juntarPorCategoria(TARJETAS_VETADAS, propios.flatMap((g) => leerVetadas([g])));

export const juntarPrecios = (propios: readonly PreciosGuardados[]): ObjetoPrecio[] =>
  juntarPorCategoria(OBJETOS_PRECIO, propios.flatMap((g) => leerPrecios([g])));

export function juntarAlturas(propios: readonly CategoriaGuardada[]): CategoriaAltura[] {
  const nombres = new Set(propios.map((c) => normalizar(c.categoria)));
  return [...CATEGORIAS_ALTURAS.filter((c) => !nombres.has(normalizar(c.categoria))), ...propios.flatMap((c) => leerAlturas([c]))];
}

/** Si lo propio sustituye a algo del juego. */
export function corrigeAlJuego(juego: JuegoPropio, dato: Guardado): boolean {
  if (juego === "subasta") return TEMAS_SUBASTA.some((t) => t.id === (dato as TemaGuardado).id);
  const nombre = normalizar((dato as GrupoGuardado).categoria);
  const delJuego: readonly { categoria: string }[] = {
    mimica: PALABRAS_MIMICA,
    alturas: CATEGORIAS_ALTURAS,
    vetadas: TARJETAS_VETADAS,
    precios: OBJETOS_PRECIO
  }[juego];
  return delJuego.some((x) => normalizar(x.categoria) === nombre);
}

/** Pasa lo del juego a la forma guardada, para corregirlo. Conserva el id o la categoría, para sustituirlo. */
export function copiarDelJuego(juego: "subasta", id: string): TemaGuardado | null;
export function copiarDelJuego(juego: "mimica", categoria: string): GrupoGuardado | null;
export function copiarDelJuego(juego: "alturas", categoria: string): CategoriaGuardada | null;
export function copiarDelJuego(juego: "vetadas", categoria: string): VetadasGuardadas | null;
export function copiarDelJuego(juego: "precios", categoria: string): PreciosGuardados | null;
export function copiarDelJuego(juego: JuegoPropio, clave: string): Guardado | null {
  if (juego === "vetadas") {
    const suyas = TARJETAS_VETADAS.filter((t) => t.categoria === clave);
    if (suyas.length === 0) return null;
    const tarjetas = suyas.map(({ palabra, vetadas, dificultad }) => ({ palabra, vetadas: [...vetadas], dificultad }));
    return { categoria: clave, tematica: suyas[0]!.tematica, tarjetas };
  }
  if (juego === "precios") {
    const suyos = OBJETOS_PRECIO.filter((o) => o.categoria === clave);
    if (suyos.length === 0) return null;
    return { categoria: clave, tematica: suyos[0]!.tematica, objetos: suyos.map(({ objeto, pista, cifra, unidad }) => ({ objeto, pista, cifra, unidad })) };
  }
  if (juego === "subasta") {
    const t = TEMAS_SUBASTA.find((x) => x.id === clave);
    return t
      ? {
          id: t.id,
          tema: t.tema,
          tematica: t.tematica,
          respuestas: t.respuestas.map((r) => (r.alternativas.length ? [r.respuesta, ...r.alternativas] : r.respuesta))
        }
      : null;
  }
  if (juego === "mimica") {
    const suyas = PALABRAS_MIMICA.filter((p) => p.categoria === clave);
    if (suyas.length === 0) return null;
    const palabras: GrupoGuardado["palabras"] = {};
    for (const p of suyas) (palabras[String(p.dificultad) as "1"] ??= []).push(p.palabra);
    return { categoria: clave, tematica: suyas[0]!.tematica, palabras };
  }
  const c = CATEGORIAS_ALTURAS.find((x) => x.categoria === clave);
  if (!c) return null;
  const alturas = Object.fromEntries(
    NOMBRES_ALTURA.map((_, a) => [String(a + 1), c.alturas[a]!.map((carta) => [carta.pregunta, carta.respuesta])])
  ) as CategoriaGuardada["alturas"];
  return { categoria: c.categoria, tematica: c.tematica, alturas };
}

/* Para escribirlos a mano: una línea por respuesta, palabra o carta. */
const lineas = (texto: string) => texto.split("\n").map((l) => l.trim()).filter((l) => l !== "");

/** Una respuesta por línea; sus alternativas, separadas con « / ». */
export const respuestasATexto = (respuestas: readonly (string | readonly string[])[]) =>
  respuestas.map((r) => (typeof r === "string" ? r : r.join(" / "))).join("\n");

export const textoARespuestas = (texto: string): (string | string[])[] =>
  lineas(texto).map((l) => {
    const formas = l.split("/").map((f) => f.trim()).filter((f) => f !== "");
    return formas.length === 1 ? formas[0]! : formas;
  });

export const palabrasATexto = (palabras: readonly string[] = []) => palabras.join("\n");
export const textoAPalabras = lineas;

/** Una carta por línea: «pregunta | respuesta». */
export const cartasATexto = (cartas: readonly (readonly [string, string])[]) => cartas.map(([p, r]) => `${p} | ${r}`).join("\n");

export const textoACartas = (texto: string): [string, string][] =>
  lineas(texto).map((l) => {
    const corte = l.lastIndexOf("|");
    return corte < 0 ? [l, ""] : [l.slice(0, corte).trim(), l.slice(corte + 1).trim()];
  });

/** Una tarjeta por línea: «palabra: vetada, vetada, vetada». */
export const tarjetasATexto = (tarjetas: readonly { palabra: string; vetadas: readonly string[] }[]) =>
  tarjetas.map((t) => `${t.palabra}: ${t.vetadas.join(", ")}`).join("\n");

export const textoATarjetas = (texto: string): { palabra: string; vetadas: string[] }[] =>
  lineas(texto).map((l) => {
    const corte = l.indexOf(":");
    const palabra = corte < 0 ? l : l.slice(0, corte).trim();
    const vetadas = corte < 0 ? [] : l.slice(corte + 1).split(",").map((v) => v.trim()).filter((v) => v !== "");
    return { palabra, vetadas };
  });

/** Una carta por línea: «qué | pista | cifra unidad», o «qué | cifra unidad» sin pista («Huesos | 206 huesos»). */
export const objetosATexto = (objetos: readonly PreciosGuardados["objetos"][number][]) =>
  objetos
    .map((o) => {
      const cifra = o.unidad ? `${o.cifra} ${o.unidad}` : String(o.cifra);
      return o.pista ? `${o.objeto} | ${o.pista} | ${cifra}` : `${o.objeto} | ${cifra}`;
    })
    .join("\n");

export const textoAObjetos = (texto: string): PreciosGuardados["objetos"] =>
  lineas(texto).map((l) => {
    const partes = l.split("|").map((p) => p.trim());
    const final = /^(\d[\d.\s]*)(.*)$/u.exec(partes.length > 1 ? partes.pop()! : "");
    const cifra = final ? Number(final[1]!.replace(/[.\s]/g, "")) : NaN;
    return {
      objeto: partes[0] ?? "",
      pista: partes.slice(1).join(" | "),
      // Una cifra que no se entiende no pasa la revisión
      cifra: Number.isFinite(cifra) ? cifra : -1,
      unidad: (final?.[2] ?? "").trim()
    };
  });

/** La clave con la que se reconoce cada elemento: el id en La Subasta y la categoría en los demás. */
export const claveDe = (juego: JuegoPropio, dato: Guardado) =>
  juego === "subasta" ? (dato as TemaGuardado).id : normalizar((dato as GrupoGuardado).categoria);

/** Añade lo importado: lo que tiene la misma clave sustituye a lo que había. */
export function anadirPropios<J extends JuegoPropio>(lista: JuegosPropios[J], nuevos: JuegosPropios[J], juego: J): JuegosPropios[J] {
  const claves = new Set(nuevos.map((d) => claveDe(juego, d)));
  return [...lista.filter((d) => !claves.has(claveDe(juego, d))), ...nuevos] as JuegosPropios[J];
}
