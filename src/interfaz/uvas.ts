/* Sonidos y frase final de las doce campanadas, a partir de lo que cambia en su vista. */
import type { VistaCampanadas } from "../compartido/minijuegos";
import type { Suceso } from "../compartido/sucesos";
import { CAMPANADAS, contarUvas } from "../motor/campanadas";
import type { Efecto } from "./sonidos";

/** Corregir, pausar y continuar no suenan. */
export function efectosDe(antes: VistaCampanadas | null, ahora: VistaCampanadas): (Efecto | Suceso)[] {
  if (!antes) return [];
  if (antes.fase === "listo" && ahora.fase === "jugando") return [{ tipo: "cuartos" }];
  if (antes.fase !== "jugando") return [];

  if (antes.actual !== null && ahora.actual !== antes.actual) {
    const efectos: (Efecto | Suceso)[] = [
      { tipo: ahora.uvas[antes.actual] === "comida" ? "acierto" : "fallo", indice: antes.actual },
      { tipo: "campanada" }
    ];
    if (ahora.fase === "fin") efectos.push({ tipo: "final", pleno: contarUvas(ahora.uvas) === CAMPANADAS });
    return efectos;
  }
  const corre = ahora.fase === "jugando" && !ahora.espera;
  if (corre && (antes.espera || ahora.segundos !== antes.segundos)) return [{ tipo: "tictac", segundos: ahora.segundos }];
  return [];
}

export function fraseFinal(uvas: number): string {
  if (uvas === CAMPANADAS) return "¡Las doce uvas! Suerte para todo el año.";
  if (uvas >= 8) return "¡Mucha suerte para el año nuevo!";
  if (uvas >= 4) return "Un buen puñado de suerte.";
  return "La próxima vez habrá más uvas.";
}
