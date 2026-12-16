import type { VistaPublica } from "../compartido/vista";
import { contarLetras } from "../motor/partida";

const PIEZAS_PLENO = 420;
const PIEZAS_RECORD = 180;

/** Papeles de confeti al completar el rosco: más cuantos más aciertos, y muchos más con el pleno.
 * Un récord o ganar un duelo se celebran siempre, aunque se acabe el tiempo. */
export function confetiPara(vista: VistaPublica): number {
  if (vista.fase !== "fin") return 0;
  if (vista.duelo) return vista.duelo.ganador === "empate" ? 0 : PIEZAS_RECORD;
  if (vista.motivoFin !== "completado") return vista.record ? PIEZAS_RECORD : 0;
  const { acierto } = contarLetras(vista.rosco);
  return acierto === vista.rosco.length ? PIEZAS_PLENO : Math.max(acierto * 6, vista.record ? PIEZAS_RECORD : 0);
}
