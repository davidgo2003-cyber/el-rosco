import { CAMARAS, DECORADOS, type Camara, type Decorado } from "../compartido/vista";

const CLAVE_CAMARA = "rosco.camara";
const CLAVE_DECORADO = "rosco.decorado";
const CLAVE_SILENCIO = "rosco.silencio";
const CLAVE_ENTRADA = "rosco.entrada";
const CLAVE_AVISO_NAVIDAD = "rosco.avisoNavidad";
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

function leerOpcion<T extends string>(clave: string, opciones: readonly T[], porDefecto: T): T {
  try {
    const valor = localStorage.getItem(clave);
    return opciones.find((opcion) => opcion === valor) ?? porDefecto;
  } catch {
    return porDefecto;
  }
}

function guardarOpcion(clave: string, valor: string): void {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    // Solo se pierde el recuerdo para la próxima vez
  }
}

export const leerCamara = () => leerOpcion(CLAVE_CAMARA, CAMARAS, "cerca");
export const guardarCamara = (camara: Camara) => guardarOpcion(CLAVE_CAMARA, camara);

export const leerDecorado = () => leerOpcion(CLAVE_DECORADO, DECORADOS, "plato");
export const guardarDecorado = (decorado: Decorado) => guardarOpcion(CLAVE_DECORADO, decorado);

/** Última temporada en la que ya se ofreció el decorado de Navidad, o "" si nunca. */
export function leerAvisoNavidad(): string {
  try {
    return localStorage.getItem(CLAVE_AVISO_NAVIDAD) ?? "";
  } catch {
    return "";
  }
}
export const guardarAvisoNavidad = (temporada: number) => guardarOpcion(CLAVE_AVISO_NAVIDAD, String(temporada));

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
