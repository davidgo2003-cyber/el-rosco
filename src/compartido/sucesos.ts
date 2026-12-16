import type { TipoJugada } from "../motor/tipos";
import type { VistaPublica } from "./vista";

/** Algo que acaba de pasar y que merece un sonido o una animación. */
export type Suceso =
  | { tipo: "empezar" }
  | { tipo: TipoJugada; indice: number }
  | { tipo: "tic"; segundos: number }
  | { tipo: "tiempo" }
  | { tipo: "completado"; pleno: boolean };

export const SEGUNDOS_AVISO = 10;

/** Compara dos vistas seguidas. Deshacer, pausar y continuar no producen sucesos. */
export function detectarSucesos(antes: VistaPublica | null, ahora: VistaPublica): Suceso[] {
  if (!antes) return [];
  const sucesos: Suceso[] = [];

  if (antes.fase === "listo" && ahora.fase === "jugando") sucesos.push({ tipo: "empezar" });

  if (antes.fase === "jugando") {
    if (ahora.ultimaJugada && ahora.jugadas > antes.jugadas) sucesos.push({ ...ahora.ultimaJugada });

    const cambiaTurno = antes.duelo?.turno !== ahora.duelo?.turno;
    if (cambiaTurno) {
      // Sin jugada de por medio, es que se le ha acabado el tiempo
      if (ahora.duelo?.cambio && ahora.jugadas === antes.jugadas) sucesos.push({ tipo: "tiempo" });
    } else if (ahora.fase === "fin") {
      if (ahora.motivoFin === "tiempo") sucesos.push({ tipo: "tiempo" });
      else sucesos.push({ tipo: "completado", pleno: ahora.rosco.every((c) => c.estado === "acierto") });
    } else if (ahora.segundos < antes.segundos && ahora.segundos <= SEGUNDOS_AVISO) {
      sucesos.push({ tipo: "tic", segundos: ahora.segundos });
    }
  }
  return sucesos;
}
