import type { JuegoPropio, JuegosPropios } from "../src/datos/propios";

export function limpiarJuegos(dato: unknown): JuegosPropios | null;
export function limpiarUno(juego: JuegoPropio): (dato: unknown) => Partial<JuegosPropios> | null;
