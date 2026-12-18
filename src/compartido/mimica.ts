/* Lo que enseña una partida de Mímica Contrarreloj o de Palabras vetadas en la pantalla grande. */
import type { Cara } from "../datos/grupo";
import { equipoEnJuego, type EstadoMimica, type PasoMimica } from "../motor/mimica";
import type { Fase } from "../motor/tipos";
import type { Decorado } from "./vista";

/**
 * La palabra en juego no sale nunca de la ventana del presentador: solo su categoría.
 * Las acertadas se ven al momento; las pasadas, al acabar el turno.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface VistaMimica {
  minijuego: "mimica" | "vetadas";
  decorado: Decorado;
  fase: Exclude<Fase, "configuracion">;
  equipos: { nombre: string; cara: Cara; puntos: number }[];
  /** Turno en juego, desde 0, y cuántos tiene la partida (o la vuelta de desempate). */
  turno: number;
  turnos: number;
  desempate: boolean;
  /** El equipo que actúa, por su sitio. */
  enJuego: number;
  paso: PasoMimica;
  /** Categoría de la palabra en juego, solo mientras se actúa. */
  categoria: string;
  aciertos: string[];
  /** Solo con el turno acabado. */
  pasadas: string[] | null;
  /** Palabras vetadas: cuántas veces se ha dicho una vetada en el turno (cada una resta 1). */
  castigos: number;
  /** Palabras vetadas: las que se perdieron por decir una vetada. Solo con el turno acabado. */
  vetadas: string[] | null;
  /** La que se estaba actuando cuando se acabó el tiempo. Solo con el turno acabado. */
  enElAire: string | null;
  segundos: number;
  duracion: number;
  /** Quienes pueden jugar el desempate, por su sitio. null fuera de él. */
  empatados: number[] | null;
  ganadores: number[] | null;
}

export function crearVistaMimica(
  estado: EstadoMimica,
  equipos: readonly { nombre: string; cara: Cara }[],
  mazo: readonly { palabra: string; categoria: string }[],
  decorado: Decorado,
  juego: VistaMimica["minijuego"] = "mimica"
): VistaMimica | null {
  const { fase, paso, empatados, ganadores } = estado;
  if (fase === "configuracion") return null;
  const ids = estado.equipos.map((e) => e.id);
  const sitio = (id: string) => ids.indexOf(id);
  const palabra = (n: number) => mazo[n]?.palabra ?? "";
  const acabado = paso === "resultado";
  return {
    minijuego: juego,
    decorado,
    fase,
    equipos: estado.equipos.map(({ puntos }, i) => ({
      nombre: equipos[i]?.nombre ?? "",
      cara: equipos[i]?.cara ?? { color: "gris", avatar: "robot" },
      puntos
    })),
    turno: estado.turno,
    turnos: empatados ? empatados.length : estado.turnos * ids.length,
    desempate: empatados !== null,
    enJuego: sitio(equipoEnJuego(estado)),
    paso,
    categoria: paso === "actuando" ? (mazo[estado.palabra]?.categoria ?? "") : "",
    aciertos: estado.aciertos.map(palabra),
    pasadas: acabado ? estado.pasadas.map(palabra) : null,
    castigos: estado.vetadas.length,
    vetadas: acabado ? estado.vetadas.map(palabra) : null,
    enElAire: acabado ? palabra(estado.palabra) || null : null,
    segundos: paso === "preparado" ? Math.ceil(estado.duracionMs / 1000) : Math.ceil(estado.restanteMs / 1000),
    duracion: Math.ceil(estado.duracionMs / 1000),
    empatados: empatados && empatados.map(sitio),
    ganadores: fase === "fin" && ganadores ? ganadores.map(sitio) : null
  };
}
