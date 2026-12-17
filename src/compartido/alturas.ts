/* Lo que enseña una partida de Cinco alturas en la pantalla grande. No importa las preguntas: las recibe. */
import type { Cara } from "../datos/grupo";
import {
  equipoDeAlturas,
  turnosDeAlturas,
  valorCarta,
  valorRobo,
  type EstadoAlturas,
  type PasoAlturas
} from "../motor/alturas";
import type { Fase } from "../motor/tipos";
import type { Decorado } from "./vista";

/**
 * El tablero y la pregunta en juego los ve todo el mundo; la respuesta, solo con la carta resuelta.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface VistaAlturas {
  minijuego: "alturas";
  decorado: Decorado;
  fase: Exclude<Fase, "configuracion">;
  equipos: { nombre: string; cara: Cara; puntos: number }[];
  turno: number;
  turnos: number;
  enJuego: number;
  paso: PasoAlturas;
  categorias: string[];
  /** Las 25 cartas, por categoría y de menor a mayor altura: null libre, -1 perdida o el sitio de quien la ganó. */
  cartas: (number | null)[];
  carta: number | null;
  pregunta: string | null;
  respuesta: string | null;
  /** Lo que vale ahora la carta en juego. */
  valor: number;
  segundos: number;
  duracion: number;
  ultima: { equipo: number; puntos: number } | null;
  ganadores: number[] | null;
}

export function crearVistaAlturas(
  estado: EstadoAlturas,
  equipos: readonly { nombre: string; cara: Cara }[],
  tablero: readonly { categoria: string; cartas: readonly { pregunta: string; respuesta: string }[] }[],
  decorado: Decorado
): VistaAlturas | null {
  const { fase, paso, carta, ultima, ganadores } = estado;
  if (fase === "configuracion" || tablero.length === 0) return null;
  const ids = estado.equipos.map((e) => e.id);
  const sitio = (id: string) => ids.indexOf(id);
  const enJuego = carta === null ? null : tablero[Math.floor(carta / 5)]?.cartas[carta % 5];
  return {
    minijuego: "alturas",
    decorado,
    fase,
    equipos: estado.equipos.map(({ puntos }, i) => ({
      nombre: equipos[i]?.nombre ?? "",
      cara: equipos[i]?.cara ?? { color: "gris", avatar: "robot" },
      puntos
    })),
    turno: estado.turno,
    turnos: turnosDeAlturas(estado),
    enJuego: sitio(equipoDeAlturas(estado)),
    paso,
    categorias: tablero.map((c) => c.categoria),
    cartas: estado.cartas.map((c) => (c === null ? null : c === "perdida" ? -1 : sitio(c.equipo))),
    carta,
    pregunta: enJuego?.pregunta ?? null,
    respuesta: paso === "resultado" ? (enJuego?.respuesta ?? null) : null,
    valor: carta === null ? 0 : paso === "robo" ? valorRobo(carta) : valorCarta(carta),
    segundos: Math.ceil(estado.restanteMs / 1000),
    duracion: Math.ceil((paso === "robo" ? 10_000 : estado.duracionMs) / 1000),
    ultima: paso === "resultado" && ultima ? { equipo: sitio(ultima.equipo), puntos: ultima.puntos } : null,
    ganadores: fase === "fin" && ganadores ? ganadores.map(sitio) : null
  };
}
