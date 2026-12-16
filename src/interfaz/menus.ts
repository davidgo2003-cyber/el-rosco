import { LETRAS, type Letra } from "../datos/letras";
import { caminoCorto } from "./movimiento";
import type { Juego, Modo } from "./sesion";

export type Nivel = "menu" | "modos" | "futbol";
export type Destino =
  | "modos"
  | "futbol"
  | "campanadas"
  | "puntuaciones" | "preguntas" | "ia" | "ajustes" | { juego: Juego; modo: Modo };

export interface Opcion {
  /** Ficha que la representa. No se puede repetir dentro del mismo nivel. */
  letra: Letra;
  nombre: string;
  detalle: string;
  color: string;
  va: Destino;
}

/** Solo se ve en Navidad, o con su decorado puesto. */
const NAVIDAD: Opcion = {
  letra: "N",
  nombre: "Navidad",
  detalle: "Doce campanadas: cada acierto, una uva",
  color: "#dfe9ff",
  va: "campanadas"
};

/** Para añadir un juego basta con una opción más, con una letra libre. */
export const OPCIONES: Record<Nivel, readonly Opcion[]> = {
  menu: [
    { letra: "R", nombre: "El rosco", detalle: "25 letras contra el reloj", color: "#ffc53a", va: "modos" },
    { letra: "F", nombre: "Fútbol", detalle: "Adivina un once, del portero al delantero", color: "#4fd8c0", va: "futbol" },
    { letra: "U", nombre: "Puntuaciones", detalle: "Récords y clasificación", color: "#7be495", va: "puntuaciones" },
    { letra: "P", nombre: "Preguntas", detalle: "Crea, corrige y comparte las tuyas", color: "#62e0ff", va: "preguntas" },
    { letra: "C", nombre: "Crear con IA", detalle: "Un rosco o un once sobre tu tema", color: "#b79bff", va: "ia" },
    { letra: "A", nombre: "Ajustes", detalle: "Tema visual, cámara y sonido", color: "#ff9f5a", va: "ajustes" }
  ],
  modos: [
    { letra: "F", nombre: "Familiar", detalle: "Alguien lee y controla", color: "#ffc53a", va: { juego: "rosco", modo: "familiar" } },
    { letra: "I", nombre: "Individual", detalle: "Lees y escribes tú", color: "#62e0ff", va: { juego: "rosco", modo: "individual" } },
    { letra: "V", nombre: "1 contra 1", detalle: "Rosco y reloj para cada uno", color: "#ff9f5a", va: { juego: "rosco", modo: "duelo" } }
  ],
  futbol: [
    { letra: "F", nombre: "Familiar", detalle: "Alguien lee y controla", color: "#4fd8c0", va: { juego: "futbol", modo: "familiar" } },
    { letra: "I", nombre: "Individual", detalle: "Lees y escribes tú", color: "#62e0ff", va: { juego: "futbol", modo: "individual" } },
    { letra: "V", nombre: "1 contra 1", detalle: "Once y reloj para cada uno", color: "#ff9f5a", va: { juego: "futbol", modo: "duelo" } }
  ]
};

/** Las opciones de un nivel. La de Navidad va detrás de los demás juegos. */
export function opcionesDe(nivel: Nivel, esNavidad: boolean): readonly Opcion[] {
  const opciones = OPCIONES[nivel];
  return nivel === "menu" && esNavidad ? opciones.toSpliced(2, 0, NAVIDAD) : opciones;
}

export const PASO = 360 / LETRAS.length;

/** Hacia dónde mira la letra elegida: a la derecha en el menú y arriba en los modos. */
const LADO: Record<Nivel, number> = { menu: 90, modos: 0, futbol: 0 };

/** Grados que debe tener el rosco para enseñar una letra, girando por el camino más corto. */
export function girarHasta(giro: number, nivel: Nivel, letra: Letra): number {
  return caminoCorto(giro, LADO[nivel] - LETRAS.indexOf(letra) * PASO);
}

/** Qué opción queda elegida al pulsar una tecla, o null si no es una tecla de movimiento. */
export function moverConTecla(tecla: string, actual: number, total: number): number | null {
  if (tecla === "ArrowDown" || tecla === "ArrowRight") return (actual + 1) % total;
  if (tecla === "ArrowUp" || tecla === "ArrowLeft") return (actual - 1 + total) % total;
  if (tecla === "Home") return 0;
  if (tecla === "End") return total - 1;
  return null;
}
