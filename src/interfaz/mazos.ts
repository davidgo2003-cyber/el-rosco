/* Sonidos de La Subasta, a partir de lo que cambia en su vista. */
import type { Suceso } from "../compartido/sucesos";
import type { VistaSubasta } from "../compartido/subasta";
import type { Efecto } from "./sonidos";

type Momento = Pick<VistaSubasta, "fase" | "ronda" | "paso" | "pujas" | "dichas" | "segundos" | "ultima">;

/** Corregir, pausar y continuar no suenan. */
export function efectosDeSubasta(antes: Momento | null, ahora: Momento): (Efecto | Suceso)[] {
  if (!antes || (antes.fase === "fin" && ahora.fase === "jugando")) return ahora.fase === "jugando" ? [{ tipo: "empezar" }] : [];
  if (antes.fase === "listo" && ahora.fase === "jugando") return [{ tipo: "empezar" }];
  if (antes.fase !== "jugando" || ahora.fase === "pausa") return [];
  if (ahora.fase === "fin") return [{ tipo: "completado", pleno: false }];
  if (ahora.ronda !== antes.ronda) return [{ tipo: "entrar" }];

  const puja = ahora.pujas.at(-1);
  if (ahora.paso === "pujando" && puja && ahora.pujas.length > antes.pujas.length) return [{ tipo: "puja", cantidad: puja.cantidad }];
  if (antes.paso === "pujando" && ahora.paso === "prueba") return [{ tipo: "martillo" }];
  if (ahora.paso === "resultado" && antes.paso === "prueba") {
    const indice = ahora.ultima?.jugador ?? 0;
    return [ahora.ultima?.logrado ? { tipo: "completado", pleno: false } : { tipo: "fallo", indice }];
  }
  if (ahora.paso !== "prueba") return [];
  if (ahora.dichas.length > antes.dichas.length) return [{ tipo: "acierto", indice: ahora.dichas.length - 1 }];
  const corre = ahora.segundos > 0 && ahora.segundos !== antes.segundos;
  return corre && ahora.segundos <= 5 ? [{ tipo: "tictac", segundos: ahora.segundos }] : [];
}
