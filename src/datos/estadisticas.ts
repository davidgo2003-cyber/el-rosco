/* Estadísticas de un jugador, calculadas con sus partidas guardadas. */
import { esPosicion, puestoDe, type Casilla, type Puesto } from "./formaciones";
import { claveDe, type Juego, type Puntuacion } from "./puntuaciones";

/** Lo que se cuenta por separado: una letra en el rosco o un puesto en el fútbol, sin distinguir formaciones. */
export type Grupo = Casilla | Puesto;

export interface Cuenta {
  bien: number;
  mal: number;
}

export interface Estadisticas {
  partidas: number;
  aciertos: number;
  fallos: number;
  /** Aciertos por partida. */
  media: number;
  /** Lo mismo con las últimas cinco. null si no hay más de cinco partidas con las que comparar. */
  mediaReciente: number | null;
  mejor: Puntuacion;
  /** Días seguidos con alguna partida, en su mejor momento. */
  racha: number;
  duelos: { jugados: number; ganados: number };
  /** Las últimas, de la más antigua a la más reciente. */
  evolucion: Puntuacion[];
  /** Vacío si todas las partidas son anteriores a que se guardara cada letra. */
  grupos: Map<Grupo, Cuenta>;
}

const RECIENTES = 5;
const EVOLUCION = 20;
/** Con menos respuestas, un porcentaje no dice nada. */
export const MINIMO_FLOJAS = 3;

export type Valor = "buena" | "regular" | "floja";

export const porcentaje = ({ bien, mal }: Cuenta) => (bien + mal === 0 ? 0 : Math.round((bien / (bien + mal)) * 100));

export const valorDe = (cuenta: Cuenta): Valor => {
  const p = porcentaje(cuenta);
  return p >= 75 ? "buena" : p >= 50 ? "regular" : "floja";
};

const juegoDe = (p: Puntuacion): Juego => p.juego ?? "rosco";

/** Juegos con alguna partida del jugador, primero el último que ha jugado. */
export const juegosDe = (lista: readonly Puntuacion[], jugador: string): Juego[] => [
  ...new Set(lista.filter((p) => claveDe(p.jugador) === claveDe(jugador)).map(juegoDe))
];

/** @param lista primero las partidas más recientes. Devuelve null si no ha jugado a ese juego. */
export function estadisticasDe(lista: readonly Puntuacion[], jugador: string, juego: Juego): Estadisticas | null {
  const suyas = lista.filter((p) => claveDe(p.jugador) === claveDe(jugador) && juegoDe(p) === juego);
  const [primera] = suyas;
  if (!primera) return null;

  const sumar = (partidas: readonly Puntuacion[], campo: "aciertos" | "fallos") =>
    partidas.reduce((total, p) => total + p[campo], 0);
  const aciertos = sumar(suyas, "aciertos");
  const duelos = suyas.filter((p) => p.duelo);

  return {
    partidas: suyas.length,
    aciertos,
    fallos: sumar(suyas, "fallos"),
    media: aciertos / suyas.length,
    mediaReciente: suyas.length > RECIENTES ? sumar(suyas.slice(0, RECIENTES), "aciertos") / RECIENTES : null,
    mejor: suyas.reduce((mejor, p) => (p.aciertos > mejor.aciertos ? p : mejor), primera),
    racha: mejorRacha(suyas.map((p) => p.fecha)),
    duelos: { jugados: duelos.length, ganados: duelos.filter((p) => p.duelo?.resultado === "gana").length },
    evolucion: suyas.slice(0, EVOLUCION).reverse(),
    grupos: agrupar(suyas)
  };
}

/** Las peores con respuestas suficientes, primero la que peor se da. */
export function flojasDe(grupos: ReadonlyMap<Grupo, Cuenta>, cuantas = 3): Grupo[] {
  return [...grupos]
    .filter(([, c]) => c.bien + c.mal >= MINIMO_FLOJAS && valorDe(c) !== "buena")
    .sort(([, a], [, b]) => porcentaje(a) - porcentaje(b) || b.mal - a.mal)
    .slice(0, cuantas)
    .map(([grupo]) => grupo);
}

function agrupar(partidas: readonly Puntuacion[]) {
  const grupos = new Map<Grupo, Cuenta>();
  for (const { casillas } of partidas) {
    for (const campo of ["bien", "mal"] as const) {
      for (const casilla of casillas?.[campo] ?? []) {
        const grupo = esPosicion(casilla) ? puestoDe(casilla) : casilla;
        const cuenta = grupos.get(grupo) ?? { bien: 0, mal: 0 };
        grupos.set(grupo, { ...cuenta, [campo]: cuenta[campo] + 1 });
      }
    }
  }
  return grupos;
}

/** Número de día según el calendario del ordenador, para que dos días seguidos se lleven siempre uno. */
function diaDe(fecha: string) {
  const d = new Date(fecha);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
}

function mejorRacha(fechas: readonly string[]) {
  const dias = [...new Set(fechas.map(diaDe))].sort((a, b) => a - b);
  let mejor = 0;
  let actual = 0;
  dias.forEach((dia, i) => {
    actual = dia - (dias[i - 1] ?? NaN) === 1 ? actual + 1 : 1;
    mejor = Math.max(mejor, actual);
  });
  return mejor;
}
