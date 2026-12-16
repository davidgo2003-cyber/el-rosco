import { derived, get, readable, readonly, writable, type Readable } from "svelte/store";
import { gruposPara, listarTematicas, sortearRosco, TEMATICA_GENERAL, type Filtro } from "../datos/banco";
import { esCorrecta } from "../datos/correccion";
import type { Pregunta } from "../datos/pregunta";
import type { Modo } from "../datos/puntuaciones";
import type { Motor } from "../motor/motor";
import { turnoDe } from "../motor/partida";
import type { TipoJugada, Turno } from "../motor/tipos";

export type { Modo };

/** Lo que se elige en la pantalla de inicio. */
export interface Ajustes extends Filtro {
  modo: Modo;
  nombre: string;
  /** Nombre del segundo jugador. Solo cuenta en el 1 contra 1. */
  rival: string;
  segundos: number;
}

/** Cómo se llama a cada jugador de un duelo, aunque no haya escrito su nombre. */
export const nombresDe = ({ nombre, rival }: Pick<Ajustes, "nombre" | "rival">): [string, string] => [
  nombre || "Jugador 1",
  rival || "Jugador 2"
];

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
  /**
   * Preguntas de quien tiene el turno, en el orden del rosco.
   * Incluyen la respuesta: solo para el presentador.
   */
  preguntas: Readable<readonly Pregunta[]>;
  /** Las del otro jugador de un duelo. Vacía con un solo concursante. */
  preguntasRival: Readable<readonly Pregunta[]>;
  /**
   * Sortea un rosco, o dos en un duelo, y lo deja listo.
   * Sin ajustes, repite los de la última partida. En un duelo, empieza entonces el otro jugador.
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

/** Las mismas listas sin las preguntas que ya tiene el otro jugador. */
function sinRepetir(grupos: readonly (readonly Pregunta[])[], rosco: readonly Pregunta[]) {
  const usadas = new Set(rosco.map((p) => p.id));
  return grupos.map((grupo) => grupo.filter((p) => !usadas.has(p.id)));
}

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
    rival: "",
    segundos: 150,
    tematica: TEMATICA_GENERAL,
    nivel: "mezclado"
  });
  /** Un rosco de preguntas por jugador. */
  const roscos = writable<readonly (readonly Pregunta[])[]>([]);
  const turno = readable<Turno>(0, (avisar) => motor.suscribir((estado) => avisar(turnoDe(estado))));
  const preguntas = derived([roscos, turno], ([r, t]) => r[t] ?? []);
  const preguntasRival = derived([roscos, turno], ([r, t]) => (r.length > 1 ? r[1 - t]! : []));
  let empieza: Turno = 0;
  let vistas = memoria.leer();

  // Cuentan como vistas al empezar, no al prepararlas: si se vuelve atrás no se gastan
  let sinApuntar = false;
  motor.suscribir(({ fase }) => {
    if (fase !== "jugando" || !sinApuntar) return;
    sinApuntar = false;
    const ids = get(roscos).flat().map((pregunta) => pregunta.id);
    const nuevas = new Set(ids);
    vistas = [...vistas.filter((id) => !nuevas.has(id)), ...ids];
    memoria.guardar(vistas);
  });

  return {
    motor,
    tematicas,
    ajustes: readonly(ajustes),
    preguntas,
    preguntasRival,

    prepararPartida(nuevos) {
      const { fase } = motor.obtenerEstado();
      if (fase === "jugando" || fase === "pausa") return;

      const elegidos = nuevos ?? get(ajustes);
      const grupos = [...gruposPara(get(banco), elegidos), reserva];
      const rosco = sortearRosco(grupos, vistas);
      const duelo = elegidos.modo === "duelo";
      empieza = nuevos || empieza === 1 ? 0 : 1;
      sinApuntar = true;
      ajustes.set({ ...elegidos, nombre: elegidos.nombre.trim(), rival: elegidos.rival.trim() });
      roscos.set(duelo ? [rosco, sortearRosco(sinRepetir(grupos, rosco), vistas)] : [rosco]);
      motor.enviar({
        tipo: "configurar",
        letras: rosco.map((pregunta) => pregunta.letra),
        configuracion: { duracionMs: elegidos.segundos * 1000 },
        ...(duelo && { duelo: { empieza } })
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
