/* Sonidos de Pulsadores, a partir de lo que cambia en su vista. */
import type { VistaPulsadores } from "../compartido/minijuegos";
import type { EstadoPulsador, PartidaPulsadores } from "../compartido/pulsadores";
import type { Suceso } from "../compartido/sucesos";
import type { Efecto } from "./sonidos";

type Momento = Pick<VistaPulsadores, "fase" | "partida">;

const contar = (partida: PartidaPulsadores, estado: EstadoPulsador) =>
  partida.jugadores.filter((j) => j.estado === estado).length;

/** Corregir, pausar y continuar no suenan. */
export function efectosDePulsadores(antes: Momento | null, ahora: Momento): (Efecto | Suceso)[] {
  const { partida } = ahora;
  if (!partida) return [];
  const previa = antes?.partida;
  if (!previa || (antes.fase === "fin" && ahora.fase === "jugando")) return [{ tipo: "empezar" }];
  if (antes.fase !== "jugando" || ahora.fase === "pausa") return [];
  if (ahora.fase === "fin") return [{ tipo: "completado", pleno: false }];

  const efectos: (Efecto | Suceso)[] = [];
  if (partida.numero === previa.numero) {
    if (contar(partida, "fuera") > contar(previa, "fuera")) efectos.push({ tipo: "fallo", indice: previa.quien ?? 0 });
    if (partida.paso === "leyendo" && contar(partida, "castigado") > contar(previa, "castigado")) efectos.push({ tipo: "casi" });
  }
  if (partida.paso !== previa.paso) {
    if (partida.paso === "abierto" && previa.paso === "leyendo") efectos.push({ tipo: "entrar" });
    if (partida.paso === "responde") efectos.push({ tipo: "pulso", jugador: partida.quien ?? 0 });
    if (partida.ultima && partida.ultima.jugador !== null) efectos.push({ tipo: "acierto", indice: partida.ultima.jugador });
    else if (partida.ultima && efectos.length === 0) efectos.push({ tipo: "pasar", indice: 0 });
    return efectos;
  }
  const corre = partida.segundos > 0 && partida.segundos !== previa.segundos;
  if (corre && partida.segundos <= (partida.paso === "responde" ? 5 : 3)) efectos.push({ tipo: "tictac", segundos: partida.segundos });
  return efectos;
}
