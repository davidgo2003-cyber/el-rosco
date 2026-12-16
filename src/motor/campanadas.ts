/* Doce campanadas: una pregunta y una uva por campanada. Solo lleva uvas y tiempos, sin preguntas. */
import type { Fase } from "./tipos";

export const CAMPANADAS = 12;
/** Antes de la primera pregunta suenan los cuartos. */
export const CUARTOS_MS = 4000;
/** Lo que se oye la campanada antes de que el reloj vuelva a correr. */
export const ESPERA_MS = 2500;

export type EstadoUva = "pendiente" | "comida" | "perdida";

export interface EstadoCampanadas {
  fase: Fase;
  /** Tiempo de cada pregunta. */
  duracionMs: number;
  uvas: readonly EstadoUva[];
  /** Campanada en juego, o null al acabar. Pasa a la siguiente en cuanto se resuelve una. */
  actual: number | null;
  /** Mientras no llega a 0, la pregunta ya se ve pero su tiempo no corre. */
  esperaMs: number;
  restanteMs: number;
  /** Hora de la última cuenta, o null con el reloj parado. */
  marca: number | null;
}

export type AccionCampanadas =
  | { tipo: "configurar"; duracionMs: number }
  | { tipo: "empezar" | "acierto" | "fallo" | "corregir" | "pausar" | "reanudar" | "tick" | "volver" };

export const campanadasIniciales = (duracionMs = 10_000): EstadoCampanadas => ({
  fase: "configuracion",
  duracionMs,
  uvas: Array.from({ length: CAMPANADAS }, () => "pendiente" as const),
  actual: 0,
  esperaMs: CUARTOS_MS,
  restanteMs: duracionMs,
  marca: null
});

/** La última campanada resuelta, que es la única que se puede corregir. */
export function ultimaResuelta({ actual }: Pick<EstadoCampanadas, "actual">): number | null {
  if (actual === null) return CAMPANADAS - 1;
  return actual > 0 ? actual - 1 : null;
}

export const contarUvas = (uvas: readonly EstadoUva[]) => uvas.filter((uva) => uva === "comida").length;

function resolver(estado: EstadoCampanadas, uva: EstadoUva): EstadoCampanadas {
  const { actual, duracionMs } = estado;
  if (actual === null) return estado;
  const uvas = estado.uvas.with(actual, uva);
  if (actual === CAMPANADAS - 1) return { ...estado, fase: "fin", uvas, actual: null, esperaMs: 0, restanteMs: 0, marca: null };
  return { ...estado, uvas, actual: actual + 1, esperaMs: ESPERA_MS, restanteMs: duracionMs };
}

/** Descuenta el tiempo pasado. Si se acaba, suena la campanada y se pierde la uva. */
function alDia(estado: EstadoCampanadas, ahora: number): EstadoCampanadas {
  if (estado.fase !== "jugando" || estado.marca === null) return estado;
  const pasado = Math.max(0, ahora - estado.marca);
  if (pasado === 0) return estado;
  const esperaMs = Math.max(0, estado.esperaMs - pasado);
  const restanteMs = estado.restanteMs - Math.max(0, pasado - estado.esperaMs);
  const nuevo = { ...estado, esperaMs, restanteMs, marca: ahora };
  return restanteMs > 0 ? nuevo : resolver(nuevo, "perdida");
}

export function reducirCampanadas(estado: EstadoCampanadas, accion: AccionCampanadas, ahora: number): EstadoCampanadas {
  const { fase } = estado;
  switch (accion.tipo) {
    case "configurar":
      if (fase === "jugando" || fase === "pausa" || !(accion.duracionMs > 0)) return estado;
      return { ...campanadasIniciales(accion.duracionMs), fase: "listo" };
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando", marca: ahora } : estado;
    case "tick":
      return alDia(estado, ahora);
    case "acierto":
    case "fallo": {
      if (fase !== "jugando") return estado;
      // Una jugada que llega tarde no cuenta para la pregunta siguiente
      const nuevo = alDia(estado, ahora);
      if (nuevo.actual !== estado.actual || nuevo.esperaMs > 0) return nuevo;
      return resolver(nuevo, accion.tipo === "acierto" ? "comida" : "perdida");
    }
    case "corregir": {
      const nuevo = alDia(estado, ahora);
      const ultima = ultimaResuelta(estado);
      if (fase === "configuracion" || fase === "listo" || ultima === null) return nuevo;
      return { ...nuevo, uvas: nuevo.uvas.with(ultima, nuevo.uvas[ultima] === "comida" ? "perdida" : "comida") };
    }
    case "pausar": {
      const nuevo = alDia(estado, ahora);
      return nuevo.fase === "jugando" ? { ...nuevo, fase: "pausa", marca: null } : nuevo;
    }
    case "reanudar":
      return fase === "pausa" ? { ...estado, fase: "jugando", marca: ahora } : estado;
    case "volver":
      return fase === "jugando" || fase === "configuracion" ? estado : campanadasIniciales(estado.duracionMs);
  }
}
