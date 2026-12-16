/* Sonidos del árbol, a partir de lo que cambia en su vista. */
import type { VistaArbol } from "../compartido/arbol";
import type { Suceso } from "../compartido/sucesos";
import type { Efecto } from "./sonidos";

/** Corregir, pausar y continuar no suenan. */
export function efectosDeArbol(antes: VistaArbol | null, ahora: VistaArbol): (Efecto | Suceso)[] {
  if (!antes) return [];
  if (antes.fase === "listo" && ahora.fase === "jugando") return [{ tipo: "empezar" }];
  if (antes.fase !== "jugando" || ahora.fase === "pausa") return [];

  if (ahora.fase === "fin") return [{ tipo: "completado", pleno: ahora.reto === "estrella" }];
  if (ahora.numero !== antes.numero) return [{ tipo: ahora.reto === "estrella" ? "ola" : "entrar" }];
  if (ahora.paso !== antes.paso) {
    if (ahora.paso === "robo") return [{ tipo: "fallo", indice: antes.quien }];
    if (ahora.paso !== "resultado" || !ahora.ultima) return [];
    const { acierto, adornos, equipo } = ahora.ultima;
    if (!acierto) return adornos < 0 ? [{ tipo: "fallo", indice: equipo }, { tipo: "caida" }] : [{ tipo: "fallo", indice: equipo }];
    return [{ tipo: "acierto", indice: equipo }, { tipo: "adornos", cuantos: adornos }];
  }
  if (ahora.pistas > antes.pistas) return [{ tipo: "pasar", indice: ahora.quien }];
  const corre = ahora.segundos !== antes.segundos && !ahora.espera;
  return corre && ahora.segundos > 0 && ahora.segundos <= 5 ? [{ tipo: "tictac", segundos: ahora.segundos }] : [];
}
