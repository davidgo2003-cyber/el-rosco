/* Futbolistas escritos por la IA: los pide, comprueba cada uno y vuelve a pedir los que fallan. */
import type { Nivel } from "./banco";
import { PUESTOS, type Puesto } from "./formaciones";
import { problemasDeFutbolista } from "./futbol";
import { ajustarDificultad, type ErrorIA, type RespuestaIA, type Uso } from "./generacion";
import { esElMismo, type FutbolistaPropio } from "./plantilla";
import { LIMITES } from "./validacion";

export interface PeticionFutbolIA {
  tema: string;
  nivel: Nivel;
  /** Uno por futbolista: los puestos se repiten. */
  puestos: Puesto[];
  evitar: string[];
  correcciones: string[];
}

/** Los que hacen falta para poder jugar con cualquier formación. */
export const PLANTILLA: readonly Puesto[] = [
  "portero",
  "lateral derecho",
  "lateral izquierdo",
  "central",
  "central",
  "central",
  "medio",
  "medio",
  "medio",
  "extremo derecho",
  "extremo izquierdo",
  "delantero",
  "delantero"
];

export interface OnceGenerado {
  futbolistas: FutbolistaPropio[];
  faltan: Puesto[];
  uso: Uso;
  /** Por qué se paró antes de tenerlos todos, si fue por un error. */
  error: ErrorIA | null;
}

const INTENTOS = 3;
const MAX_EVITAR = 500;

export async function generarOnce(
  { tema, nivel, existentes }: { tema: string; nivel: Nivel; existentes: readonly FutbolistaPropio[] },
  pedir: (peticion: PeticionFutbolIA) => Promise<RespuestaIA>,
  nuevoId: () => string
): Promise<OnceGenerado> {
  const buenos: FutbolistaPropio[] = [];
  const faltan = [...PLANTILLA];
  const uso: Uso = { entrada: 0, salida: 0 };
  let correcciones: string[] = [];
  let error: ErrorIA | null = null;

  for (let intento = 0; intento < INTENTOS && faltan.length > 0; intento++) {
    const evitar = [...existentes, ...buenos].map((f) => f.nombre).slice(-MAX_EVITAR);
    const respuesta = await pedir({ tema, nivel, puestos: [...faltan], evitar, correcciones });
    if (!respuesta.bien) {
      error = respuesta.error;
      break;
    }
    uso.entrada += respuesta.uso.entrada;
    uso.salida += respuesta.uso.salida;

    correcciones = [];
    for (const dato of respuesta.lista) {
      const f = preparar(dato, tema, nivel, nuevoId);
      const hueco = f ? faltan.indexOf(f.puesto) : -1;
      if (!f || hueco < 0) continue;

      const problemas = problemasDeFutbolista(f);
      if ([...existentes, ...buenos].some((otro) => esElMismo(f, otro))) problemas.push("ese futbolista ya está");
      if (problemas.length > 0) {
        correcciones.push(`${f.puesto}: "${f.nombre}": ${problemas.join("; ")}`.slice(0, 600));
        continue;
      }
      buenos.push(f);
      faltan.splice(hueco, 1);
    }
    correcciones = correcciones.slice(0, 50);
  }

  buenos.sort((a, b) => PUESTOS.indexOf(a.puesto) - PUESTOS.indexOf(b.puesto));
  return { futbolistas: buenos, faltan, uso, error };
}

/** Convierte lo que llega en un futbolista. Devuelve null si ni siquiera tiene puesto y nombre. */
function preparar(dato: unknown, tema: string, nivel: Nivel, nuevoId: () => string): FutbolistaPropio | null {
  if (typeof dato !== "object" || dato === null) return null;
  const f = dato as Partial<FutbolistaPropio>;
  const limpiar = (texto: unknown) => (typeof texto === "string" ? texto.trim() : "");
  const nombre = limpiar(f.nombre);
  if (!PUESTOS.includes(f.puesto as Puesto) || nombre === "") return null;

  // Una alternativa mala no estropea al futbolista: se quita y ya está
  const alternativas = [...new Set((Array.isArray(f.alternativas) ? f.alternativas : []).map(limpiar))]
    .filter((a) => a !== "" && a !== nombre && a.length <= LIMITES.respuesta)
    .slice(0, LIMITES.alternativas);
  return {
    id: nuevoId(),
    puesto: f.puesto as Puesto,
    nombre,
    alternativas,
    pista: limpiar(f.pista),
    dificultad: ajustarDificultad(f.dificultad, nivel),
    tema
  };
}
