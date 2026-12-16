/* Luz del plató: cambia con la temática y con el tiempo que queda. */
import type { VistaPublica } from "../compartido/vista";
import { TEMATICA_GENERAL } from "../datos/tematica";

const COLOR_GENERAL = "#0f3bb0";
export const COLOR_FUTBOL = "#08705c";
/** Sin rojos: ese color avisa de que se acaba el tiempo. */
const COLORES = ["#6a1fb8", "#08705c", "#a04a08", "#8f1a78", "#0b6590", "#4f6a0c"];

/** Cada temática tiene siempre el mismo color, también las que crea el usuario. */
export function colorDeTematica(tematica: string): string {
  if (tematica === TEMATICA_GENERAL) return COLOR_GENERAL;
  let suma = 0;
  for (const letra of tematica) suma = (suma * 31 + letra.codePointAt(0)!) % 9973;
  return COLORES[suma % COLORES.length]!;
}

/** Qué se está viendo: decide si hay suelo. Va en <html> como data-escena. */
export type Escena = "menu" | "rosco" | "futbol";

export function escenaDe(vista: Pick<VistaPublica, "fase" | "formacion"> | null): Escena {
  if (!vista || vista.fase === "configuracion") return "menu";
  return vista.formacion ? "futbol" : "rosco";
}

/** La luz empieza a cambiar aquí y llega al rojo con el aviso del final. */
const DESDE = 40;
const HASTA = 8;

/** De 0, tranquilo, a 1, los últimos segundos. */
export function tensionDe({ fase, segundos }: Pick<VistaPublica, "fase" | "segundos">): number {
  if (fase !== "jugando" && fase !== "pausa") return 0;
  return Math.min(1, Math.max(0, (DESDE - segundos) / (DESDE - HASTA)));
}
