import { tick } from "svelte";
import { movimientoReducido } from "./movimiento";

/**
 * Cambia de pantalla con un fundido del panel (ver estilos/grupo.css).
 * El fondo y el menú no entran en él: tienen su propio movimiento y deben seguir vivos.
 */
export function conTransicion(cambio: () => void): void {
  if (movimientoReducido() || !document.startViewTransition) return cambio();
  const { ready, finished } = document.startViewTransition(async () => {
    cambio();
    await tick();
  });
  // Si llega otro cambio antes de acabar, esta se corta: no es un error
  ready.catch(() => undefined);
  finished.catch(() => undefined);
}
