import type { Letra } from "../datos/letras";
import type { Pregunta, TipoPregunta } from "../datos/pregunta";
import { TEMATICA_GENERAL } from "../datos/tematica";
import { segundosRestantes } from "../motor/partida";
import type { CasillaRosco, EstadoLetra, EstadoPartida, Fase, MotivoFin, TipoJugada } from "../motor/tipos";

/** Cómo se ve el rosco durante la partida. Se elige en Ajustes. */
export const CAMARAS = ["fija", "inclina", "cerca"] as const;
export type Camara = (typeof CAMARAS)[number];

/** Lo que no cambia las reglas, solo el aspecto. */
export interface Ambiente {
  tematica: string;
  camara: Camara;
}

export interface ItemRepaso {
  letra: Letra;
  estado: Exclude<EstadoLetra, "acierto">;
  respuesta: string;
  definicion: string;
}

/**
 * Lo que puede ver el concursante. Nunca incluye la definición ni la respuesta
 * mientras se juega: solo aparecen en el repaso, con la partida acabada.
 * Al añadir un campo, hay que añadirlo también en electron/vista.js.
 */
export interface VistaPublica extends Ambiente {
  fase: Fase;
  motivoFin: MotivoFin | null;
  nombre: string;
  segundos: number;
  rosco: CasillaRosco[];
  actual: number | null;
  /** Solo mientras se juega. */
  tipoPista: TipoPregunta | null;
  /** Cuántas jugadas van. Baja al deshacer. */
  jugadas: number;
  ultimaJugada: { tipo: TipoJugada; indice: number } | null;
  /** Letras falladas o sin contestar. Solo al final. */
  repaso: ItemRepaso[] | null;
  /** La partida terminada es la mejor del jugador. */
  record: boolean;
}

export function crearVista(
  partida: EstadoPartida,
  preguntas: readonly Pregunta[],
  nombre: string,
  { tematica, camara }: Ambiente = { tematica: TEMATICA_GENERAL, camara: "fija" },
  record = false
): VistaPublica {
  const { fase, actual, historial } = partida;
  const ultima = historial.at(-1);

  return {
    fase,
    motivoFin: partida.motivoFin,
    nombre,
    tematica,
    camara,
    segundos: segundosRestantes(partida),
    rosco: partida.rosco.map(({ letra, estado }) => ({ letra, estado })),
    actual,
    tipoPista: fase === "jugando" && actual !== null ? (preguntas[actual]?.tipo ?? null) : null,
    jugadas: historial.length,
    ultimaJugada: ultima ? { tipo: ultima.tipo, indice: ultima.indice } : null,
    repaso: fase === "fin" ? crearRepaso(partida, preguntas) : null,
    record: record && fase === "fin"
  };
}

function crearRepaso(partida: EstadoPartida, preguntas: readonly Pregunta[]): ItemRepaso[] {
  return partida.rosco.flatMap(({ letra, estado }, i) => {
    const pregunta = preguntas[i];
    if (estado === "acierto" || !pregunta) return [];
    return [{ letra, estado, respuesta: pregunta.respuesta, definicion: pregunta.definicion }];
  });
}
