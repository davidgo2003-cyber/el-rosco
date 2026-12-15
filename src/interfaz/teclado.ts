import type { Accion, Fase } from "../motor/tipos";

type Tecla = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">;

/** Traduce una tecla a la acción que le toca en cada fase, o null si no hace nada. */
export function accionDeTecla(tecla: Tecla, fase: Fase): Accion | null {
  const nombre = tecla.key.toLowerCase();

  if (tecla.ctrlKey || tecla.metaKey || tecla.altKey) {
    const esDeshacer = nombre === "z" && tecla.ctrlKey && !tecla.metaKey && !tecla.altKey;
    return esDeshacer ? { tipo: "deshacer" } : null;
  }

  if (fase === "jugando") {
    switch (nombre) {
      case "a":
      case "arrowright":
        return { tipo: "acierto" };
      case "f":
      case "arrowleft":
        return { tipo: "fallo" };
      case " ":
        return { tipo: "pasar" };
      case "p":
        return { tipo: "pausar" };
    }
  }

  if (fase === "pausa" && (nombre === "p" || nombre === "enter")) return { tipo: "reanudar" };
  if (fase === "listo" && nombre === "enter") return { tipo: "empezar" };
  return null;
}

/** La respuesta se ve mientras se mantiene pulsada la R. */
export function esTeclaRespuesta(tecla: Tecla): boolean {
  return tecla.key.toLowerCase() === "r" && !tecla.ctrlKey && !tecla.metaKey && !tecla.altKey;
}
