import type { Letra } from "../datos/letras";
import type { Pregunta, TipoPregunta } from "../datos/pregunta";
import { TEMATICA_GENERAL } from "../datos/tematica";
import { ganadorDe, segundosRestantes, turnoDe } from "../motor/partida";
import type {
  CasillaRosco,
  EstadoLetra,
  EstadoPartida,
  Fase,
  Ganador,
  Lado,
  MotivoFin,
  TipoJugada,
  Turno
} from "../motor/tipos";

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

/** Lo que se ve de cada jugador. */
export interface LadoVista {
  nombre: string;
  segundos: number;
  rosco: CasillaRosco[];
  actual: number | null;
  /** Letras falladas o sin contestar. Solo al final. */
  repaso: ItemRepaso[] | null;
}

export interface DueloVista {
  turno: Turno;
  /** El turno acaba de cambiar y el reloj espera a que se continúe. */
  cambio: boolean;
  /** Solo al final. */
  ganador: Ganador | null;
  jugadores: [LadoVista, LadoVista];
}

/**
 * Lo que puede ver el concursante. Nunca incluye la definición ni la respuesta
 * mientras se juega: solo aparecen en el repaso, con la partida acabada.
 * Al añadir un campo, hay que añadirlo también en electron/vista.js.
 * En un duelo, los datos de LadoVista son los de quien tiene el turno.
 */
export interface VistaPublica extends Ambiente, LadoVista {
  fase: Fase;
  motivoFin: MotivoFin | null;
  /** Solo mientras se juega. */
  tipoPista: TipoPregunta | null;
  /** Cuántas jugadas van. Baja al deshacer. */
  jugadas: number;
  ultimaJugada: { tipo: TipoJugada; indice: number } | null;
  /** La partida terminada es la mejor del jugador. */
  record: boolean;
  /** null con un solo concursante. */
  duelo: DueloVista | null;
}

export function crearVista(
  partida: EstadoPartida,
  preguntas: readonly Pregunta[],
  nombre: string,
  { tematica, camara }: Ambiente = { tematica: TEMATICA_GENERAL, camara: "fija" },
  record = false,
  /** El jugador de un duelo que no tiene el turno. */
  rival: { nombre: string; preguntas: readonly Pregunta[] } | null = null
): VistaPublica {
  const { fase, actual, historial } = partida;
  const ultima = historial.at(-1);
  const turno = turnoDe(partida);

  const verLadoDe = (lado: Lado, suyo: string, suyas: readonly Pregunta[]): LadoVista => ({
    nombre: suyo,
    segundos: segundosRestantes(lado),
    rosco: lado.rosco.map(({ letra, estado }) => ({ letra, estado })),
    actual: lado.actual,
    repaso: fase === "fin" ? crearRepaso(lado, suyas) : null
  });
  const propio = verLadoDe(partida, nombre, preguntas);
  const otro = partida.duelo && rival ? verLadoDe(partida.duelo.rival, rival.nombre, rival.preguntas) : null;

  return {
    fase,
    ...propio,
    motivoFin: partida.motivoFin,
    tematica,
    camara,
    tipoPista: fase === "jugando" && actual !== null ? (preguntas[actual]?.tipo ?? null) : null,
    jugadas: historial.length,
    ultimaJugada: ultima ? { tipo: ultima.tipo, indice: ultima.indice } : null,
    record: record && fase === "fin",
    duelo: otro && {
      turno,
      cambio: fase === "pausa" && partida.motivoPausa === "turno",
      ganador: ganadorDe(partida),
      jugadores: turno === 0 ? [propio, otro] : [otro, propio]
    }
  };
}

/** La misma vista, pero con los datos de un jugador concreto del duelo. */
export function verDesde(vista: VistaPublica, jugador: Turno): VistaPublica {
  const { duelo } = vista;
  return duelo && duelo.turno !== jugador ? { ...vista, ...duelo.jugadores[jugador], tipoPista: null } : vista;
}

function crearRepaso(lado: Lado, preguntas: readonly Pregunta[]): ItemRepaso[] {
  return lado.rosco.flatMap(({ letra, estado }, i) => {
    const pregunta = preguntas[i];
    if (estado === "acierto" || !pregunta) return [];
    return [{ letra, estado, respuesta: pregunta.respuesta, definicion: pregunta.definicion }];
  });
}
