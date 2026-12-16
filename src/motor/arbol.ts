/* El árbol: cada equipo adorna el suyo y se juega la estrella. Solo lleva adornos, turnos y tiempos, sin preguntas. */
import type { Fase } from "./tipos";

export const MIN_EQUIPOS = 2;
export const MAX_EQUIPOS = 4;
/** Si nadie consigue la estrella, gana quien tenga más adornos. */
export const RONDAS = 12;
export const ROBO_MS = 10_000;
/** Margen para leer la pregunta, o para avisar a quien roba, antes de que corra el tiempo. */
export const ESPERA_MS = 3000;
/** Lo que se gana de tiempo con cada pista. */
export const TIEMPO_PISTA_MS = 10_000;
export const MAX_PISTAS = 2;
/** Lo que cuesta fallar la estrella. */
export const COSTE_ESTRELLA = 3;
/** Al corregir una jugada se vuelve a la pregunta con al menos este tiempo. */
const MIN_CORRECCION_MS = 5000;

/** Las tres preguntas que se pueden elegir, con lo que valen de salida. */
export const PREMIOS = { opciones: 1, definicion: 2, letras: 3 } as const;
export type Reto = keyof typeof PREMIOS | "estrella";

/** "robo": la ha fallado quien tenía el turno y contesta el equipo siguiente. */
export type Paso = "eligiendo" | "responde" | "robo" | "resultado";

export interface Jugada {
  equipo: number;
  acierto: boolean;
  /** Adornos que gana o que pierde. */
  adornos: number;
}

export interface EstadoArbol {
  fase: Fase;
  adornos: readonly number[];
  /** Adornos que hacen falta para intentar la estrella. */
  meta: number;
  duracionMs: number;
  turno: number;
  /** Desde 1. */
  ronda: number;
  paso: Paso;
  /** Número de la pregunta en juego, desde 0. Es -1 hasta que se elige la primera. */
  numero: number;
  reto: Reto | null;
  pistas: number;
  /** Opción que ya ha fallado quien tenía el turno. */
  descartada: number | null;
  /** Quién contesta ahora. */
  quien: number;
  esperaMs: number;
  restanteMs: number;
  /** Hora de la última cuenta, o null con el reloj parado. */
  marca: number | null;
  ultima: Jugada | null;
  /** Al acabar. Son varios si empatan. */
  ganadores: readonly number[] | null;
  /** Cómo estaba todo antes de la última jugada, para corregirla. */
  antes: EstadoArbol | null;
}

export type AccionArbol =
  | { tipo: "configurar"; equipos: number; meta: number; duracionMs: number }
  | { tipo: "elegir"; reto: Reto }
  | { tipo: "fallo"; opcion?: number }
  | { tipo: "empezar" | "pista" | "acierto" | "siguiente" | "corregir" | "pausar" | "reanudar" | "tick" | "volver" };

export const arbolInicial = (): EstadoArbol => ({
  fase: "configuracion",
  adornos: [0, 0],
  meta: 10,
  duracionMs: 30_000,
  turno: 0,
  ronda: 1,
  paso: "eligiendo",
  numero: -1,
  reto: null,
  pistas: 0,
  descartada: null,
  quien: 0,
  esperaMs: 0,
  restanteMs: 0,
  marca: null,
  ultima: null,
  ganadores: null,
  antes: null
});

/** Adornos que da acertar ahora mismo. La estrella no da adornos: da la partida. */
export function valorDe({ reto, pistas, paso }: Pick<EstadoArbol, "reto" | "pistas" | "paso">): number {
  if (reto === null || reto === "estrella") return 0;
  return paso === "robo" ? 1 : PREMIOS[reto] - pistas;
}

export const puedeIrPorLaEstrella = ({ adornos, turno, meta }: Pick<EstadoArbol, "adornos" | "turno" | "meta">) =>
  adornos[turno]! >= meta;

const enPregunta = ({ paso }: EstadoArbol) => paso === "responde" || paso === "robo";

function ganarPorAdornos(estado: EstadoArbol): EstadoArbol {
  const mejor = Math.max(...estado.adornos);
  const ganadores = estado.adornos.flatMap((n, i) => (n === mejor ? [i] : []));
  return { ...estado, fase: "fin", marca: null, ganadores };
}

function resolver(estado: EstadoArbol, acierto: boolean, opcion: number | null = null): EstadoArbol {
  const { reto, quien, paso } = estado;
  const antes = { ...estado, antes: null };
  // La estrella no se puede robar
  if (!acierto && paso === "responde" && reto !== "estrella") {
    return {
      ...estado,
      antes,
      paso: "robo",
      quien: (quien + 1) % estado.adornos.length,
      descartada: opcion,
      esperaMs: ESPERA_MS,
      restanteMs: ROBO_MS
    };
  }
  const cambio = acierto ? valorDe(estado) : reto === "estrella" ? -COSTE_ESTRELLA : 0;
  const adornos = estado.adornos.with(quien, Math.max(0, estado.adornos[quien]! + cambio));
  const nuevo: EstadoArbol = {
    ...estado,
    antes,
    adornos,
    paso: "resultado",
    ultima: { equipo: quien, acierto, adornos: cambio },
    esperaMs: 0,
    marca: null
  };
  return acierto && reto === "estrella" ? { ...nuevo, fase: "fin", ganadores: [quien] } : nuevo;
}

/** Descuenta el tiempo pasado. Si se acaba, cuenta como un fallo. */
function alDia(estado: EstadoArbol, ahora: number): EstadoArbol {
  if (estado.fase !== "jugando" || estado.marca === null || !enPregunta(estado)) return estado;
  const pasado = Math.max(0, ahora - estado.marca);
  if (pasado === 0) return estado;
  const restanteMs = estado.restanteMs - Math.max(0, pasado - estado.esperaMs);
  const nuevo = { ...estado, esperaMs: Math.max(0, estado.esperaMs - pasado), restanteMs, marca: ahora };
  return restanteMs > 0 ? nuevo : resolver({ ...nuevo, restanteMs: 0 }, false);
}

export function reducirArbol(estado: EstadoArbol, accion: AccionArbol, ahora: number): EstadoArbol {
  const { fase } = estado;
  const jugando = fase === "jugando";
  switch (accion.tipo) {
    case "configurar": {
      const { equipos, meta, duracionMs } = accion;
      if (jugando || fase === "pausa" || equipos < MIN_EQUIPOS || equipos > MAX_EQUIPOS) return estado;
      if (!(meta > 0) || !(duracionMs > 0)) return estado;
      return { ...arbolInicial(), fase: "listo", adornos: Array<number>(equipos).fill(0), meta, duracionMs };
    }
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando" } : estado;
    case "elegir":
      if (!jugando || estado.paso !== "eligiendo") return estado;
      if (accion.reto === "estrella" && !puedeIrPorLaEstrella(estado)) return estado;
      return {
        ...estado,
        paso: "responde",
        numero: estado.numero + 1,
        reto: accion.reto,
        pistas: 0,
        descartada: null,
        quien: estado.turno,
        esperaMs: ESPERA_MS,
        restanteMs: estado.duracionMs,
        marca: ahora,
        ultima: null,
        antes: null
      };
    case "tick":
      return alDia(estado, ahora);
    case "pista": {
      const nuevo = alDia(estado, ahora);
      if (!jugando || nuevo.paso !== "responde" || nuevo.reto !== "letras" || nuevo.pistas >= MAX_PISTAS) return nuevo;
      const restanteMs = Math.min(nuevo.duracionMs, nuevo.restanteMs + TIEMPO_PISTA_MS);
      return { ...nuevo, pistas: nuevo.pistas + 1, restanteMs };
    }
    case "acierto":
    case "fallo": {
      if (!jugando || !enPregunta(estado)) return estado;
      const nuevo = alDia(estado, ahora);
      // Si el tiempo se ha acabado justo antes, la jugada no es para quien roba
      if (nuevo.paso !== estado.paso || (nuevo.paso === "robo" && nuevo.esperaMs > 0)) return nuevo;
      return resolver(nuevo, accion.tipo === "acierto", accion.tipo === "fallo" ? (accion.opcion ?? null) : null);
    }
    case "siguiente": {
      if (!jugando || estado.paso !== "resultado") return estado;
      const turno = (estado.turno + 1) % estado.adornos.length;
      const ronda = turno === 0 ? estado.ronda + 1 : estado.ronda;
      if (ronda > RONDAS) return ganarPorAdornos(estado);
      return { ...estado, paso: "eligiendo", reto: null, turno, quien: turno, ronda, ultima: null };
    }
    case "corregir": {
      const { antes } = estado;
      if (!antes || fase === "listo" || fase === "configuracion") return estado;
      return { ...antes, fase: "pausa", marca: null, restanteMs: Math.max(MIN_CORRECCION_MS, antes.restanteMs) };
    }
    case "pausar": {
      const nuevo = alDia(estado, ahora);
      return jugando ? { ...nuevo, fase: "pausa", marca: null } : nuevo;
    }
    case "reanudar":
      return fase === "pausa" ? { ...estado, fase: "jugando", marca: ahora } : estado;
    case "volver":
      return jugando || fase === "configuracion" ? estado : arbolInicial();
  }
}
