import type { MotorDe } from "../motor/motor";
import type { Fase } from "../motor/tipos";

const INTERVALO_MS = 100;

/**
 * Avisa al motor mientras corre el tiempo para que el marcador avance.
 * El intervalo solo refresca: el tiempo lo mide el motor con la hora real.
 */
export function conectarReloj(motor: Pick<MotorDe<{ fase: Fase }, { tipo: "tick" }>, "enviar" | "suscribir">): () => void {
  let intervalo: ReturnType<typeof setInterval> | undefined;

  const parar = () => {
    clearInterval(intervalo);
    intervalo = undefined;
  };

  const baja = motor.suscribir(({ fase }) => {
    if (fase !== "jugando") parar();
    else intervalo ??= setInterval(() => motor.enviar({ tipo: "tick" }), INTERVALO_MS);
  });

  return () => {
    baja();
    parar();
  };
}
