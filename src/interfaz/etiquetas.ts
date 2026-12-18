/* Sonidos de Sin pasarse, a partir de lo que cambia en su vista. */
import type { VistaPrecio } from "../compartido/precio";
import type { Suceso } from "../compartido/sucesos";
import type { Efecto } from "./sonidos";

type Momento = Pick<VistaPrecio, "fase" | "ronda" | "paso" | "segundos" | "equipos">;

/** Corregir, pausar y continuar no suenan. */
export function efectosDePrecio(antes: Momento | null, ahora: Momento): (Efecto | Suceso)[] {
  if (!antes || (antes.fase === "fin" && ahora.fase === "jugando")) return ahora.fase === "jugando" ? [{ tipo: "empezar" }] : [];
  if (antes.fase === "listo" && ahora.fase === "jugando") return [{ tipo: "empezar" }];
  if (antes.fase !== "jugando" || ahora.fase === "pausa") return [];
  if (ahora.fase === "fin") return [{ tipo: "completado", pleno: false }];
  if (ahora.ronda !== antes.ronda) return [{ tipo: "entrar" }];
  if (antes.paso === "pensando" && ahora.paso === "resultado") {
    const gana = ahora.equipos.findIndex((e) => e.ganados > 0);
    return [{ tipo: "martillo" }, gana >= 0 ? { tipo: "acierto", indice: gana } : { tipo: "fallo", indice: 0 }];
  }
  if (ahora.paso !== "pensando") return [];
  // Cada equipo que dice su precio suena como una puja
  const nuevas = ahora.equipos.filter((e, i) => e.contesto && !antes.equipos[i]?.contesto).length;
  if (nuevas > 0) return [{ tipo: "puja", cantidad: 3 }];
  const corre = ahora.segundos !== antes.segundos;
  return corre && ahora.segundos > 0 && ahora.segundos <= 5 ? [{ tipo: "tictac", segundos: ahora.segundos }] : [];
}
