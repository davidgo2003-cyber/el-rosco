/* Lo que enseña una partida de La Subasta en la pantalla grande. */
import type { Cara } from "../datos/grupo";
import type { EstadoSubasta, PasoSubasta } from "../motor/subasta";
import type { Fase } from "../motor/tipos";
import type { Decorado } from "./vista";

/** Pujas que se enseñan como mucho: las últimas. */
export const MAX_PUJAS_VISTA = 12;

/**
 * El tema y lo que se puja lo ve todo el mundo. La lista de respuestas válidas no sale
 * hasta que se acaba la prueba, y entonces solo las que faltaron.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface VistaSubasta {
  minijuego: "subasta";
  decorado: Decorado;
  fase: Exclude<Fase, "configuracion">;
  jugadores: { nombre: string; cara: Cara; puntos: number }[];
  ronda: number;
  rondas: number;
  desempate: boolean;
  tema: string;
  /** Lo más que se puede pujar. */
  maximo: number;
  /** Quien abre la puja, por su sitio. */
  abre: number;
  paso: PasoSubasta;
  /** Las últimas pujas de la ronda. La última es la que manda. */
  pujas: { jugador: number; cantidad: number }[];
  /** Las que se han dado por buenas en la prueba. */
  dichas: string[];
  segundos: number;
  duracion: number;
  ultima: { jugador: number; puntos: number; logrado: boolean } | null;
  /** Las que nadie dijo. Solo con la prueba acabada. */
  faltan: string[] | null;
  /** Quienes pueden pujar en el desempate, por su sitio. null fuera de él. */
  empatados: number[] | null;
  ganadores: number[] | null;
}

export function crearVistaSubasta(
  estado: EstadoSubasta,
  jugadores: readonly { nombre: string; cara: Cara }[],
  tema: { tema: string; respuestas: readonly { respuesta: string }[] } | null,
  decorado: Decorado
): VistaSubasta | null {
  const { fase, paso, ultima, ganadores, empatados } = estado;
  if (fase === "configuracion") return null;
  const ids = estado.jugadores.map((j) => j.id);
  const sitio = (id: string) => ids.indexOf(id);
  const corre = paso === "prueba";
  return {
    minijuego: "subasta",
    decorado,
    fase,
    jugadores: estado.jugadores.map(({ puntos }, i) => ({
      nombre: jugadores[i]?.nombre ?? "",
      cara: jugadores[i]?.cara ?? { color: "gris", avatar: "robot" },
      puntos
    })),
    ronda: estado.ronda,
    rondas: estado.rondas,
    desempate: empatados !== null,
    tema: tema?.tema ?? "",
    maximo: estado.maximo,
    abre: sitio(estado.abre),
    paso,
    pujas: estado.pujas.slice(-MAX_PUJAS_VISTA).map((p) => ({ jugador: sitio(p.jugador), cantidad: p.cantidad })),
    dichas: [...estado.dichas],
    segundos: corre ? Math.ceil(estado.restanteMs / 1000) : 0,
    duracion: Math.ceil(estado.duracionMs / 1000),
    ultima: paso === "resultado" && ultima ? { ...ultima, jugador: sitio(ultima.jugador) } : null,
    faltan:
      paso === "resultado" && tema
        ? tema.respuestas.map((r) => r.respuesta).filter((r) => !estado.dichas.includes(r))
        : null,
    empatados: empatados && empatados.map(sitio),
    ganadores: fase === "fin" && ganadores ? ganadores.map(sitio) : null
  };
}

/** La puja que manda, por su sitio, o null. */
export const pujaVista = (vista: Pick<VistaSubasta, "pujas">) => vista.pujas.at(-1) ?? null;
