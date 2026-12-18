import { LETRAS, type Letra } from "../datos/letras";
import { caminoCorto } from "./movimiento";
import type { Juego, Modo } from "./sesion";

/** El principal y sus submenús. "taller" es el de las preguntas. */
export type Nivel = "menu" | "jugar" | "modos" | "futbol" | "taller";
export type Destino =
  | Exclude<Nivel, "menu">
  | "noche" | "campanadas" | "arbol" | "mecha" | "pulsadores" | "subasta" | "mimica" | "desactiva" | "enigma" | "alturas" | "vetadas" | "precio" | "puntuaciones" | "preguntas" | "vestuario" | "juegos" | "ia" | "ajustes" | { juego: Juego; modo: Modo };

export interface Opcion {
  /** Ficha que la representa. No se puede repetir dentro del mismo nivel. */
  letra: Letra;
  nombre: string;
  detalle: string;
  color: string;
  va: Destino;
}

/** Solo se ve en Navidad, o con su decorado puesto. */
const DE_NAVIDAD: readonly Opcion[] = [
  { letra: "A", nombre: "El árbol", detalle: "Por equipos, a por la estrella", color: "#b79bff", va: "arbol" },
  { letra: "C", nombre: "Doce campanadas", detalle: "Cada acierto, una uva", color: "#dfe9ff", va: "campanadas" }
];

/**
 * El menú principal no debe crecer: un juego nuevo va en "jugar" o en un submenú suyo,
 * con una letra libre dentro de ese nivel.
 */
export const OPCIONES: Record<Nivel, readonly Opcion[]> = {
  menu: [
    { letra: "J", nombre: "Jugar", detalle: "Elige un juego y reúne a la familia", color: "#ffc53a", va: "jugar" },
    { letra: "P", nombre: "Preguntas", detalle: "Las tuyas, o creadas con IA", color: "#62e0ff", va: "taller" },
    { letra: "U", nombre: "Puntuaciones", detalle: "Récords y clasificación", color: "#7be495", va: "puntuaciones" },
    { letra: "A", nombre: "Ajustes", detalle: "Tema visual, cámara y sonido", color: "#ff9f5a", va: "ajustes" }
  ],
  jugar: [
    { letra: "N", nombre: "Noche de concurso", detalle: "Varias pruebas seguidas y un marcador de la noche", color: "#ffc53a", va: "noche" },
    { letra: "R", nombre: "El rosco", detalle: "25 letras contra el reloj", color: "#ffc53a", va: "modos" },
    { letra: "F", nombre: "Fútbol", detalle: "Adivina un once, del portero al delantero", color: "#4fd8c0", va: "futbol" },
    { letra: "M", nombre: "Mecha corta", detalle: "Pasa la bomba, cada uno con su móvil", color: "#ff9f5a", va: "mecha" },
    { letra: "P", nombre: "Pulsadores", detalle: "El más rápido contesta", color: "#62e0ff", va: "pulsadores" },
    { letra: "S", nombre: "La Subasta", detalle: "Puja cuántas sabes decir… y dilas", color: "#7be495", va: "subasta" },
    { letra: "I", nombre: "Mímica Contrarreloj", detalle: "Represéntalo sin hablar antes de que se acabe el tiempo", color: "#ff7eb6", va: "mimica" },
    { letra: "D", nombre: "Desactiva la Bomba", detalle: "Corta los cables acertando antes de que explote", color: "#c58bff", va: "desactiva" },
    { letra: "E", nombre: "Enigma", detalle: "Descifra el mensaje secreto antes que nadie", color: "#62e0ff", va: "enigma" },
    { letra: "L", nombre: "Cinco alturas", detalle: "Elige categoría y altura: cuanto más alto, más vale", color: "#ffc53a", va: "alturas" },
    { letra: "V", nombre: "Palabras vetadas", detalle: "Explícala sin decir las palabras prohibidas", color: "#ff9f5a", va: "vetadas" },
    { letra: "Q", nombre: "Sin pasarse", detalle: "Precios y cifras: gana quien más se acerca sin pasarse", color: "#7be495", va: "precio" }
  ],
  taller: [
    { letra: "P", nombre: "Mis preguntas", detalle: "Crea, corrige y comparte", color: "#62e0ff", va: "preguntas" },
    { letra: "T", nombre: "Temas y palabras", detalle: "Subasta, Mímica, Cinco alturas, Palabras vetadas y Sin pasarse", color: "#7be495", va: "juegos" },
    { letra: "V", nombre: "Vestuario", detalle: "Tus futbolistas, por temas", color: "#4fd8c0", va: "vestuario" },
    { letra: "C", nombre: "Crear con IA", detalle: "Un rosco o un once sobre tu tema", color: "#b79bff", va: "ia" }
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

/** Cómo se llama cada nivel para el lector de pantalla. */
export const NOMBRE_NIVEL: Record<Nivel, string> = {
  menu: "Menú principal",
  jugar: "Elige un juego",
  modos: "Modo del rosco",
  futbol: "Modo de fútbol",
  taller: "Preguntas"
};

/** Las opciones de un nivel. Los de Navidad van detrás de los demás juegos. */
export function opcionesDe(nivel: Nivel, esNavidad: boolean): readonly Opcion[] {
  const opciones = OPCIONES[nivel];
  return nivel === "jugar" && esNavidad ? [...opciones, ...DE_NAVIDAD] : opciones;
}

export const PASO = 360 / LETRAS.length;

/** Hacia dónde mira la letra elegida: a la derecha en el menú principal y arriba en los demás. */
const ladoDe = (nivel: Nivel) => (nivel === "menu" ? 90 : 0);

/** Grados que debe tener el rosco para enseñar una letra, girando por el camino más corto. */
export function girarHasta(giro: number, nivel: Nivel, letra: Letra): number {
  return caminoCorto(giro, ladoDe(nivel) - LETRAS.indexOf(letra) * PASO);
}

/** Qué opción queda elegida al pulsar una tecla, o null si no es una tecla de movimiento. */
export function moverConTecla(tecla: string, actual: number, total: number): number | null {
  if (tecla === "ArrowDown" || tecla === "ArrowRight") return (actual + 1) % total;
  if (tecla === "ArrowUp" || tecla === "ArrowLeft") return (actual - 1 + total) % total;
  if (tecla === "Home") return 0;
  if (tecla === "End") return total - 1;
  return null;
}
