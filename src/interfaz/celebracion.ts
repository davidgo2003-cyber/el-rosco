import { esMinijuego, type VistaPantalla } from "../compartido/minijuegos";
import { CAMPANADAS, contarUvas } from "../motor/campanadas";
import { contarLetras } from "../motor/partida";

const PIEZAS_PLENO = 420;
const PIEZAS_RECORD = 180;

/** Papeles de confeti al completar el rosco: más cuantos más aciertos, y muchos más con el pleno.
 * Un récord o ganar un duelo se celebran siempre, aunque se acabe el tiempo. */
export function confetiPara(vista: VistaPantalla): number {
  if (vista.fase !== "fin") return 0;
  if (esMinijuego(vista)) {
    if (vista.minijuego === "mecha" || vista.minijuego === "pulsadores" || vista.minijuego === "subasta" || vista.minijuego === "mimica" || vista.minijuego === "desactiva" || vista.minijuego === "enigma" || vista.minijuego === "alturas") return PIEZAS_RECORD;
    if (vista.minijuego === "noche") return PIEZAS_PLENO;
    if (vista.minijuego === "arbol") return vista.reto === "estrella" ? PIEZAS_PLENO : PIEZAS_RECORD;
    const uvas = contarUvas(vista.uvas);
    return uvas === CAMPANADAS ? PIEZAS_PLENO : uvas * 12;
  }
  if (vista.duelo) return vista.duelo.ganador === "empate" ? 0 : PIEZAS_RECORD;
  if (vista.motivoFin !== "completado") return vista.record ? PIEZAS_RECORD : 0;
  const { acierto } = contarLetras(vista.rosco);
  return acierto === vista.rosco.length ? PIEZAS_PLENO : Math.max(acierto * 6, vista.record ? PIEZAS_RECORD : 0);
}
