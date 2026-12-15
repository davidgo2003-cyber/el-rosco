import { get, readonly, writable, type Readable } from "svelte/store";
import { filtrarPreguntas, listarTematicas, sortearRosco, type Filtro } from "../datos/banco";
import type { Pregunta } from "../datos/pregunta";
import type { Motor } from "../motor/motor";

/** Lo que se elige en la pantalla de inicio. */
export interface Ajustes extends Filtro {
  nombre: string;
  segundos: number;
}

export interface Sesion {
  motor: Motor;
  tematicas: readonly string[];
  /** Últimos ajustes usados. Se conservan al volver al inicio. */
  ajustes: Readable<Ajustes>;
  /** Preguntas de la partida, en el orden del rosco. Incluyen la respuesta: solo para el presentador. */
  preguntas: Readable<readonly Pregunta[]>;
  /**
   * Sortea un rosco y lo deja listo. Sin ajustes, repite los de la última partida.
   * No hace nada si hay una partida en marcha.
   */
  prepararPartida(nuevos?: Ajustes): void;
}

/** Une el motor, que solo conoce letras, con las preguntas de la partida. */
export function crearSesion(motor: Motor, banco: readonly Pregunta[]): Sesion {
  const tematicas = listarTematicas(banco);
  const ajustes = writable<Ajustes>({
    nombre: "",
    segundos: 150,
    tematica: tematicas[0] ?? "general",
    nivel: "mezclado"
  });
  const preguntas = writable<readonly Pregunta[]>([]);
  let usadas: ReadonlySet<string> = new Set();

  return {
    motor,
    tematicas,
    ajustes: readonly(ajustes),
    preguntas: readonly(preguntas),

    prepararPartida(nuevos) {
      const { fase } = motor.obtenerEstado();
      if (fase === "jugando" || fase === "pausa") return;

      const elegidos = nuevos ?? get(ajustes);
      const rosco = sortearRosco(filtrarPreguntas(banco, elegidos), usadas);
      usadas = new Set(rosco.map((pregunta) => pregunta.id));
      ajustes.set({ ...elegidos, nombre: elegidos.nombre.trim() });
      preguntas.set(rosco);
      motor.enviar({
        tipo: "configurar",
        letras: rosco.map((pregunta) => pregunta.letra),
        configuracion: { duracionMs: elegidos.segundos * 1000 }
      });
    }
  };
}
