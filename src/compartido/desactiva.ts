/* Lo que enseña una partida de Desactiva la Bomba en la pantalla grande. No lleva preguntas. */
import type { Cara } from "../datos/grupo";
import { cablesDe, equipoConBomba, turnosDe, type EstadoDesactiva, type PasoBomba } from "../motor/desactiva";
import type { Fase } from "../motor/tipos";
import type { Decorado } from "./vista";

/**
 * La pregunta la lee el presentador: aquí solo van la bomba, sus cables y el reloj.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface VistaDesactiva {
  minijuego: "desactiva";
  decorado: Decorado;
  fase: Exclude<Fase, "configuracion">;
  equipos: { nombre: string; cara: Cara; puntos: number }[];
  turno: number;
  turnos: number;
  /** El equipo que tiene la bomba, por su sitio. */
  enJuego: number;
  /** Bomba en juego, desde 0, y cuántas tiene cada turno. */
  bomba: number;
  bombas: number;
  cables: number;
  cortados: number;
  paso: PasoBomba;
  /** Lo último que pasó y cuántas jugadas van, para animarlo aunque se repita. */
  ultima: "acierto" | "fallo" | null;
  jugada: number;
  segundos: number;
  duracion: number;
  ganadores: number[] | null;
}

export function crearVistaDesactiva(
  estado: EstadoDesactiva,
  equipos: readonly { nombre: string; cara: Cara }[],
  decorado: Decorado
): VistaDesactiva | null {
  const { fase, ganadores } = estado;
  if (fase === "configuracion") return null;
  const ids = estado.equipos.map((e) => e.id);
  const sitio = (id: string) => ids.indexOf(id);
  return {
    minijuego: "desactiva",
    decorado,
    fase,
    equipos: estado.equipos.map(({ puntos }, i) => ({
      nombre: equipos[i]?.nombre ?? "",
      cara: equipos[i]?.cara ?? { color: "gris", avatar: "robot" },
      puntos
    })),
    turno: estado.turno,
    turnos: turnosDe(estado),
    enJuego: sitio(equipoConBomba(estado)),
    bomba: estado.bomba,
    bombas: estado.bombas,
    cables: cablesDe(estado.bomba),
    cortados: estado.cortados,
    paso: estado.paso,
    ultima: estado.ultima,
    jugada: estado.pregunta,
    segundos: Math.ceil(estado.restanteMs / 1000),
    duracion: Math.ceil(estado.duracionMs / 1000),
    ganadores: fase === "fin" && ganadores ? ganadores.map(sitio) : null
  };
}
