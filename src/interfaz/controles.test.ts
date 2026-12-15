import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LETRAS } from "../datos/letras";
import { crearMotor } from "../motor/motor";
import type { Fase } from "../motor/tipos";
import { conectarReloj } from "./reloj";
import { accionDeTecla, esTeclaRespuesta, esTeclaSilencio } from "./teclado";

describe("teclado", () => {
  const pulsar = (key: string, fase: Fase, extra = {}) =>
    accionDeTecla({ key, ctrlKey: false, metaKey: false, altKey: false, ...extra }, fase)?.tipo;

  it.each([
    ["a", "acierto"],
    ["A", "acierto"],
    ["ArrowRight", "acierto"],
    ["f", "fallo"],
    ["ArrowLeft", "fallo"],
    [" ", "pasar"],
    ["p", "pausar"]
  ])("jugando, %j es %s", (key, accion) => {
    expect(pulsar(key, "jugando")).toBe(accion);
  });

  it("empieza y continúa con Intro, y continúa también con P", () => {
    expect(pulsar("Enter", "listo")).toBe("empezar");
    expect(pulsar("Enter", "pausa")).toBe("reanudar");
    expect(pulsar("p", "pausa")).toBe("reanudar");
  });

  it("deshace solo con Ctrl+Z", () => {
    expect(pulsar("z", "fin", { ctrlKey: true })).toBe("deshacer");
    expect(pulsar("z", "jugando")).toBeUndefined();
    expect(pulsar("z", "jugando", { ctrlKey: true, altKey: true })).toBeUndefined();
  });

  it("R y M no son jugadas ni funcionan con Ctrl", () => {
    const tecla = (key: string, ctrlKey = false) => ({ key, ctrlKey, metaKey: false, altKey: false });
    expect([esTeclaRespuesta(tecla("R")), esTeclaSilencio(tecla("M"))]).toEqual([true, true]);
    expect([esTeclaRespuesta(tecla("r", true)), esTeclaSilencio(tecla("m", true))]).toEqual([false, false]);
    expect([pulsar("r", "jugando"), pulsar("m", "jugando")]).toEqual([undefined, undefined]);
  });

  it("no juega fuera de la partida ni con Ctrl pulsado", () => {
    for (const fase of ["listo", "pausa", "fin"] as const) {
      for (const key of ["a", "f", " "]) expect(pulsar(key, fase)).toBeUndefined();
    }
    expect(pulsar("a", "jugando", { ctrlKey: true })).toBeUndefined();
  });
});

describe("reloj", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("solo funciona mientras se juega y lleva la partida hasta el final", () => {
    const motor = crearMotor(() => Date.now());
    const desconectar = conectarReloj(motor);
    motor.enviar({ tipo: "configurar", letras: LETRAS, configuracion: { duracionMs: 5_000 } });
    expect(vi.getTimerCount()).toBe(0);

    motor.enviar({ tipo: "empezar" });
    vi.advanceTimersByTime(2_000);
    expect(motor.obtenerEstado().restanteMs).toBe(3_000);
    expect(vi.getTimerCount()).toBe(1);

    motor.enviar({ tipo: "pausar" });
    expect(vi.getTimerCount()).toBe(0);

    motor.enviar({ tipo: "reanudar" });
    vi.advanceTimersByTime(3_000);
    expect(motor.obtenerEstado()).toMatchObject({ fase: "fin", motivoFin: "tiempo" });
    expect(vi.getTimerCount()).toBe(0);
    desconectar();
  });

  it("se detiene al desconectarlo", () => {
    const motor = crearMotor(() => Date.now());
    const desconectar = conectarReloj(motor);
    motor.enviar({ tipo: "configurar", letras: LETRAS });
    motor.enviar({ tipo: "empezar" });
    desconectar();
    expect(vi.getTimerCount()).toBe(0);
  });
});
