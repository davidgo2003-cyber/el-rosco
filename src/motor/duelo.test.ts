import { beforeEach, expect, it } from "vitest";
import { crearMotor, type Motor } from "./motor";
import { contarLetras, ganadorDe, ladosDe, sePuedeDeshacer } from "./partida";
import type { Accion, Turno } from "./tipos";

let hora: number;
let motor: Motor;
beforeEach(() => {
  hora = 0;
  motor = crearMotor(() => hora);
});

const estado = () => motor.obtenerEstado();
const enviar = (...tipos: Exclude<Accion["tipo"], "configurar">[]) => tipos.forEach((tipo) => motor.enviar({ tipo }));
const empezar = (letras = 3, empieza: Turno = 0) => {
  motor.enviar({
    tipo: "configurar",
    letras: (["A", "B", "C"] as const).slice(0, letras),
    configuracion: { duracionMs: 60_000 },
    duelo: { empieza }
  });
  enviar("empezar");
};
const correr = (ms: number) => {
  hora += ms;
  enviar("tick");
};
const aciertos = () => ladosDe(estado())!.map((lado) => contarLetras(lado.rosco).acierto);

it("con un acierto sigue el mismo jugador", () => {
  empezar();
  enviar("acierto");
  expect(estado()).toMatchObject({ fase: "jugando", actual: 1, duelo: { turno: 0 } });
  expect(aciertos()).toEqual([1, 0]);
});

it.each(["fallo", "pasar"] as const)("%s para tu reloj y cede el turno, que espera a continuar", (tipo) => {
  empezar();
  correr(10_000);
  enviar(tipo);
  expect(estado()).toMatchObject({ fase: "pausa", motivoPausa: "turno", actual: 0, restanteMs: 60_000, duelo: { turno: 1 } });
  correr(5_000);
  expect(estado().restanteMs).toBe(60_000);
  enviar("reanudar");
  correr(20_000);
  enviar("fallo", "reanudar");
  // Cada uno conserva su tiempo y su letra
  expect(estado()).toMatchObject({ restanteMs: 50_000, actual: 1, duelo: { turno: 0, rival: { restanteMs: 40_000, actual: 1 } } });
});

it("puede empezar el segundo", () => {
  empezar(3, 1);
  enviar("acierto");
  expect(aciertos()).toEqual([0, 1]);
});

it("si uno completa su rosco, el otro sigue solo aunque falle o pase", () => {
  empezar();
  enviar("acierto", "acierto", "acierto");
  expect(estado()).toMatchObject({ fase: "pausa", motivoPausa: "turno", duelo: { turno: 1 } });
  enviar("reanudar", "fallo", "pasar");
  expect(estado()).toMatchObject({ fase: "jugando", actual: 2, duelo: { turno: 1 } });
  enviar("pasar", "pasar", "acierto", "acierto");
  expect(estado()).toMatchObject({ fase: "fin", motivoFin: "completado" });
  expect(ganadorDe(estado())).toBe(0);
});

it("si a uno se le acaba el tiempo, el otro sigue; si también se le acaba, termina", () => {
  empezar();
  enviar("acierto");
  correr(60_000);
  expect(estado()).toMatchObject({ fase: "pausa", motivoPausa: "turno", duelo: { turno: 1, rival: { restanteMs: 0, actual: null } } });
  enviar("reanudar", "acierto", "fallo");
  expect(estado().duelo?.turno).toBe(1);
  expect(estado().fase).toBe("jugando");
  correr(60_000);
  expect(estado()).toMatchObject({ fase: "fin", motivoFin: "tiempo" });
  // Empatados a aciertos, gana quien ha fallado menos
  expect(ganadorDe(estado())).toBe(0);
});

it("una jugada que llega tarde no cuenta para ninguno", () => {
  empezar();
  hora += 60_000;
  enviar("acierto");
  expect(aciertos()).toEqual([0, 0]);
  expect(estado().duelo?.turno).toBe(1);
});

it("deshacer devuelve el turno en pausa, pero no el tiempo", () => {
  empezar();
  correr(10_000);
  enviar("fallo", "reanudar");
  correr(5_000);
  enviar("deshacer");
  expect(estado()).toMatchObject({
    fase: "pausa",
    motivoPausa: "deshacer",
    actual: 0,
    restanteMs: 50_000,
    duelo: { turno: 0, rival: { restanteMs: 55_000 } }
  });
  expect(estado().rosco[0]?.estado).toBe("pendiente");
  enviar("reanudar", "acierto");
  expect(aciertos()).toEqual([1, 0]);
});

it("deshacer la última jugada del duelo vuelve a abrirlo", () => {
  empezar(1);
  enviar("acierto", "reanudar", "fallo");
  expect(ganadorDe(estado())).toBe(0);
  enviar("deshacer");
  expect(estado()).toMatchObject({ fase: "pausa", actual: 0, duelo: { turno: 1 } });
  expect(ganadorDe(estado())).toBeNull();
  enviar("deshacer");
  expect(estado()).toMatchObject({ actual: 0, duelo: { turno: 0, rival: { actual: 0 } } });
});

it("no se puede deshacer la jugada de quien ya no tiene tiempo", () => {
  empezar();
  enviar("acierto");
  correr(60_000);
  expect(sePuedeDeshacer(estado())).toBe(false);
  const antes = estado();
  enviar("deshacer");
  expect(estado()).toBe(antes);
});

it("desempata por tiempo, y si todo es igual hay empate", () => {
  empezar(1);
  correr(1000);
  enviar("acierto", "reanudar", "acierto");
  expect(ganadorDe(estado())).toBe(1);
  empezar(1);
  enviar("acierto", "reanudar", "acierto");
  expect(ganadorDe(estado())).toBe("empate");
});
