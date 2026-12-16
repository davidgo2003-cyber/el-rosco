import type { Nivel } from "./banco";
import type { Casilla } from "./formaciones";
import { normalizar } from "./validacion";

/** Familiar: alguien presenta. Individual: se lee y se escribe en la misma pantalla. Duelo: 1 contra 1, con presentador. */
export type Modo = "familiar" | "individual" | "duelo";

export type Juego = "rosco" | "futbol";

/** Una partida terminada. */
export interface Puntuacion {
  id: string;
  jugador: string;
  /** En formato ISO. */
  fecha: string;
  /** Sin él, es del rosco: las primeras partidas guardadas no lo llevan. */
  juego?: "futbol";
  modo: Modo;
  /** En el fútbol, la formación. */
  tematica: string;
  nivel: Nivel;
  /** Tiempo elegido para la partida. */
  segundos: number;
  aciertos: number;
  fallos: number;
  restanteMs: number;
  /** Qué letras o posiciones se acertaron y se fallaron. Las primeras partidas guardadas no lo llevan. */
  casillas?: { bien: Casilla[]; mal: Casilla[] };
  /** Solo en un duelo. */
  duelo?: { rival: string; resultado: "gana" | "pierde" | "empata" };
}

/** Solo se comparan partidas con las mismas condiciones. */
export type Categoria = Pick<Puntuacion, "juego" | "modo" | "nivel" | "segundos">;

export interface Puesto {
  /** Dos jugadores empatados comparten puesto. */
  puesto: number;
  jugador: string;
  mejor: Puntuacion;
  partidas: number;
  /** Duelos ganados. */
  victorias: number;
}

export interface Logro {
  tipo: "record" | "primera" | "guardada";
  /** Aciertos del récord del jugador, contando esta partida. */
  mejor: number;
}

/** Al pasar de aquí se olvidan las más antiguas. */
export const MAX_PUNTUACIONES = 5000;

/** "Ana", "ana" y " Aná " son la misma persona. */
export const claveDe = (jugador: string) => normalizar(jugador).replace(/\s+/g, " ");

export const claveCategoria = ({ juego, modo, nivel, segundos }: Categoria) =>
  `${juego ?? "rosco"}/${modo}/${nivel}/${segundos}`;

/** Negativo si la primera es mejor: más aciertos, después menos fallos y después más tiempo. */
export function comparar(a: Puntuacion, b: Puntuacion): number {
  return b.aciertos - a.aciertos || a.fallos - b.fallos || b.restanteMs - a.restanteMs;
}

/** Añade una partida al principio. Si ya estaba, la sustituye. */
export function anotar(lista: readonly Puntuacion[], nueva: Puntuacion): Puntuacion[] {
  return [nueva, ...quitar(lista, nueva.id)].slice(0, MAX_PUNTUACIONES);
}

export const quitar = (lista: readonly Puntuacion[], id: string) => lista.filter((p) => p.id !== id);

const deCategoria = (lista: readonly Puntuacion[], categoria: Categoria) =>
  lista.filter((p) => claveCategoria(p) === claveCategoria(categoria));

/** Qué supone una partida para su jugador, comparada con las demás suyas. */
export function logroDe(lista: readonly Puntuacion[], nueva: Puntuacion): Logro {
  const clave = claveDe(nueva.jugador);
  const [anterior] = deCategoria(quitar(lista, nueva.id), nueva)
    .filter((p) => claveDe(p.jugador) === clave)
    .sort(comparar);

  if (!anterior) return { tipo: "primera", mejor: nueva.aciertos };
  const record = nueva.aciertos > 0 && comparar(nueva, anterior) < 0;
  return { tipo: record ? "record" : "guardada", mejor: Math.max(nueva.aciertos, anterior.aciertos) };
}

/** Jugadores sin repetir, primero los más recientes y con el nombre como lo escribieron la última vez. */
export function listarJugadores(lista: readonly Puntuacion[]): string[] {
  const nombres = new Map<string, string>();
  for (const { jugador } of lista) if (!nombres.has(claveDe(jugador))) nombres.set(claveDe(jugador), jugador);
  return [...nombres.values()];
}

/** Categorías con alguna partida, primero la última que se ha jugado. */
export function listarCategorias(lista: readonly Puntuacion[]): Categoria[] {
  const vistas = new Map<string, Categoria>();
  for (const { juego, modo, nivel, segundos } of lista) {
    const categoria: Categoria = { ...(juego && { juego }), modo, nivel, segundos };
    if (!vistas.has(claveCategoria(categoria))) vistas.set(claveCategoria(categoria), categoria);
  }
  return [...vistas.values()];
}

/** La mejor partida de cada jugador, ordenadas. */
export function clasificar(lista: readonly Puntuacion[], categoria: Categoria): Puesto[] {
  const nombres = new Map(listarJugadores(lista).map((nombre) => [claveDe(nombre), nombre]));
  const porJugador = new Map<string, Puntuacion[]>();
  for (const p of deCategoria(lista, categoria)) {
    const clave = claveDe(p.jugador);
    porJugador.set(clave, [...(porJugador.get(clave) ?? []), p]);
  }

  const puestos = [...porJugador]
    .map(([clave, suyas]) => ({
      puesto: 0,
      jugador: nombres.get(clave)!,
      mejor: [...suyas].sort(comparar)[0]!,
      partidas: suyas.length,
      victorias: suyas.filter((p) => p.duelo?.resultado === "gana").length
    }))
    .sort((a, b) => comparar(a.mejor, b.mejor) || a.mejor.fecha.localeCompare(b.mejor.fecha));
  puestos.forEach((p, i) => {
    const previo = puestos[i - 1];
    p.puesto = previo && comparar(previo.mejor, p.mejor) === 0 ? previo.puesto : i + 1;
  });
  return puestos;
}
