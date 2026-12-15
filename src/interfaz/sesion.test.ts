import { get } from "svelte/store";
import { beforeEach, expect, it } from "vitest";
import { BANCO_LOCAL } from "../datos/banco";
import { crearMotor, type Motor } from "../motor/motor";
import { crearSesion, type Ajustes, type Sesion } from "./sesion";

const AJUSTES: Ajustes = { nombre: " Ana ", segundos: 90, tematica: "general", nivel: "dificil" };

let motor: Motor;
let sesion: Sesion;

beforeEach(() => {
  motor = crearMotor(() => 0);
  sesion = crearSesion(motor, BANCO_LOCAL);
});

it("aplica los ajustes y no pasa las respuestas al motor", () => {
  sesion.prepararPartida(AJUSTES);
  expect(get(sesion.ajustes)).toEqual({ ...AJUSTES, nombre: "Ana" });
  expect(get(sesion.preguntas)).toHaveLength(25);
  expect(get(sesion.preguntas).every((p) => p.dificultad >= 2)).toBe(true);
  expect(motor.obtenerEstado()).toMatchObject({ fase: "listo", restanteMs: 90_000 });
  expect(Object.keys(motor.obtenerEstado().rosco[0]!)).toEqual(["letra", "estado"]);
});

it("jugar otra vez conserva los ajustes y cambia las preguntas", () => {
  sesion.prepararPartida(AJUSTES);
  const primera = get(sesion.preguntas);
  motor.enviar({ tipo: "empezar" });
  sesion.prepararPartida();
  expect(get(sesion.preguntas)).toBe(primera);

  for (let i = 0; i < 25; i++) motor.enviar({ tipo: "acierto" });
  sesion.prepararPartida();
  expect(get(sesion.preguntas).some((p) => primera.includes(p))).toBe(false);
  expect(get(sesion.preguntas).every((p) => p.dificultad >= 2)).toBe(true);
  expect(motor.obtenerEstado().restanteMs).toBe(90_000);
});

it("si no hay preguntas para el filtro, no deja la partida a medias", () => {
  expect(() => sesion.prepararPartida({ ...AJUSTES, tematica: "otra" })).toThrow();
  expect(motor.obtenerEstado().fase).toBe("configuracion");
  expect(get(sesion.ajustes).nombre).toBe("");
});
