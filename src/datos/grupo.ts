/* Jugadores y equipos que se guardan, para no escribirlos en cada partida. */
import { claveDe } from "./puntuaciones";

// Las dos listas están también en electron/grupo.js. Un test comprueba que coinciden.
export const COLORES = ["celeste", "azul", "violeta", "rosa", "naranja", "turquesa", "marron", "gris"] as const;
export const AVATARES = [
  "zorro", "buho", "gato", "oso", "pinguino", "reno", "conejo", "panda", "koala", "pulpo", "leon", "robot"
] as const;
export type Color = (typeof COLORES)[number];
export type Avatar = (typeof AVATARES)[number];

/** Cómo se dibuja a alguien. */
export interface Cara {
  color: Color;
  avatar: Avatar;
}

export interface Jugador extends Cara {
  id: string;
  nombre: string;
}

export interface Equipo extends Jugador {
  /** Identificadores de sus jugadores. Puede no tener ninguno apuntado. */
  miembros: string[];
}

export interface Grupo {
  jugadores: Jugador[];
  equipos: Equipo[];
}

export const MAX_GRUPO = 40;
export const MAX_NOMBRE = 16;
export const GRUPO_VACIO: Grupo = { jugadores: [], equipos: [] };

const todos = ({ jugadores, equipos }: Grupo): readonly Jugador[] => [...jugadores, ...equipos];

/** Busca por nombre, sin mirar tildes ni mayúsculas: es lo mismo que hacen las puntuaciones. */
export function caraDe(grupo: Grupo, nombre: string): Cara | null {
  const clave = claveDe(nombre);
  const suyo = clave && todos(grupo).find((j) => claveDe(j.nombre) === clave);
  return suyo ? { color: suyo.color, avatar: suyo.avatar } : null;
}

/** Por qué no vale un nombre, o null si vale. Equipos y jugadores no lo comparten: las puntuaciones van por él. */
export function problemaDeNombre(grupo: Grupo, nombre: string, id: string): "vacio" | "repetido" | null {
  const clave = claveDe(nombre);
  if (clave === "") return "vacio";
  return todos(grupo).some((j) => j.id !== id && claveDe(j.nombre) === clave) ? "repetido" : null;
}

/** El primero que no usa nadie o, si están todos, el menos usado. */
function menosUsado<T>(lista: readonly T[], usados: readonly T[]): T {
  const veces = (valor: T) => usados.filter((u) => u === valor).length;
  return [...lista].sort((a, b) => veces(a) - veces(b))[0]!;
}

export const caraLibre = (grupo: Grupo): Cara => ({
  color: menosUsado(COLORES, todos(grupo).map((j) => j.color)),
  avatar: menosUsado(AVATARES, todos(grupo).map((j) => j.avatar))
});

const poner = <T extends Jugador>(lista: readonly T[], nuevo: T): T[] =>
  lista.some((j) => j.id === nuevo.id) ? lista.map((j) => (j.id === nuevo.id ? nuevo : j)) : [...lista, nuevo];

export const guardarJugador = (grupo: Grupo, jugador: Jugador): Grupo => ({
  ...grupo,
  jugadores: poner(grupo.jugadores, jugador)
});

export const guardarEquipo = (grupo: Grupo, equipo: Equipo): Grupo => ({
  ...grupo,
  equipos: poner(grupo.equipos, equipo)
});

/** Quita un jugador, también de sus equipos, o un equipo. Sus puntuaciones se quedan. */
export const quitarDelGrupo = ({ jugadores, equipos }: Grupo, id: string): Grupo => ({
  jugadores: jugadores.filter((j) => j.id !== id),
  equipos: equipos.filter((e) => e.id !== id).map((e) => ({ ...e, miembros: e.miembros.filter((m) => m !== id) }))
});
