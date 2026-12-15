import { CAMARAS, type Camara } from "../compartido/vista";

const CLAVE_CAMARA = "rosco.camara";
const CLAVE_SILENCIO = "rosco.silencio";
const CLAVE_ENTRADA = "rosco.entrada";
const CLAVE_VISTAS = "rosco.vistas";
const MAX_VISTAS = 5000;

function leerSiNo(clave: string, porDefecto: boolean): boolean {
  try {
    const valor = localStorage.getItem(clave);
    return valor === null ? porDefecto : valor === "si";
  } catch {
    return porDefecto;
  }
}

function guardarSiNo(clave: string, valor: boolean): void {
  try {
    localStorage.setItem(clave, valor ? "si" : "no");
  } catch {
    // Solo se pierde el recuerdo para la próxima vez
  }
}

export const leerSilencio = () => leerSiNo(CLAVE_SILENCIO, false);
export const guardarSilencio = (silencio: boolean) => guardarSiNo(CLAVE_SILENCIO, silencio);

/** Si se ve la animación al abrir el juego. */
export const leerEntrada = () => leerSiNo(CLAVE_ENTRADA, true);
export const guardarEntrada = (entrada: boolean) => guardarSiNo(CLAVE_ENTRADA, entrada);

export function leerCamara(): Camara {
  try {
    const valor = localStorage.getItem(CLAVE_CAMARA);
    return CAMARAS.find((camara) => camara === valor) ?? "cerca";
  } catch {
    return "cerca";
  }
}

export function guardarCamara(camara: Camara): void {
  try {
    localStorage.setItem(CLAVE_CAMARA, camara);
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
