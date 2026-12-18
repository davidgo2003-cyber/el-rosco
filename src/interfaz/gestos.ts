/* Sonidos de Mímica Contrarreloj y Palabras vetadas, a partir de lo que cambia en su vista. */
import type { VistaMimica } from "../compartido/mimica";
import type { Suceso } from "../compartido/sucesos";
import type { Efecto } from "./sonidos";

type Momento = Pick<VistaMimica, "fase" | "turno" | "paso" | "aciertos" | "castigos" | "segundos" | "desempate" | "enJuego">;

/** Corregir, pausar y continuar no suenan. */
export function efectosDeMimica(antes: Momento | null, ahora: Momento): (Efecto | Suceso)[] {
  if (!antes || (antes.fase === "fin" && ahora.fase === "jugando")) return ahora.fase === "jugando" ? [{ tipo: "empezar" }] : [];
  if (antes.fase === "listo" && ahora.fase === "jugando") return [{ tipo: "empezar" }];
  if (antes.fase !== "jugando" || ahora.fase === "pausa") return [];
  if (ahora.fase === "fin") return [{ tipo: "completado", pleno: false }];
  if (ahora.turno !== antes.turno || ahora.desempate !== antes.desempate) return [{ tipo: "entrar" }];
  if (antes.paso === "preparado" && ahora.paso === "actuando") return [{ tipo: "empezar" }];
  if (antes.paso === "actuando" && ahora.paso === "resultado") return [{ tipo: "tiempo" }];
  if (ahora.paso !== "actuando") return [];
  if (ahora.aciertos.length > antes.aciertos.length) return [{ tipo: "acierto", indice: ahora.aciertos.length - 1 }];
  if (ahora.castigos > antes.castigos) return [{ tipo: "fallo", indice: 0 }];
  const corre = ahora.segundos !== antes.segundos;
  return corre && ahora.segundos <= 5 && ahora.segundos > 0 ? [{ tipo: "tictac", segundos: ahora.segundos }] : [];
}
