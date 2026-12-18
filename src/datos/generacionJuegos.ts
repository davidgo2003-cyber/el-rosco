/* Revisa lo que escribe la IA para La Subasta, Mímica y Cinco alturas y lo pasa a la forma guardada. */
import type { Edad } from "./generacion";
import { problemaDe, type CategoriaGuardada, type GrupoGuardado, type JuegoPropio, type TemaGuardado } from "./propios";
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
): TemaGuardado | GrupoGuardado | CategoriaGuardada | null {
  const vistas = new Set<string>();
  const nueva = (t: string) => !vistas.has(normalizar(t)) && (vistas.add(normalizar(t)), true);
  let dato: TemaGuardado | GrupoGuardado | CategoriaGuardada;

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
