/* Lo que ve el concursante en los minijuegos. Cada uno tiene su vista, con su nombre en `minijuego`. */
import type { Letra } from "../datos/letras";
import type { Pregunta, TipoPregunta } from "../datos/pregunta";
import type { EstadoCampanadas, EstadoUva } from "../motor/campanadas";
import type { Fase } from "../motor/tipos";
import type { Cara } from "../datos/grupo";
import type { VistaArbol } from "./arbol";
import type { FaseMecha, PartidaMecha } from "./mecha";
import type { JugadorMovil } from "./moviles";
import type { Decorado, VistaPublica } from "./vista";

/**
 * Nunca lleva la pregunta ni la respuesta mientras se juega.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface VistaCampanadas {
  minijuego: "campanadas";
  decorado: Decorado;
  fase: Fase;
  uvas: EstadoUva[];
  actual: number | null;
  /** Está sonando la campanada, o los cuartos: el tiempo no corre. */
  espera: boolean;
  segundos: number;
  duracion: number;
  pista: { letra: Letra; tipo: TipoPregunta } | null;
  /** Las que se han perdido. Solo al final. */
  repaso: { campanada: number; respuesta: string; definicion: string }[] | null;
}

export interface VistaMecha {
  minijuego: "mecha";
  decorado: Decorado;
  fase: FaseMecha;
  /** Cómo entrar con el móvil y quién está ya. null durante la partida. */
  sala: { direccion: string; codigo: string; plazas: number; jugadores: (Omit<JugadorMovil, "id"> & { cara: Cara | null })[] } | null;
  partida: PartidaMecha | null;
}

/** Para añadir un minijuego, se suma aquí su vista. */
export type VistaMinijuego = VistaCampanadas | VistaMecha | VistaArbol;

/** Todo lo que puede llegar a la pantalla del concursante. */
export type VistaPantalla = VistaPublica | VistaMinijuego;

export const esMinijuego = (vista: VistaPantalla): vista is VistaMinijuego => "minijuego" in vista;

export function crearVistaCampanadas(
  { fase, uvas, actual, esperaMs, restanteMs, duracionMs }: EstadoCampanadas,
  preguntas: readonly Pregunta[],
  decorado: Decorado
): VistaCampanadas {
  const pregunta = actual === null ? undefined : preguntas[actual];
  const enJuego = fase === "jugando" || fase === "pausa";
  return {
    minijuego: "campanadas",
    decorado,
    fase,
    uvas: [...uvas],
    actual,
    espera: enJuego && esperaMs > 0,
    segundos: Math.ceil(restanteMs / 1000),
    duracion: Math.ceil(duracionMs / 1000),
    pista: enJuego && pregunta ? { letra: pregunta.letra, tipo: pregunta.tipo } : null,
    repaso:
      fase === "fin"
        ? uvas.flatMap((uva, i) => {
            const suya = preguntas[i];
            return uva === "comida" || !suya
              ? []
              : [{ campanada: i + 1, respuesta: suya.respuesta, definicion: suya.definicion }];
          })
        : null
  };
}
