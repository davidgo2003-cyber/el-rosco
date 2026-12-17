/* Pulsadores: el primero que pulsa contesta y, si falla, la pregunta rebota a los demás. Solo puntos y tiempos, sin preguntas. */
import type { Fase } from "./tipos";

export const MIN_PULSADORES = 2;
export const MAX_PULSADORES = 8;
/** Para contestar, desde que se pulsa. */
export const RESPONDER_MS = 8000;
/** Si nadie pulsa en este tiempo, la pregunta se queda sin dueño. */
export const PULSAR_MS = 15_000;
/** Lo que espera quien se ha adelantado. */
export const CASTIGO_MS = 2000;
/** Al corregir una jugada se vuelve a la pregunta con al menos este tiempo. */
const MIN_CORRECCION_MS = 5000;

/** "leyendo": los pulsadores están cerrados. "abierto": el primero que pulsa contesta. */
export type PasoPulsadores = "leyendo" | "abierto" | "responde" | "resultado";

export interface EstadoPulsadores {
  fase: Fase;
  jugadores: readonly { id: string; puntos: number }[];
  /** Preguntas de la partida, sin las de desempate. */
  total: number;
  /** Si fallar quita un punto. */
  resta: boolean;
  paso: PasoPulsadores;
  /** Pregunta en juego, desde 0. */
  numero: number;
  valor: number;
  /** Los que siguen empatados. null fuera del desempate. */
  empatados: readonly string[] | null;
  /** Los que ya han fallado esta pregunta. */
  fallos: readonly string[];
  adelantados: readonly string[];
  castigoMs: number;
  /** Los que se han ido a media partida. */
  idos: readonly string[];
  quien: string | null;
  restanteMs: number;
  /** Hora de la última cuenta, o null con el reloj parado. */
  marca: number | null;
  ultima: { jugador: string | null; puntos: number } | null;
  ganadores: readonly string[] | null;
  /** Cómo estaba todo antes de la última jugada, para corregirla. */
  antes: EstadoPulsadores | null;
}

export type AccionPulsadores =
  | { tipo: "configurar"; jugadores: readonly string[]; total: number; resta: boolean; valor: number }
  /** Con el número de la pregunta, para que no cuente lo que llega tarde. */
  | { tipo: "pulsar"; jugador: string; numero: number }
  | { tipo: "abandonar"; jugador: string }
  /** Con lo que vale la pregunta que viene. */
  | { tipo: "siguiente"; valor: number }
  | { tipo: "empezar" | "abrir" | "acierto" | "fallo" | "nadie" | "corregir" | "pausar" | "reanudar" | "tick" | "volver" };

export const pulsadoresInicial = (): EstadoPulsadores => ({
  fase: "configuracion",
  jugadores: [],
  total: 10,
  resta: true,
  paso: "leyendo",
  numero: 0,
  valor: 1,
  empatados: null,
  fallos: [],
  adelantados: [],
  castigoMs: 0,
  idos: [],
  quien: null,
  restanteMs: 0,
  marca: null,
  ultima: null,
  ganadores: null,
  antes: null
});

/** Puede pulsar en esta pregunta, aunque ahora esté castigado. */
export const participa = ({ fallos, idos, empatados }: EstadoPulsadores, id: string) =>
  !fallos.includes(id) && !idos.includes(id) && (empatados === null || empatados.includes(id));

const quedaAlguien = (estado: EstadoPulsadores) => estado.jugadores.some(({ id }) => participa(estado, id));

const sumar = (estado: EstadoPulsadores, quien: string, puntos: number) =>
  estado.jugadores.map((j) => (j.id === quien ? { ...j, puntos: j.puntos + puntos } : j));

const sinDueno = (estado: EstadoPulsadores): EstadoPulsadores => ({
  ...estado,
  paso: "resultado",
  quien: null,
  marca: null,
  ultima: { jugador: null, puntos: 0 }
});

/** Deja fuera de la pregunta a quien contestaba y la abre para los demás. */
function fallar(estado: EstadoPulsadores, ahora: number, conCastigo = true): EstadoPulsadores {
  const quien = estado.quien!;
  // En el desempate no se resta: si no, se ganaría por el fallo de otro
  const puntos = conCastigo && estado.resta && estado.empatados === null ? -1 : 0;
  const nuevo: EstadoPulsadores = {
    ...estado,
    antes: { ...estado, antes: null },
    jugadores: sumar(estado, quien, puntos),
    fallos: [...estado.fallos, quien],
    paso: "abierto",
    quien: null,
    restanteMs: PULSAR_MS,
    castigoMs: 0,
    marca: ahora
  };
  return quedaAlguien(nuevo) ? nuevo : sinDueno(nuevo);
}

/** Descuenta el tiempo pasado. */
function alDia(estado: EstadoPulsadores, ahora: number): EstadoPulsadores {
  if (estado.fase !== "jugando" || estado.marca === null) return estado;
  const pasado = Math.max(0, ahora - estado.marca);
  if (pasado === 0) return estado;
  const nuevo = {
    ...estado,
    restanteMs: Math.max(0, estado.restanteMs - pasado),
    castigoMs: Math.max(0, estado.castigoMs - pasado),
    marca: ahora
  };
  if (nuevo.restanteMs > 0) return nuevo;
  return nuevo.paso === "responde" ? fallar(nuevo, ahora) : { ...sinDueno(nuevo), antes: { ...nuevo, antes: null } };
}

const alLeer = (estado: EstadoPulsadores, numero: number, valor: number): EstadoPulsadores => ({
  ...estado,
  paso: "leyendo",
  numero,
  valor,
  fallos: [],
  adelantados: [],
  castigoMs: 0,
  quien: null,
  restanteMs: PULSAR_MS,
  marca: null,
  ultima: null,
  antes: null
});

function siguiente(estado: EstadoPulsadores, valor: number): EstadoPulsadores {
  const numero = estado.numero + 1;
  if (numero < estado.total) return alLeer(estado, numero, valor);

  const presentes = estado.jugadores.filter((j) => !estado.idos.includes(j.id));
  const posibles = presentes.length > 0 ? presentes : estado.jugadores;
  const empatados = posibles.filter((j) => estado.empatados?.includes(j.id));
  // Si se han ido todos los que desempataban, deciden los demás
  const aspiran = empatados.length > 0 ? empatados : posibles;
  const mejor = Math.max(...aspiran.map((j) => j.puntos));
  const lideres = aspiran.filter((j) => j.puntos === mejor).map((j) => j.id);
  if (lideres.length > 1 && presentes.length > 0) return alLeer({ ...estado, empatados: lideres }, numero, 1);
  return { ...estado, fase: "fin", marca: null, ganadores: lideres };
}

export function reducirPulsadores(estado: EstadoPulsadores, accion: AccionPulsadores, ahora: number): EstadoPulsadores {
  const { fase } = estado;
  const jugando = fase === "jugando";
  switch (accion.tipo) {
    case "configurar": {
      const { jugadores, total, resta, valor } = accion;
      const valido =
        !jugando &&
        fase !== "pausa" &&
        jugadores.length >= MIN_PULSADORES &&
        jugadores.length <= MAX_PULSADORES &&
        new Set(jugadores).size === jugadores.length &&
        total > 0;
      if (!valido) return estado;
      const nuevo = { ...pulsadoresInicial(), jugadores: jugadores.map((id) => ({ id, puntos: 0 })), total, resta };
      return { ...alLeer(nuevo, 0, valor), fase: "listo" };
    }
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando" } : estado;
    case "abrir":
      if (!jugando || estado.paso !== "leyendo") return estado;
      return { ...estado, paso: "abierto", castigoMs: CASTIGO_MS, marca: ahora };
    case "tick":
      return alDia(estado, ahora);
    case "pulsar": {
      const { jugador, numero } = accion;
      if (!jugando || numero !== estado.numero || !estado.jugadores.some((j) => j.id === jugador)) return estado;
      if (!participa(estado, jugador)) return estado;
      const adelantado = estado.adelantados.includes(jugador);
      if (estado.paso === "leyendo") {
        return adelantado ? estado : { ...estado, adelantados: [...estado.adelantados, jugador] };
      }
      const nuevo = alDia(estado, ahora);
      if (nuevo.paso !== "abierto" || (adelantado && nuevo.castigoMs > 0)) return nuevo;
      return { ...nuevo, paso: "responde", quien: jugador, restanteMs: RESPONDER_MS };
    }
    case "acierto":
    case "fallo": {
      if (!jugando || estado.paso !== "responde") return estado;
      const nuevo = alDia(estado, ahora);
      if (nuevo.paso !== "responde") return nuevo;
      if (accion.tipo === "fallo") return fallar(nuevo, ahora);
      const quien = nuevo.quien!;
      return {
        ...nuevo,
        antes: { ...nuevo, antes: null },
        jugadores: sumar(nuevo, quien, nuevo.valor),
        paso: "resultado",
        marca: null,
        ultima: { jugador: quien, puntos: nuevo.valor }
      };
    }
    case "nadie": {
      if (!jugando || estado.paso !== "abierto") return estado;
      const nuevo = alDia(estado, ahora);
      return nuevo.paso === "abierto" ? { ...sinDueno(nuevo), antes: { ...nuevo, antes: null } } : nuevo;
    }
    case "siguiente":
      return jugando && estado.paso === "resultado" ? siguiente(estado, accion.valor) : estado;
    case "corregir": {
      const { antes } = estado;
      if (!antes || fase === "configuracion") return estado;
      // Quien se haya ido desde entonces sigue fuera, también si era quien contestaba
      const vuelto = { ...antes, idos: estado.idos, fase: "pausa" as const, marca: null };
      const sigue = { ...vuelto, restanteMs: Math.max(MIN_CORRECCION_MS, antes.restanteMs) };
      if (sigue.quien === null || !estado.idos.includes(sigue.quien)) return sigue;
      return { ...fallar(sigue, ahora, false), antes: null, marca: null };
    }
    case "abandonar": {
      const { jugador } = accion;
      if (fase === "configuracion" || fase === "fin" || estado.idos.includes(jugador)) return estado;
      if (!estado.jugadores.some((j) => j.id === jugador)) return estado;
      const nuevo = { ...estado, idos: [...estado.idos, jugador] };
      if (nuevo.paso === "responde" && nuevo.quien === jugador) {
        const abierta = fallar(nuevo, ahora, false);
        return { ...abierta, antes: null, marca: jugando ? abierta.marca : null };
      }
      return nuevo.paso === "abierto" && !quedaAlguien(nuevo) ? sinDueno(nuevo) : nuevo;
    }
    case "pausar": {
      const nuevo = alDia(estado, ahora);
      return jugando ? { ...nuevo, fase: "pausa", marca: null } : nuevo;
    }
    case "reanudar": {
      if (fase !== "pausa") return estado;
      const corre = estado.paso === "abierto" || estado.paso === "responde";
      return { ...estado, fase: "jugando", marca: corre ? ahora : null };
    }
    case "volver":
      return jugando || fase === "configuracion" ? estado : pulsadoresInicial();
  }
}
