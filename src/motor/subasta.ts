/* La Subasta: se puja en voz alta por cuántas respuestas de un tema se es capaz de dar. Solo puntos y tiempos, sin las listas de respuestas. */
import type { Fase } from "./tipos";

export const MIN_SUBASTA = 2;
export const MAX_SUBASTA = 4;
export const MIN_RONDAS = 3;
export const MAX_RONDAS = 15;
export const MIN_SEGUNDOS = 20;
export const MAX_SEGUNDOS = 120;
/** Al corregir una respuesta se vuelve a la prueba con al menos este tiempo. */
const MIN_CORRECCION_MS = 5000;

/** "pujando": el reloj está parado y se apuntan las pujas. "prueba": quien ganó la puja contesta. */
export type PasoSubasta = "pujando" | "prueba" | "resultado";

export interface Puja {
  jugador: string;
  cantidad: number;
}

export interface EstadoSubasta {
  fase: Fase;
  jugadores: readonly { id: string; puntos: number }[];
  /** Rondas de la partida, sin las de desempate. */
  rondas: number;
  duracionMs: number;
  /** Ronda en juego, desde 0. */
  ronda: number;
  /** Respuestas válidas que tiene el tema: no se puede pujar más. */
  maximo: number;
  /** Quien abre la puja en esta ronda. Va rotando. */
  abre: string;
  paso: PasoSubasta;
  /** Pujas de la ronda, de la primera a la última. La última es la que manda. */
  pujas: readonly Puja[];
  /** Respuestas dadas por buenas en la prueba. */
  dichas: readonly string[];
  restanteMs: number;
  /** Hora de la última cuenta, o null con el reloj parado. */
  marca: number | null;
  /** Cómo acabó la última prueba. */
  ultima: { jugador: string; puntos: number; logrado: boolean } | null;
  /** Los que siguen empatados. null fuera del desempate. */
  empatados: readonly string[] | null;
  ganadores: readonly string[] | null;
  /** Cómo estaba todo antes de la última jugada, para corregirla. */
  antes: EstadoSubasta | null;
}

export type AccionSubasta =
  | { tipo: "configurar"; jugadores: readonly string[]; rondas: number; segundos: number; maximo: number }
  | { tipo: "pujar"; jugador: string; cantidad: number }
  /** Con una respuesta dada por buena. */
  | { tipo: "acierto"; respuesta: string }
  /** Con cuántas respuestas tiene el tema que viene. */
  | { tipo: "siguiente"; maximo: number }
  /** Otro tema para esta ronda, antes de la primera puja. No se puede corregir. */
  | { tipo: "cambiarTema"; maximo: number }
  /** adjudicar: nadie sube más y empieza la prueba. rendirse: quien contesta no llega. */
  | { tipo: "empezar" | "adjudicar" | "rendirse" | "corregir" | "pausar" | "reanudar" | "tick" | "volver" };

export const subastaInicial = (): EstadoSubasta => ({
  fase: "configuracion",
  jugadores: [],
  rondas: 6,
  duracionMs: 60_000,
  ronda: 0,
  maximo: 0,
  abre: "",
  paso: "pujando",
  pujas: [],
  dichas: [],
  restanteMs: 0,
  marca: null,
  ultima: null,
  empatados: null,
  ganadores: null,
  antes: null
});

/** La puja que manda, o null si nadie ha pujado. */
export const pujaDe = ({ pujas }: EstadoSubasta): Puja | null => pujas.at(-1) ?? null;

/** Puede pujar en esta ronda: en el desempate, solo los empatados. */
export const puja = ({ empatados, jugadores }: EstadoSubasta, id: string) =>
  jugadores.some((j) => j.id === id) && (empatados === null || empatados.includes(id));

const entero = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

const conAntes = (estado: EstadoSubasta): EstadoSubasta => ({ ...estado, antes: { ...estado, antes: null } });

function cerrar(estado: EstadoSubasta, logrado: boolean): EstadoSubasta {
  const { jugador, cantidad } = pujaDe(estado)!;
  const puntos = logrado ? cantidad : -cantidad;
  return {
    ...estado,
    jugadores: estado.jugadores.map((j) => (j.id === jugador ? { ...j, puntos: j.puntos + puntos } : j)),
    paso: "resultado",
    marca: null,
    ultima: { jugador, puntos, logrado }
  };
}

/** Descuenta el tiempo pasado. Si se acaba, la prueba está perdida. */
function alDia(estado: EstadoSubasta, ahora: number): EstadoSubasta {
  if (estado.fase !== "jugando" || estado.marca === null) return estado;
  const pasado = Math.max(0, ahora - estado.marca);
  if (pasado === 0) return estado;
  const nuevo = { ...estado, restanteMs: Math.max(0, estado.restanteMs - pasado), marca: ahora };
  return nuevo.restanteMs > 0 ? nuevo : cerrar(conAntes(nuevo), false);
}

function alPujar(estado: EstadoSubasta, ronda: number, maximo: number): EstadoSubasta {
  const pueden = estado.jugadores.filter((j) => puja(estado, j.id));
  return {
    ...estado,
    ronda,
    maximo,
    abre: pueden[ronda % pueden.length]!.id,
    paso: "pujando",
    pujas: [],
    dichas: [],
    restanteMs: estado.duracionMs,
    marca: null,
    ultima: null,
    antes: null
  };
}

function siguiente(estado: EstadoSubasta, maximo: number): EstadoSubasta {
  const ronda = estado.ronda + 1;
  if (ronda < estado.rondas) return alPujar(estado, ronda, maximo);
  const aspiran = estado.jugadores.filter((j) => puja(estado, j.id));
  const mejor = Math.max(...aspiran.map((j) => j.puntos));
  const lideres = aspiran.filter((j) => j.puntos === mejor).map((j) => j.id);
  if (lideres.length > 1) return alPujar({ ...estado, empatados: lideres }, ronda, maximo);
  return { ...estado, fase: "fin", marca: null, ganadores: lideres };
}

export function reducirSubasta(estado: EstadoSubasta, accion: AccionSubasta, ahora: number): EstadoSubasta {
  const { fase } = estado;
  const jugando = fase === "jugando";
  switch (accion.tipo) {
    case "configurar": {
      const { jugadores, rondas, segundos, maximo } = accion;
      const valido =
        !jugando &&
        fase !== "pausa" &&
        jugadores.length >= MIN_SUBASTA &&
        jugadores.length <= MAX_SUBASTA &&
        new Set(jugadores).size === jugadores.length &&
        entero(rondas, MIN_RONDAS, MAX_RONDAS) &&
        entero(segundos, MIN_SEGUNDOS, MAX_SEGUNDOS) &&
        entero(maximo, 1, Infinity);
      if (!valido) return estado;
      const nuevo: EstadoSubasta = {
        ...subastaInicial(),
        jugadores: jugadores.map((id) => ({ id, puntos: 0 })),
        rondas,
        duracionMs: segundos * 1000
      };
      return { ...alPujar(nuevo, 0, maximo), fase: "listo" };
    }
    case "empezar":
      return fase === "listo" ? { ...estado, fase: "jugando" } : estado;
    case "pujar": {
      const { jugador, cantidad } = accion;
      const actual = pujaDe(estado);
      const valida =
        jugando &&
        estado.paso === "pujando" &&
        puja(estado, jugador) &&
        entero(cantidad, (actual?.cantidad ?? 0) + 1, estado.maximo);
      return valida ? { ...conAntes(estado), pujas: [...estado.pujas, { jugador, cantidad }] } : estado;
    }
    case "adjudicar":
      if (!jugando || estado.paso !== "pujando" || !pujaDe(estado)) return estado;
      return { ...conAntes(estado), paso: "prueba", restanteMs: estado.duracionMs, marca: ahora };
    case "tick":
      return alDia(estado, ahora);
    case "acierto": {
      if (!jugando || estado.paso !== "prueba") return estado;
      const nuevo = alDia(estado, ahora);
      const respuesta = accion.respuesta.trim();
      if (nuevo.paso !== "prueba" || respuesta === "" || nuevo.dichas.includes(respuesta)) return nuevo;
      const sumado = { ...conAntes(nuevo), dichas: [...nuevo.dichas, respuesta] };
      return sumado.dichas.length >= pujaDe(sumado)!.cantidad ? cerrar(sumado, true) : sumado;
    }
    case "rendirse": {
      if (!jugando || estado.paso !== "prueba") return estado;
      const nuevo = alDia(estado, ahora);
      return nuevo.paso === "prueba" ? cerrar(conAntes(nuevo), false) : nuevo;
    }
    case "cambiarTema":
      if (fase === "configuracion" || fase === "fin" || estado.paso !== "pujando" || estado.pujas.length > 0) return estado;
      return entero(accion.maximo, 1, Infinity) ? { ...estado, maximo: accion.maximo, antes: null } : estado;
    case "siguiente":
      if (!jugando || estado.paso !== "resultado" || !entero(accion.maximo, 1, Infinity)) return estado;
      return siguiente(estado, accion.maximo);
    case "corregir": {
      const { antes } = estado;
      if (!antes || fase === "configuracion") return estado;
      // Se vuelve en pausa; en la prueba, con algo de tiempo para seguir
      const vuelto = { ...antes, fase: "pausa" as const, marca: null };
      if (vuelto.paso !== "prueba") return vuelto;
      return { ...vuelto, restanteMs: Math.max(MIN_CORRECCION_MS, antes.restanteMs) };
    }
    case "pausar": {
      const nuevo = alDia(estado, ahora);
      return jugando && nuevo.fase === "jugando" ? { ...nuevo, fase: "pausa", marca: null } : nuevo;
    }
    case "reanudar":
      if (fase !== "pausa") return estado;
      return { ...estado, fase: "jugando", marca: estado.paso === "prueba" ? ahora : null };
    case "volver":
      return jugando || fase === "configuracion" ? estado : subastaInicial();
  }
}
