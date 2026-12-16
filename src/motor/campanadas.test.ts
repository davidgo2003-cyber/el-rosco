import { describe, expect, it } from "vitest";
import {
  CAMPANADAS,
  campanadasIniciales,
  contarUvas,
  CUARTOS_MS,
  ESPERA_MS,
  reducirCampanadas,
  ultimaResuelta,
  type AccionCampanadas
} from "./campanadas";
import { crearMotorDe } from "./motor";

const DURACION = 10_000;

function empezada() {
  let hora = 0;
  const motor = crearMotorDe(campanadasIniciales(), reducirCampanadas, () => hora);
  const enviar = (tipo: Exclude<AccionCampanadas["tipo"], "configurar">, pasan = 0) => {
    hora += pasan;
    motor.enviar({ tipo });
    return motor.obtenerEstado();
  };
  motor.enviar({ tipo: "configurar", duracionMs: DURACION });
  enviar("empezar");
  return { motor, enviar, ver: motor.obtenerEstado };
}

describe("doce campanadas", () => {
  it("el tiempo no corre mientras suenan los cuartos ni la campanada", () => {
    const { enviar } = empezada();
    expect(enviar("tick", CUARTOS_MS)).toMatchObject({ esperaMs: 0, restanteMs: DURACION });
    expect(enviar("tick", 3000)).toMatchObject({ restanteMs: 7000, actual: 0 });
    expect(enviar("acierto", 1000)).toMatchObject({ actual: 1, esperaMs: ESPERA_MS, restanteMs: DURACION });
    expect(enviar("tick", ESPERA_MS + 500)).toMatchObject({ esperaMs: 0, restanteMs: DURACION - 500 });
  });

  it("si suena la campanada sin respuesta, se pierde la uva", () => {
    const { enviar } = empezada();
    const estado = enviar("tick", CUARTOS_MS + DURACION);
    expect(estado).toMatchObject({ fase: "jugando", actual: 1, esperaMs: ESPERA_MS });
    expect(estado.uvas[0]).toBe("perdida");
  });

  it("una jugada que llega tarde, o mientras suena la campanada, no cuenta", () => {
    const { enviar } = empezada();
    expect(enviar("acierto", 100).uvas).not.toContain("comida");
    const tarde = enviar("acierto", CUARTOS_MS + DURACION);
    expect(tarde.uvas.slice(0, 2)).toEqual(["perdida", "pendiente"]);
    expect(enviar("acierto", 500).actual).toBe(1);
  });

  it("acaba con la última campanada y cuenta las uvas", () => {
    const { enviar, ver } = empezada();
    enviar("acierto", CUARTOS_MS);
    for (let i = 1; i < CAMPANADAS; i++) enviar(i % 2 ? "fallo" : "acierto", ESPERA_MS + 100);
    expect(ver()).toMatchObject({ fase: "fin", actual: null, marca: null });
    expect(contarUvas(ver().uvas)).toBe(6);
    expect(enviar("tick", 60_000)).toMatchObject({ fase: "fin" });
  });

  it("se corrige la última, también al final, sin tocar el tiempo", () => {
    const { enviar, ver } = empezada();
    expect(enviar("corregir").uvas).not.toContain("comida");
    enviar("fallo", CUARTOS_MS);
    const corregida = enviar("corregir", 1000);
    expect(corregida).toMatchObject({ actual: 1, esperaMs: ESPERA_MS - 1000 });
    expect(corregida.uvas[0]).toBe("comida");
    expect(enviar("corregir").uvas[0]).toBe("perdida");
    for (let i = 1; i < CAMPANADAS; i++) enviar("fallo", ESPERA_MS + 100);
    expect(ultimaResuelta(ver())).toBe(11);
    expect(contarUvas(enviar("corregir").uvas)).toBe(1);
  });

  it("la pausa para el reloj y solo se vuelve al inicio con él parado", () => {
    const { enviar } = empezada();
    enviar("tick", CUARTOS_MS + 2000);
    expect(enviar("volver").fase).toBe("jugando");
    expect(enviar("pausar")).toMatchObject({ fase: "pausa", restanteMs: 8000 });
    expect(enviar("acierto", 60_000)).toMatchObject({ fase: "pausa", actual: 0 });
    enviar("reanudar");
    expect(enviar("tick", 1000).restanteMs).toBe(7000);
    enviar("pausar");
    expect(enviar("volver")).toEqual(campanadasIniciales(DURACION));
  });
});
