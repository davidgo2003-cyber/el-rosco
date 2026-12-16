import { beforeEach, describe, expect, it } from "vitest";
import { arbolInicial, reducirArbol, ROBO_MS, RONDAS, valorDe, type AccionArbol, type Reto } from "./arbol";
import { crearMotorDe, type MotorDe } from "./motor";

let hora = 0;
let motor: MotorDe<ReturnType<typeof arbolInicial>, AccionArbol>;
const estado = () => motor.obtenerEstado();
const enviar = (...tipos: ("empezar" | "pista" | "acierto" | "fallo" | "siguiente" | "corregir" | "pausar" | "reanudar" | "tick" | "volver")[]) =>
  tipos.forEach((tipo) => motor.enviar({ tipo }));
const elegir = (reto: Reto) => motor.enviar({ tipo: "elegir", reto });
/** La falla quien tiene el turno y también quien la roba. */
function fallarDel(reto: Reto) {
  elegir(reto);
  enviar("fallo");
  if (reto !== "estrella") {
    hora += 3000;
    enviar("fallo");
  }
  enviar("siguiente");
}
function ganar(reto: Reto) {
  elegir(reto);
  enviar("acierto", "siguiente");
}

function preparar(equipos = 2, meta = 10) {
  hora = 0;
  motor = crearMotorDe(arbolInicial(), reducirArbol, () => hora);
  motor.enviar({ tipo: "configurar", equipos, meta, duracionMs: 30_000 });
  enviar("empezar");
}
beforeEach(() => preparar());

describe("los adornos", () => {
  it("cada pregunta da lo suyo y pasa el turno", () => {
    ganar("opciones");
    ganar("definicion");
    ganar("letras");
    expect(estado()).toMatchObject({ adornos: [4, 2], turno: 1, ronda: 2 });
  });

  it("cada pista quita un adorno y da 10 segundos, hasta dos veces", () => {
    elegir("letras");
    hora += 23_000;
    enviar("pista");
    expect(valorDe(estado())).toBe(2);
    expect(estado().restanteMs).toBe(20_000);
    enviar("pista", "pista");
    expect(estado()).toMatchObject({ pistas: 2, restanteMs: 30_000 });
    enviar("acierto");
    expect(estado().adornos).toEqual([1, 0]);
  });

  it("solo hay pistas letra a letra", () => {
    elegir("definicion");
    enviar("pista");
    expect(estado().pistas).toBe(0);
  });
});

describe("el robo", () => {
  it("al fallar contesta el siguiente equipo, una sola vez, por un adorno", () => {
    preparar(3);
    elegir("letras");
    enviar("fallo");
    expect(estado()).toMatchObject({ paso: "robo", quien: 1, restanteMs: ROBO_MS, adornos: [0, 0, 0] });
    hora += 4000;
    enviar("acierto");
    expect(estado()).toMatchObject({ paso: "resultado", adornos: [0, 1, 0], ultima: { equipo: 1, acierto: true, adornos: 1 } });
    enviar("siguiente");
    expect(estado().turno).toBe(1);
  });

  it("el último equipo le deja el robo al primero", () => {
    ganar("opciones");
    elegir("opciones");
    motor.enviar({ tipo: "fallo", opcion: 2 });
    expect(estado()).toMatchObject({ quien: 0, descartada: 2 });
  });

  it("si se acaba el tiempo también se roba, y la jugada que llega tarde no cuenta para quien roba", () => {
    elegir("definicion");
    hora += 33_000;
    enviar("acierto");
    expect(estado()).toMatchObject({ paso: "robo", adornos: [0, 0] });
    hora += 1000;
    enviar("fallo");
    expect(estado().paso).toBe("robo");
    hora += 12_000;
    enviar("tick");
    expect(estado()).toMatchObject({ paso: "resultado", adornos: [0, 0], ultima: { acierto: false } });
  });
});

describe("la estrella", () => {
  it("solo se puede intentar con los adornos que hacen falta", () => {
    preparar(2, 3);
    elegir("estrella");
    expect(estado().paso).toBe("eligiendo");
    ganar("letras");
    ganar("opciones");
    elegir("estrella");
    enviar("acierto");
    expect(estado()).toMatchObject({ fase: "fin", ganadores: [0], adornos: [3, 1] });
  });

  it("fallarla cuesta tres adornos, no se roba y gasta el turno", () => {
    preparar(2, 3);
    ganar("letras");
    ganar("opciones");
    elegir("estrella");
    enviar("fallo");
    expect(estado()).toMatchObject({ paso: "resultado", adornos: [0, 1], ultima: { adornos: -3 } });
    enviar("siguiente");
    expect(estado()).toMatchObject({ fase: "jugando", turno: 1 });
  });

  it("sin estrella, tras la última ronda gana quien tenga más adornos, o empatan", () => {
    for (let i = 0; i < RONDAS; i++) {
      if (i === 5) ganar("definicion");
      else fallarDel("opciones");
      expect(estado().fase).toBe("jugando");
      fallarDel("opciones");
    }
    expect(estado()).toMatchObject({ fase: "fin", ganadores: [0], adornos: [2, 0] });
    preparar();
    for (let i = 0; i < RONDAS * 2; i++) fallarDel("definicion");
    expect(estado().ganadores).toEqual([0, 1]);
  });
});

describe("corregir y parar", () => {
  it("corregir vuelve a la pregunta en pausa, también desde el final", () => {
    preparar(2, 3);
    ganar("letras");
    ganar("opciones");
    elegir("estrella");
    enviar("acierto", "corregir");
    expect(estado()).toMatchObject({ fase: "pausa", paso: "responde", ganadores: null });
    enviar("reanudar", "fallo");
    expect(estado().adornos).toEqual([0, 1]);
  });

  it("corregir un tiempo agotado deja algo para contestar, y una pregunta nueva ya no se puede corregir", () => {
    elegir("definicion");
    hora += 40_000;
    enviar("tick", "corregir");
    expect(estado()).toMatchObject({ paso: "responde", restanteMs: 5000 });
    enviar("reanudar", "acierto", "siguiente");
    elegir("opciones");
    const antes = estado();
    enviar("corregir");
    expect(estado()).toBe(antes);
  });

  it("en pausa no corre el tiempo ni se puede marcar", () => {
    elegir("definicion");
    hora += 5000;
    enviar("pausar");
    hora += 60_000;
    enviar("acierto", "tick");
    expect(estado()).toMatchObject({ fase: "pausa", restanteMs: 28_000, adornos: [0, 0] });
    enviar("reanudar", "acierto");
    expect(estado().adornos).toEqual([2, 0]);
  });

  it("no admite menos de dos equipos ni más de cuatro", () => {
    for (const equipos of [1, 5]) {
      motor = crearMotorDe(arbolInicial(), reducirArbol, () => 0);
      motor.enviar({ tipo: "configurar", equipos, meta: 10, duracionMs: 30_000 });
      expect(estado().fase).toBe("configuracion");
    }
  });
});
