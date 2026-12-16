/* Sonidos de «Mecha corta», a partir de lo que cambia en su vista. */
import type { VistaMecha } from "../compartido/minijuegos";
import type { Suceso } from "../compartido/sucesos";
import type { Efecto } from "./sonidos";

type Momento = Pick<VistaMecha, "fase" | "partida">;

/** Perdonar, pausar y continuar no suenan. */
export function efectosDeMecha(antes: Momento | null, ahora: Momento): (Efecto | Suceso)[] {
  const { partida } = ahora;
  if (!partida) return [];
  const previa = antes?.partida;
  // Empieza otra partida: viene de la sala o del final de la anterior
  if (!previa || (antes.fase === "fin" && ahora.fase === "jugando" && partida.numero === 0)) return [{ tipo: "empezar" }];
  if (antes.fase !== "jugando") return [];

  if (partida.numero !== previa.numero) {
    const efectos: (Efecto | Suceso)[] = [];
    if (partida.ultima?.tipo === "explosion") efectos.push({ tipo: "explosion" });
    else if (partida.ultima) efectos.push({ tipo: "acierto", indice: partida.ultima.jugador });
    if (ahora.fase === "fin") efectos.push({ tipo: "final", pleno: true });
    return efectos;
  }
  if (ahora.fase !== "jugando" || partida.espera > 0) return [];
  if (partida.intento && partida.intento.numero !== previa.intento?.numero) return [{ tipo: "casi" }];
  return previa.espera > 0 || partida.segundos !== previa.segundos ? [{ tipo: "tictac", segundos: partida.segundos }] : [];
}
