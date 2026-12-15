import { derived, get, readonly, writable, type Readable } from "svelte/store";
import { gruposPara, listarTematicas, sortearRosco, TEMATICA_GENERAL, type Filtro } from "../datos/banco";
import { esCorrecta } from "../datos/correccion";
import type { Pregunta } from "../datos/pregunta";
import type { Motor } from "../motor/motor";
import type { TipoJugada } from "../motor/tipos";

/** Familiar: alguien presenta. Individual: se lee y se escribe en la misma pantalla. */
export type Modo = "familiar" | "individual";

/** Lo que se elige en la pantalla de inicio. */
export interface Ajustes extends Filtro {
  modo: Modo;
  nombre: string;
  segundos: number;
}

/** Qué ha pasado con una respuesta escrita. */
export interface Resultado {
  tipo: TipoJugada;
  letra: string;
  respuesta: string;
}

export interface Sesion {
  motor: Motor;
  tematicas: Readable<readonly string[]>;
  /** Últimos ajustes usados. Se conservan al volver al inicio. */
  ajustes: Readable<Ajustes>;
  /** Preguntas de la partida, en el orden del rosco. Incluyen la respuesta: solo para el presentador. */
  preguntas: Readable<readonly Pregunta[]>;
  /**
   * Sortea un rosco y lo deja listo. Sin ajustes, repite los de la última partida.
   * No hace nada si hay una partida en marcha.
   */
  prepararPartida(nuevos?: Ajustes): void;
  /**
   * Corrige una respuesta escrita y hace la jugada. Sin texto, pasa palabra.
   * Devuelve null si no se estaba jugando o si el tiempo ya se había acabado.
   */
  responder(texto: string): Resultado | null;
}

/** Recuerdo de las preguntas que ya han salido, aunque se cierre la app. */
export interface Memoria {
  leer(): readonly string[];
  guardar(vistas: readonly string[]): void;
}

const SIN_MEMORIA: Memoria = { leer: () => [], guardar: () => undefined };

/** Une el motor, que solo conoce letras, con las preguntas de la partida. */
export function crearSesion(
  motor: Motor,
  banco: Readable<readonly Pregunta[]>,
  /** Preguntas del juego, por si el usuario ha ocultado todas las de una letra. */
  reserva: readonly Pregunta[],
  memoria: Memoria = SIN_MEMORIA
): Sesion {
  const tematicas = derived(banco, listarTematicas);
  const ajustes = writable<Ajustes>({
    modo: "familiar",
    nombre: "",
    segundos: 150,
    tematica: TEMATICA_GENERAL,
    nivel: "mezclado"
  });
  const preguntas = writable<readonly Pregunta[]>([]);
  let vistas = memoria.leer();

  // Cuentan como vistas al empezar, no al prepararlas: si se vuelve atrás no se gastan
  let sinApuntar = false;
  motor.suscribir(({ fase }) => {
    if (fase !== "jugando" || !sinApuntar) return;
    sinApuntar = false;
    const ids = get(preguntas).map((pregunta) => pregunta.id);
    const nuevas = new Set(ids);
    vistas = [...vistas.filter((id) => !nuevas.has(id)), ...ids];
    memoria.guardar(vistas);
  });

  return {
    motor,
    tematicas,
    ajustes: readonly(ajustes),
    preguntas: readonly(preguntas),

    prepararPartida(nuevos) {
      const { fase } = motor.obtenerEstado();
      if (fase === "jugando" || fase === "pausa") return;

      const elegidos = nuevos ?? get(ajustes);
      const rosco = sortearRosco([...gruposPara(get(banco), elegidos), reserva], vistas);
      sinApuntar = true;
      ajustes.set({ ...elegidos, nombre: elegidos.nombre.trim() });
      preguntas.set(rosco);
      motor.enviar({
        tipo: "configurar",
        letras: rosco.map((pregunta) => pregunta.letra),
        configuracion: { duracionMs: elegidos.segundos * 1000 }
      });
    },

    responder(texto) {
      const antes = motor.obtenerEstado();
      const pregunta = antes.actual === null ? undefined : get(preguntas)[antes.actual];
      if (antes.fase !== "jugando" || !pregunta) return null;

      const tipo = texto.trim() === "" ? "pasar" : esCorrecta(texto, pregunta) ? "acierto" : "fallo";
      motor.enviar({ tipo });
      const aceptada = motor.obtenerEstado().historial.length > antes.historial.length;
      return aceptada ? { tipo, letra: pregunta.letra, respuesta: pregunta.respuesta } : null;
    }
  };
}
