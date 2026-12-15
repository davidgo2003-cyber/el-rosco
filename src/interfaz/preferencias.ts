const CLAVE_SILENCIO = "rosco.silencio";
const CLAVE_VISTAS = "rosco.vistas";
const MAX_VISTAS = 5000;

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

/** Ids de las preguntas que ya han salido, de la más antigua a la más reciente. */
export function leerVistas(): string[] {
  try {
    const dato: unknown = JSON.parse(localStorage.getItem(CLAVE_VISTAS) ?? "[]");
    return Array.isArray(dato) ? dato.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function guardarVistas(vistas: readonly string[]): void {
  try {
    localStorage.setItem(CLAVE_VISTAS, JSON.stringify(vistas.slice(-MAX_VISTAS)));
  } catch {
    // Solo se pierde el recuerdo para la próxima vez
  }
}
