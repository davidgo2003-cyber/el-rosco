import { estadoInicial, reducir } from "./partida";
import type { Accion, EstadoPartida } from "./tipos";

export type Oyente = (estado: EstadoPartida) => void;

export interface Motor {
  obtenerEstado(): EstadoPartida;
  enviar(accion: Accion): void;
  /** Llama al oyente con el estado actual y en cada cambio. Devuelve cómo darse de baja. */
  suscribir(oyente: Oyente): () => void;
}

/**
 * Guarda el estado de una partida y avisa de los cambios.
 * @param ahora Reloj en milisegundos que nunca retrocede (performance.now en la app).
 */
export function crearMotor(ahora: () => number): Motor {
  let estado = estadoInicial();
  const oyentes = new Set<Oyente>();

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
