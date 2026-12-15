import type { VistaPublica } from "../compartido/vista";
import { contarLetras } from "../motor/partida";

const PIEZAS_PLENO = 420;

/** Papeles de confeti al completar el rosco: más cuantos más aciertos, y muchos más con el pleno. */
export function confetiPara(vista: VistaPublica): number {
  if (vista.fase !== "fin" || vista.motivoFin !== "completado") return 0;
  const { acierto } = contarLetras(vista.rosco);
  return acierto === vista.rosco.length ? PIEZAS_PLENO : acierto * 6;
}
