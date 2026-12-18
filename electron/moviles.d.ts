import type { RespuestaMovil } from "../src/compartido/mecha";
import type { SalaMoviles } from "../src/compartido/moviles";
import type { PulsacionMovil } from "../src/compartido/pulsadores";

export interface Moviles {
  abrir(puertos?: readonly number[]): Promise<void>;
  cerrar(): void;
  quitar(id: unknown): void;
  cambiarPlazas(plazas: unknown): void;
  fijarEquipos(lista: unknown): void;
  /** La partida en juego, sin revisar, o null para volver a la sala. */
  publicar(envio: unknown): void;
  estado(): SalaMoviles;
  /** Mira quién se ha desconectado. Se llama solo cada 2 s. */
  revisar(): void;
}

export function crearMoviles(opciones: {
  raiz: string;
  avisar: (sala: SalaMoviles) => void;
  alResponder?: (respuesta: RespuestaMovil) => void;
  alPulsar?: (pulsacion: PulsacionMovil) => void;
  anfitrion?: string;
  direcciones?: () => string[];
  ahora?: () => number;
}): Moviles;

interface Red {
  family: string;
  internal: boolean;
  address: string;
}
export function buscarDirecciones(redes?: Record<string, Red[]>): string[];
