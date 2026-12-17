/* Sonidos de Desactiva la Bomba, a partir de lo que cambia en su vista. */
import type { VistaDesactiva } from "../compartido/desactiva";
import type { Suceso } from "../compartido/sucesos";
import type { Efecto } from "./sonidos";

/** Segundos finales en los que la bomba hace tictac. */
const TICTAC = 10;

type Momento = Pick<VistaDesactiva, "fase" | "turno" | "bomba" | "paso" | "ultima" | "jugada" | "segundos" | "enJuego">;

/** Corregir, pausar y continuar no suenan. */
export function efectosDeDesactiva(antes: Momento | null, ahora: Momento): (Efecto | Suceso)[] {
  if (!antes || (antes.fase === "fin" && ahora.fase === "jugando")) return ahora.fase === "jugando" ? [{ tipo: "empezar" }] : [];
  if (antes.fase === "listo" && ahora.fase === "jugando") return [{ tipo: "empezar" }];
  if (antes.fase !== "jugando" || ahora.fase === "pausa") return [];
  if (ahora.fase === "fin") return [{ tipo: "completado", pleno: false }];
  if (ahora.turno !== antes.turno || ahora.bomba !== antes.bomba) return [{ tipo: "entrar" }];
  if (antes.paso === "preparada" && ahora.paso === "desactivando") return [{ tipo: "empezar" }];
  if (antes.paso === "desactivando" && ahora.paso === "explotada") return [{ tipo: "explosion" }];
  const efectos: (Efecto | Suceso)[] = [];
  if (ahora.jugada > antes.jugada && ahora.ultima) efectos.push({ tipo: ahora.ultima, indice: ahora.enJuego });
  if (antes.paso === "desactivando" && ahora.paso === "desactivada") efectos.push({ tipo: "completado", pleno: false });
  const corre = ahora.paso === "desactivando" && ahora.segundos !== antes.segundos && efectos.length === 0;
  if (corre && ahora.segundos > 0 && ahora.segundos <= TICTAC) efectos.push({ tipo: "tictac", segundos: ahora.segundos });
  return efectos;
}
