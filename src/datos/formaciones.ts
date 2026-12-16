/* El once: puestos, formaciones y sitio de cada uno en el campo. No contiene respuestas. */
import type { Letra } from "./letras";

export const PUESTOS = [
  "portero",
  "lateral derecho",
  "lateral izquierdo",
  "central",
  "medio",
  "extremo derecho",
  "extremo izquierdo",
  "delantero"
] as const;
/** Grupo del que se sortea el futbolista. */
export type Puesto = (typeof PUESTOS)[number];

const POSICIONES = {
  POR: { puesto: "portero", nombre: "Portería" },
  LD: { puesto: "lateral derecho", nombre: "Lateral derecho" },
  CTD: { puesto: "central", nombre: "Central derecho" },
  CTC: { puesto: "central", nombre: "Defensa central" },
  CTI: { puesto: "central", nombre: "Central izquierdo" },
  LI: { puesto: "lateral izquierdo", nombre: "Lateral izquierdo" },
  MCD: { puesto: "medio", nombre: "Medio derecho" },
  MCC: { puesto: "medio", nombre: "Medio centro" },
  MCI: { puesto: "medio", nombre: "Medio izquierdo" },
  ED: { puesto: "extremo derecho", nombre: "Extremo derecho" },
  EI: { puesto: "extremo izquierdo", nombre: "Extremo izquierdo" },
  DCD: { puesto: "delantero", nombre: "Delantera derecha" },
  DC: { puesto: "delantero", nombre: "Delantera centro" },
  DCI: { puesto: "delantero", nombre: "Delantera izquierda" }
} as const satisfies Record<string, { puesto: Puesto; nombre: string }>;

export type Posicion = keyof typeof POSICIONES;

/** Lo que identifica una casilla del tablero: una letra en el rosco, una posición en el fútbol. */
export type Casilla = Letra | Posicion;

export const esPosicion = (casilla: Casilla): casilla is Posicion => casilla in POSICIONES;
export const puestoDe = (posicion: Posicion): Puesto => POSICIONES[posicion].puesto;
export const nombreDePosicion = (posicion: Posicion): string => POSICIONES[posicion].nombre;

export interface Sitio {
  posicion: Posicion;
  /** De -1, banda izquierda, a 1, banda derecha. */
  x: number;
  /** De 0, la portería propia, a 1, la contraria. */
  y: number;
}

const sitio = (posicion: Posicion, x: number, y: number): Sitio => ({ posicion, x, y });

/** Once sitios en el orden en que se juegan: de la portería a la delantera. */
export const FORMACIONES = {
  "4-3-3": [
    sitio("POR", 0, 0.07),
    sitio("LD", 0.78, 0.3),
    sitio("CTD", 0.28, 0.24),
    sitio("CTI", -0.28, 0.24),
    sitio("LI", -0.78, 0.3),
    sitio("MCD", 0.45, 0.53),
    sitio("MCC", 0, 0.47),
    sitio("MCI", -0.45, 0.53),
    sitio("ED", 0.72, 0.78),
    sitio("EI", -0.72, 0.78),
    sitio("DC", 0, 0.86)
  ],
  "4-4-2": [
    sitio("POR", 0, 0.07),
    sitio("LD", 0.78, 0.3),
    sitio("CTD", 0.28, 0.24),
    sitio("CTI", -0.28, 0.24),
    sitio("LI", -0.78, 0.3),
    sitio("MCD", 0.26, 0.51),
    sitio("MCI", -0.26, 0.51),
    sitio("ED", 0.78, 0.6),
    sitio("EI", -0.78, 0.6),
    sitio("DCD", 0.3, 0.84),
    sitio("DCI", -0.3, 0.84)
  ],
  "3-5-2": [
    sitio("POR", 0, 0.07),
    sitio("CTD", 0.5, 0.26),
    sitio("CTC", 0, 0.23),
    sitio("CTI", -0.5, 0.26),
    sitio("LD", 0.84, 0.5),
    sitio("MCD", 0.4, 0.57),
    sitio("MCC", 0, 0.46),
    sitio("MCI", -0.4, 0.57),
    sitio("LI", -0.84, 0.5),
    sitio("DCD", 0.3, 0.84),
    sitio("DCI", -0.3, 0.84)
  ]
} as const satisfies Record<string, readonly Sitio[]>;

export type Formacion = keyof typeof FORMACIONES;
export const LISTA_FORMACIONES = Object.keys(FORMACIONES) as Formacion[];
