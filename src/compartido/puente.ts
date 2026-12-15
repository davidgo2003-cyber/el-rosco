import type { VistaPublica } from "./vista";

export interface EstadoPantalla {
  abierta: boolean;
  /** Está en un monitor distinto al del presentador. */
  aparte: boolean;
  haySegundoMonitor: boolean;
}

/** API que ofrece electron/preload-presentador.js. */
export interface PuentePresentador {
  publicar(vista: VistaPublica): void;
  abrirPantalla(): void;
  cerrarPantalla(): void;
  alCambiarPantalla(avisar: (estado: EstadoPantalla) => void): void;
}

/** API que ofrece electron/preload-concursante.js: solo recibe. */
export interface PuenteConcursante {
  alRecibirVista(avisar: (vista: VistaPublica) => void): void;
}

declare global {
  interface Window {
    presentador?: PuentePresentador;
    concursante?: PuenteConcursante;
  }
}
