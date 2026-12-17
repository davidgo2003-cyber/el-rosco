/* Sonidos de Enigma, a partir de lo que cambia en su vista. */
import type { VistaEnigma } from "../compartido/enigma";
import type { Suceso } from "../compartido/sucesos";
import type { Efecto } from "./sonidos";

type Momento = Pick<VistaEnigma, "fase" | "turno" | "paso" | "pistas" | "segundos" | "enJuego">;

/** Corregir, pausar y continuar no suenan. */
export function efectosDeEnigma(antes: Momento | null, ahora: Momento): (Efecto | Suceso)[] {
  if (!antes || (antes.fase === "fin" && ahora.fase === "jugando")) return ahora.fase === "jugando" ? [{ tipo: "empezar" }] : [];
  if (antes.fase === "listo" && ahora.fase === "jugando") return [{ tipo: "empezar" }];
  if (antes.fase !== "jugando" || ahora.fase === "pausa") return [];
  if (ahora.fase === "fin") return [{ tipo: "completado", pleno: false }];
  if (ahora.turno !== antes.turno) return [{ tipo: "entrar" }];
  if (ahora.paso !== antes.paso) {
    switch (ahora.paso) {
      case "descifrando":
        return [{ tipo: "empezar" }];
      case "rebote":
        return [{ tipo: "tiempo" }];
      case "resuelto":
        return [{ tipo: "completado", pleno: false }];
      case "fallado":
        return [{ tipo: "fallo", indice: ahora.enJuego }];
      default:
        return [];
    }
  }
  if (ahora.pistas > antes.pistas) return [{ tipo: "mover" }];
  const corre = (ahora.paso === "descifrando" || ahora.paso === "rebote") && ahora.segundos !== antes.segundos;
  return corre && ahora.segundos > 0 && ahora.segundos <= 5 ? [{ tipo: "tictac", segundos: ahora.segundos }] : [];
}
