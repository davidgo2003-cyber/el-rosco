/* Lo que enseña una partida de Sin pasarse en la pantalla grande. No importa los objetos: los recibe. */
import type { Cara } from "../datos/grupo";
import { enRonda, type EstadoPrecio, type PasoPrecio } from "../motor/precio";
import type { Fase } from "../motor/tipos";
import type { Decorado } from "./vista";

/**
 * El objeto lo ve todo el mundo. Lo que dice cada equipo y el precio, solo al destaparlo: mientras se piensa,
 * la pantalla grande solo sabe quién ha contestado ya.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface VistaPrecio {
  minijuego: "precio";
  decorado: Decorado;
  fase: Exclude<Fase, "configuracion">;
  equipos: {
    nombre: string;
    cara: Cara;
    puntos: number;
    /** Si ya ha dicho su precio. */
    contesto: boolean;
    /** Lo que dijo, solo al destapar. null si no dijo nada o no se ha destapado. */
    apuesta: number | null;
    /** Puntos que gana en la ronda, solo al destapar. */
    ganados: number;
    /** Si juega esta ronda (en el desempate, solo los empatados). */
    juega: boolean;
  }[];
  ronda: number;
  rondas: number;
  desempate: boolean;
  paso: PasoPrecio;
  objeto: string;
  pista: string;
  categoria: string;
  /** La cifra de verdad (un precio u otra cantidad), solo al destapar. */
  precio: number | null;
  /** Lo que va detrás de cada cifra: «€», «huesos»... */
  unidad: string;
  segundos: number;
  duracion: number;
  ganadores: number[] | null;
}

export function crearVistaPrecio(
  estado: EstadoPrecio,
  equipos: readonly { nombre: string; cara: Cara }[],
  mazo: readonly { objeto: string; pista: string; categoria: string; unidad: string }[],
  decorado: Decorado
): VistaPrecio | null {
  const { fase, paso } = estado;
  if (fase === "configuracion") return null;
  const destapado = paso === "resultado";
  const juegan = enRonda(estado);
  const objeto = mazo[estado.objeto];
  return {
    minijuego: "precio",
    decorado,
    fase,
    equipos: estado.equipos.map(({ id, puntos }, i) => ({
      nombre: equipos[i]?.nombre ?? "",
      cara: equipos[i]?.cara ?? { color: "gris", avatar: "robot" },
      puntos,
      contesto: id in estado.apuestas,
      apuesta: destapado ? (estado.apuestas[id] ?? null) : null,
      ganados: destapado ? (estado.ganados[id] ?? 0) : 0,
      juega: juegan.includes(id)
    })),
    ronda: estado.ronda,
    rondas: estado.rondas,
    desempate: estado.empatados !== null,
    paso,
    objeto: objeto?.objeto ?? "",
    pista: objeto?.pista ?? "",
    categoria: objeto?.categoria ?? "",
    precio: destapado ? estado.precio : null,
    unidad: objeto?.unidad ?? "",
    segundos: Math.ceil(estado.restanteMs / 1000),
    duracion: Math.ceil(estado.duracionMs / 1000),
    ganadores:
      fase === "fin" && estado.ganadores ? estado.ganadores.map((g) => estado.equipos.findIndex((e) => e.id === g)) : null
  };
}

/** Una cifra como se lee en España, con su unidad: «1250 €», «384.400 km», «1492». */
export const conUnidad = (n: number, unidad = "") => `${n.toLocaleString("es-ES")}${unidad ? ` ${unidad}` : ""}`;
