/* Revisa lo que escribe la IA para los juegos con contenidos propios y lo pasa a la forma guardada. */
import type { Edad } from "./generacion";
import {
  problemaDe,
  type CategoriaGuardada,
  type GrupoGuardado,
  type Guardado,
  type JuegoPropio,
  type PreciosGuardados,
  type VetadasGuardadas
} from "./propios";
import { MAX_CIFRA, MAX_UNIDAD } from "./precios";
import { MAX_VETADAS, MIN_VETADAS } from "./vetadas";
import { normalizar } from "./validacion";

export interface PeticionJuegoIA {
  juego: JuegoPropio;
  /** El tema de La Subasta o la categoría de los otros dos. */
  tema: string;
  edad: Edad;
  /** Lo que ya existe con ese nombre, para no repetirlo. */
  evitar: string[];
}

const texto = (v: unknown, max: number): v is string => typeof v === "string" && v.trim() !== "" && v.trim().length <= max;

/** Quita lo repetido o mal escrito. Devuelve null si lo que queda no basta para jugar. */
export function convertirRespuestaIA(
  juego: JuegoPropio,
  lista: unknown[],
  nombre: string,
  tematica: string,
  nuevoId: () => string
): Guardado | null {
  const vistas = new Set<string>();
  const nueva = (t: string) => !vistas.has(normalizar(t)) && (vistas.add(normalizar(t)), true);
  let dato: Guardado;

  if (juego === "subasta") {
    const crudo = (lista[0] ?? {}) as { tema?: unknown; respuestas?: unknown };
    const respuestas = (Array.isArray(crudo.respuestas) ? crudo.respuestas : []).flatMap((r: { respuesta?: unknown; alternativas?: unknown }) => {
      if (!texto(r?.respuesta, 100) || !nueva(r.respuesta)) return [];
      const otras = (Array.isArray(r.alternativas) ? r.alternativas : []).filter((a): a is string => texto(a, 100) && nueva(a));
      return [otras.length ? [r.respuesta.trim(), ...otras.map((a) => a.trim())] : r.respuesta.trim()];
    });
    dato = { id: nuevoId(), tema: texto(crudo.tema, 120) ? crudo.tema.trim() : nombre, tematica, respuestas };
  } else if (juego === "mimica") {
    const palabras: GrupoGuardado["palabras"] = {};
    for (const p of lista as { palabra?: unknown; dificultad?: unknown }[]) {
      if (!texto(p?.palabra, 60) || ![1, 2, 3].includes(p.dificultad as number) || !nueva(p.palabra)) continue;
      (palabras[String(p.dificultad) as "1"] ??= []).push(p.palabra.trim());
    }
    dato = { categoria: nombre, tematica, palabras };
  } else if (juego === "vetadas") {
    const tarjetas: VetadasGuardadas["tarjetas"] = [];
    for (const t of lista as { palabra?: unknown; vetadas?: unknown; dificultad?: unknown }[]) {
      if (!texto(t?.palabra, 60) || ![1, 2, 3].includes(t.dificultad as number) || !Array.isArray(t.vetadas)) continue;
      const propia = normalizar(t.palabra);
      const claves = new Set<string>();
      const vetadas = t.vetadas
        .filter((v): v is string => texto(v, 60) && normalizar(v) !== propia && !claves.has(normalizar(v)) && (claves.add(normalizar(v)), true))
        .map((v) => v.trim())
        .slice(0, MAX_VETADAS);
      if (vetadas.length < MIN_VETADAS || !nueva(t.palabra)) continue;
      tarjetas.push({ palabra: t.palabra.trim(), vetadas, dificultad: t.dificultad as 1 | 2 | 3 });
    }
    dato = { categoria: nombre, tematica, tarjetas };
  } else if (juego === "precios") {
    const objetos: PreciosGuardados["objetos"] = [];
    for (const o of lista as { objeto?: unknown; pista?: unknown; cifra?: unknown; unidad?: unknown }[]) {
      if (!texto(o?.objeto, 120) || !Number.isInteger(o.cifra) || (o.cifra as number) < 0 || (o.cifra as number) > MAX_CIFRA) continue;
      if (!nueva(o.objeto)) continue;
      const unidad = typeof o.unidad === "string" && o.unidad.trim().length <= MAX_UNIDAD ? o.unidad.trim() : "";
      objetos.push({ objeto: o.objeto.trim(), pista: texto(o.pista, 200) ? o.pista.trim() : "", cifra: o.cifra as number, unidad });
    }
    dato = { categoria: nombre, tematica, objetos };
  } else {
    const alturas = { "1": [], "2": [], "3": [], "4": [], "5": [] } as CategoriaGuardada["alturas"];
    for (const c of lista as { altura?: unknown; pregunta?: unknown; respuesta?: unknown }[]) {
      if (![1, 2, 3, 4, 5].includes(c?.altura as number) || !texto(c.pregunta, 300) || !texto(c.respuesta, 60)) continue;
      // La pregunta no puede llevar la respuesta, como en el resto del juego
      if (c.respuesta.trim().length > 2 && normalizar(c.pregunta).includes(normalizar(c.respuesta))) continue;
      if (!nueva(`${c.altura}-${c.respuesta}`)) continue;
      alturas[String(c.altura) as "1"].push([c.pregunta.trim(), c.respuesta.trim()]);
    }
    dato = { categoria: nombre, tematica, alturas };
  }
  return problemaDe(juego, dato as never) === "" ? dato : null;
}
