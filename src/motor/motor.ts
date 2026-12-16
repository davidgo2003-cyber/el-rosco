import { estadoInicial, reducir } from "./partida";
import type { Accion, EstadoPartida } from "./tipos";

/** Guarda el estado de un juego y avisa de los cambios. Sirve para el rosco y para los minijuegos. */
export interface MotorDe<Estado, Jugada> {
  obtenerEstado(): Estado;
  enviar(accion: Jugada): void;
  /** Llama al oyente con el estado actual y en cada cambio. Devuelve cómo darse de baja. */
  suscribir(oyente: (estado: Estado) => void): () => void;
}

export type Motor = MotorDe<EstadoPartida, Accion>;
export type Oyente = (estado: EstadoPartida) => void;

/**
 * @param reducir reglas del juego, como función pura
 * @param ahora Reloj en milisegundos que nunca retrocede (performance.now en la app).
 */
export function crearMotorDe<Estado, Jugada>(
  inicial: Estado,
  reducir: (estado: Estado, accion: Jugada, ahora: number) => Estado,
  ahora: () => number
): MotorDe<Estado, Jugada> {
  let estado = inicial;
  const oyentes = new Set<(estado: Estado) => void>();

  return {
    obtenerEstado: () => estado,

    enviar(accion) {
      const nuevo = reducir(estado, accion, ahora());
      if (nuevo === estado) return;
      estado = nuevo;
      for (const oyente of [...oyentes]) oyente(nuevo);
    },

    suscribir(oyente) {
      oyentes.add(oyente);
      oyente(estado);
      return () => oyentes.delete(oyente);
    }
  };
}

export const crearMotor = (ahora: () => number): Motor => crearMotorDe(estadoInicial(), reducir, ahora);
