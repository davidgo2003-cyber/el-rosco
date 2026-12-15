const CLAVE_SILENCIO = "rosco.silencio";

/** Si no se puede leer o guardar, el juego sigue con sonido. */
export function leerSilencio(): boolean {
  try {
    return localStorage.getItem(CLAVE_SILENCIO) === "si";
  } catch {
    return false;
  }
}

export function guardarSilencio(silencio: boolean): void {
  try {
    localStorage.setItem(CLAVE_SILENCIO, silencio ? "si" : "no");
  } catch {
    // Solo se pierde el recuerdo para la próxima vez
  }
}
