import { LETRAS, type Letra } from "./letras";
import type { Dificultad, Pregunta } from "./pregunta";
import { normalizar, problemasDe } from "./validacion";
import type { Nivel } from "./banco";

export type Edad = "infantil" | "jovenes" | "todos";

export type ErrorIA =
  | "formato"
  | "cifrado"
  | "clave"
  | "saldo"
  | "permiso"
  | "limite"
  | "conexion"
  | "servicio"
  | "peticion"
  | "rechazo"
  | "respuesta"
  | "ocupado"
  | "cancelado";

export interface PeticionIA {
  tematica: string;
  edad: Edad;
  nivel: Nivel;
  letras: Letra[];
  /** Respuestas que no se pueden repetir. */
  evitar: string[];
  /** Qué falló en el intento anterior. */
  correcciones: string[];
}

/** Tokens gastados. */
export interface Uso {
  entrada: number;
  salida: number;
}

export type RespuestaIA = { bien: true; preguntas: unknown[]; uso: Uso } | { bien: false; error: ErrorIA };

export interface Encargo {
  tematica: string;
  edad: Edad;
  nivel: Nivel;
  /** Preguntas que ya hay en esa temática. */
  existentes: readonly Pregunta[];
}

export interface RoscoGenerado {
  preguntas: Pregunta[];
  faltan: Letra[];
  uso: Uso;
  /** Por qué se paró antes de tener todas las letras, si fue por un error. */
  error: ErrorIA | null;
}

const INTENTOS = 3;
const MAX_EVITAR = 500;

/**
 * Pide un rosco entero, comprueba cada pregunta y vuelve a pedir solo las letras que fallan.
 * Si a la tercera falta alguna, se devuelve sin ella: el juego la completa con General.
 */
export async function generarRosco(
  { tematica, edad, nivel, existentes }: Encargo,
  pedir: (peticion: PeticionIA) => Promise<RespuestaIA>,
  nuevoId: () => string
): Promise<RoscoGenerado> {
  const buenas = new Map<Letra, Pregunta>();
  const usadas = new Map(
    existentes.flatMap((p) => [p.respuesta, ...p.alternativas]).map((r) => [normalizar(r), r])
  );
  const uso: Uso = { entrada: 0, salida: 0 };
  let correcciones: string[] = [];
  let error: ErrorIA | null = null;

  const faltan = () => LETRAS.filter((l) => !buenas.has(l));

  for (let intento = 0; intento < INTENTOS && faltan().length > 0; intento++) {
    const evitar = [...usadas.values()].slice(-MAX_EVITAR);
    const respuesta = await pedir({ tematica, edad, nivel, letras: faltan(), evitar, correcciones });
    if (!respuesta.bien) {
      error = respuesta.error;
      break;
    }
    uso.entrada += respuesta.uso.entrada;
    uso.salida += respuesta.uso.salida;

    correcciones = [];
    for (const dato of respuesta.preguntas) {
      const pregunta = preparar(dato, tematica, nivel, nuevoId);
      if (!pregunta || buenas.has(pregunta.letra)) continue;

      const problemas = problemasDe(pregunta);
      if (usadas.has(normalizar(pregunta.respuesta))) problemas.push("la respuesta ya existe");
      if (problemas.length > 0) {
        correcciones.push(`${pregunta.letra}: "${pregunta.respuesta}": ${problemas.join("; ")}`.slice(0, 600));
        continue;
      }
      buenas.set(pregunta.letra, pregunta);
      usadas.set(normalizar(pregunta.respuesta), pregunta.respuesta);
    }
    correcciones = correcciones.slice(0, 50);
  }

  return {
    preguntas: LETRAS.flatMap((l) => buenas.get(l) ?? []),
    faltan: faltan(),
    uso,
    error
  };
}

/** Convierte lo que llega en una pregunta. Devuelve null si ni siquiera tiene letra y respuesta. */
function preparar(dato: unknown, tematica: string, nivel: Nivel, nuevoId: () => string): Pregunta | null {
  if (typeof dato !== "object" || dato === null) return null;
  const p = dato as Partial<Pregunta>;
  if (!LETRAS.includes(p.letra as Letra) || typeof p.respuesta !== "string") return null;

  const limpiar = (texto: unknown) => (typeof texto === "string" ? texto.trim() : "");
  const respuesta = limpiar(p.respuesta);
  const base = {
    id: nuevoId(),
    letra: p.letra as Letra,
    tipo: p.tipo!,
    definicion: limpiar(p.definicion),
    respuesta,
    alternativas: [] as string[],
    dificultad: ajustarDificultad(p.dificultad, nivel),
    tematica
  };
  // Una alternativa mala no estropea la pregunta: se quita y ya está
  const alternativas = (Array.isArray(p.alternativas) ? p.alternativas : [])
    .map(limpiar)
    .filter((a) => a !== "" && normalizar(a) !== normalizar(respuesta))
    .filter((a) => problemasDe({ ...base, respuesta: a }).length === 0)
    .slice(0, 10);
  return { ...base, alternativas };
}

/** El nivel elegido manda: si no, la pregunta no saldría al jugar con ese nivel. */
function ajustarDificultad(valor: unknown, nivel: Nivel): Dificultad {
  const dificultad: Dificultad = valor === 1 || valor === 2 || valor === 3 ? valor : 2;
  if (nivel === "facil") return 1;
  if (nivel === "dificil" && dificultad === 1) return 2;
  return dificultad;
}

/** Precio aproximado en dólares con las tarifas de Claude Opus 5.5 (4 y 20 por millón de tokens). */
export const costeDe = ({ entrada, salida }: Uso) => (entrada * 4 + salida * 20) / 1_000_000;
