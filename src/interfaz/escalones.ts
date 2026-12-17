/* Sonidos de Cinco alturas, a partir de lo que cambia en su vista. */
import type { VistaAlturas } from "../compartido/alturas";
import type { Suceso } from "../compartido/sucesos";
import type { Efecto } from "./sonidos";

type Momento = Pick<VistaAlturas, "fase" | "turno" | "paso" | "segundos" | "enJuego" | "ultima" | "valor">;

/** Corregir, pausar y continuar no suenan. */
export function efectosDeAlturas(antes: Momento | null, ahora: Momento): (Efecto | Suceso)[] {
  if (!antes || (antes.fase === "fin" && ahora.fase === "jugando")) return ahora.fase === "jugando" ? [{ tipo: "empezar" }] : [];
  if (antes.fase === "listo" && ahora.fase === "jugando") return [{ tipo: "empezar" }];
  if (antes.fase !== "jugando" || ahora.fase === "pausa") return [];
  if (ahora.fase === "fin") return [{ tipo: "completado", pleno: false }];
  if (ahora.turno !== antes.turno) return [{ tipo: "entrar" }];
  if (ahora.paso !== antes.paso) {
    switch (ahora.paso) {
      case "respondiendo":
        return [{ tipo: "puja", cantidad: ahora.valor * 2 }];
      case "robo":
        return [{ tipo: "tiempo" }];
      case "resultado":
        return [ahora.ultima ? { tipo: "acierto", indice: ahora.ultima.equipo } : { tipo: "fallo", indice: ahora.enJuego }];
      default:
        return [];
    }
  }
  const corre = (ahora.paso === "respondiendo" || ahora.paso === "robo") && ahora.segundos !== antes.segundos;
  return corre && ahora.segundos > 0 && ahora.segundos <= 5 ? [{ tipo: "tictac", segundos: ahora.segundos }] : [];
}
