/* Lo que se ve en la pantalla grande durante una partida del árbol. */
import type { Cara } from "../datos/grupo";
import type { Letra } from "../datos/letras";
import type { Pregunta, TipoPregunta } from "../datos/pregunta";
import { RONDAS, valorDe, type EstadoArbol, type Jugada, type Paso, type Reto } from "../motor/arbol";
import type { Fase } from "../motor/tipos";
import type { Decorado } from "./vista";

/** Una pregunta sorteada, con sus tres opciones si el reto las lleva. Solo para el presentador. */
export interface Tarjeta {
  pregunta: Pregunta;
  opciones: string[] | null;
}

/**
 * La definición y la respuesta no salen hasta que se resuelve la pregunta.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface VistaArbol {
  minijuego: "arbol";
  decorado: Decorado;
  fase: Fase;
  equipos: { nombre: string; cara: Cara; adornos: number }[];
  meta: number;
  turno: number;
  ronda: number;
  rondas: number;
  paso: Paso;
  numero: number;
  reto: Reto | null;
  /** Adornos que da acertar ahora. */
  valor: number;
  quien: number;
  espera: boolean;
  segundos: number;
  duracion: number;
  pistas: number;
  pista: { letra: Letra; tipo: TipoPregunta } | null;
  opciones: string[] | null;
  descartada: number | null;
  /** La respuesta con letras tapadas. Solo letra a letra. */
  tapada: string | null;
  /** Cómo ha acabado la pregunta. Solo mientras se enseña el resultado, y al final. */
  ultima: (Jugada & { respuesta: string; definicion: string }) | null;
  ganadores: number[] | null;
}

export function crearVistaArbol(
  estado: EstadoArbol,
  equipos: readonly { nombre: string; cara: Cara }[],
  tarjeta: Tarjeta | null,
  decorado: Decorado
): VistaArbol {
  const { fase, adornos, meta, turno, ronda, paso, numero, reto, quien, pistas, descartada, ultima, ganadores } = estado;
  const enJuego = (paso === "responde" || paso === "robo") && (fase === "jugando" || fase === "pausa");
  const visible = paso === "eligiendo" ? null : tarjeta;
  return {
    minijuego: "arbol",
    decorado,
    fase,
    equipos: adornos.map((suyos, i) => ({
      nombre: equipos[i]?.nombre ?? "",
      cara: equipos[i]?.cara ?? { color: "gris", avatar: "robot" },
      adornos: suyos
    })),
    meta,
    turno,
    ronda,
    rondas: RONDAS,
    paso,
    numero,
    reto,
    valor: valorDe(estado),
    quien,
    espera: enJuego && estado.esperaMs > 0,
    segundos: enJuego ? Math.ceil(estado.restanteMs / 1000) : 0,
    duracion: Math.ceil(estado.duracionMs / 1000),
    pistas,
    // Con opciones sobra, y letra a letra se gana con la primera pista
    pista:
      enJuego && visible && reto !== "opciones" && (reto !== "letras" || pistas > 0)
        ? { letra: visible.pregunta.letra, tipo: visible.pregunta.tipo }
        : null,
    opciones: visible?.opciones ? [...visible.opciones] : null,
    descartada,
    tapada: enJuego && visible && reto === "letras" ? taparLetras(visible.pregunta.respuesta, pistas) : null,
    ultima:
      ultima && visible
        ? { ...ultima, respuesta: visible.pregunta.respuesta, definicion: visible.pregunta.definicion }
        : null,
    ganadores: ganadores && [...ganadores]
  };
}

/**
 * La respuesta con las letras tapadas con "_". Sin pistas no se ve ninguna; con la primera,
 * un tercio, y con la segunda, dos tercios.
 */
export function taparLetras(respuesta: string, pistas: number): string {
  let n = -1;
  return respuesta.toUpperCase().replace(/[\p{L}\p{N}]/gu, (letra) => {
    n += 1;
    const seVe = n % 3 === 0 ? pistas >= 1 : n % 3 === 2 && pistas >= 2;
    return seVe ? letra : "_";
  });
}
