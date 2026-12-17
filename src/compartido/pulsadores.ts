/* Lo que enseña una partida de Pulsadores en las pantallas y en los móviles. */
import type { Cara } from "../datos/grupo";
import type { Pregunta } from "../datos/pregunta";
import { participa, PULSAR_MS, RESPONDER_MS, type EstadoPulsadores, type PasoPulsadores } from "../motor/pulsadores";
import type { Fase } from "../motor/tipos";
import type { Decorado } from "./vista";

export type FasePulsadores = Exclude<Fase, "configuracion">;

/** "castigado": se ha adelantado. "fuera": ya ha fallado, o no está en el desempate. */
export type EstadoPulsador = "libre" | "castigado" | "fuera" | "ido";

/**
 * Lo que puede ver todo el mundo. La pregunta la lee el presentador: aquí no está hasta que se resuelve.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface PartidaPulsadores {
  jugadores: { nombre: string; cara: Cara; puntos: number; conectado: boolean; estado: EstadoPulsador }[];
  total: number;
  numero: number;
  valor: number;
  desempate: boolean;
  paso: PasoPulsadores;
  quien: number | null;
  /** Alguien ha fallado ya esta pregunta. */
  rebote: boolean;
  segundos: number;
  duracion: number;
  /** Cómo ha acabado la pregunta. */
  ultima: { jugador: number | null; puntos: number; respuesta: string; definicion: string } | null;
  ganadores: number[] | null;
}

/** Lo que se manda a los móviles. */
export interface EnvioPulsadores {
  juego: "pulsadores";
  decorado: Decorado;
  fase: FasePulsadores;
  /** Identificador de cada jugador, en el mismo orden que en la partida. */
  ids: string[];
  partida: PartidaPulsadores;
}

/** Alguien ha pulsado desde su móvil. */
export interface PulsacionMovil {
  id: string;
  numero: number;
}

export function crearPartidaPulsadores(
  estado: EstadoPulsadores,
  pregunta: Pick<Pregunta, "respuesta" | "definicion"> | undefined,
  quienEs: (id: string) => { nombre: string; cara: Cara; conectado: boolean }
): PartidaPulsadores {
  const { jugadores, total, numero, valor, paso, quien, ultima, ganadores } = estado;
  const sitio = (id: string) => jugadores.findIndex((j) => j.id === id);
  const estadoDe = (id: string): EstadoPulsador => {
    if (estado.idos.includes(id)) return "ido";
    if (!participa(estado, id)) return "fuera";
    const espera = paso === "leyendo" || (paso === "abierto" && estado.castigoMs > 0);
    return espera && estado.adelantados.includes(id) ? "castigado" : "libre";
  };
  return {
    jugadores: jugadores.map(({ id, puntos }) => ({ ...quienEs(id), puntos, estado: estadoDe(id) })),
    total,
    numero,
    valor,
    desempate: estado.empatados !== null,
    paso,
    quien: quien === null ? null : sitio(quien),
    rebote: estado.fallos.length > 0,
    segundos: paso === "abierto" || paso === "responde" ? Math.ceil(estado.restanteMs / 1000) : 0,
    duracion: (paso === "responde" ? RESPONDER_MS : PULSAR_MS) / 1000,
    ultima:
      paso === "resultado" && ultima && pregunta
        ? {
            jugador: ultima.jugador === null ? null : sitio(ultima.jugador),
            puntos: ultima.puntos,
            respuesta: pregunta.respuesta,
            definicion: pregunta.definicion
          }
        : null,
    ganadores: ganadores && ganadores.map(sitio)
  };
}
