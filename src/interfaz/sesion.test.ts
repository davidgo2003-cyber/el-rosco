import { get } from "svelte/store";
import { beforeEach, expect, it } from "vitest";
import { BANCO_LOCAL } from "../datos/banco";
import { crearMotor, type Motor } from "../motor/motor";
import { crearSesion, type Ajustes, type Sesion } from "./sesion";

const AJUSTES: Ajustes = { modo: "familiar", nombre: " Ana ", segundos: 90, tematica: "general", nivel: "dificil" };

let hora: number;
let motor: Motor;
let sesion: Sesion;

beforeEach(() => {
  hora = 0;
  motor = crearMotor(() => hora);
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

it("corrige lo que se escribe y hace la jugada que toca", () => {
  expect(sesion.responder("hola")).toBeNull();
  sesion.prepararPartida({ ...AJUSTES, modo: "individual" });
  expect(sesion.responder("hola")).toBeNull();
  motor.enviar({ tipo: "empezar" });

  const [a, b, c] = get(sesion.preguntas);
  expect(sesion.responder(`  ${a!.respuesta.toLowerCase()} `)).toMatchObject({ tipo: "acierto", letra: "A" });
  expect(sesion.responder("no lo sé")).toEqual({ tipo: "fallo", letra: "B", respuesta: b!.respuesta });
  expect(sesion.responder("   ")).toMatchObject({ tipo: "pasar", letra: c!.letra });
  expect(motor.obtenerEstado().rosco.slice(0, 3).map((x) => x.estado)).toEqual(["acierto", "fallo", "pendiente"]);
});

it("una respuesta que llega con el tiempo agotado no cuenta", () => {
  sesion.prepararPartida({ ...AJUSTES, modo: "individual" });
  motor.enviar({ tipo: "empezar" });
  hora = 90_000;
  expect(sesion.responder(get(sesion.preguntas)[0]!.respuesta)).toBeNull();
  expect(motor.obtenerEstado()).toMatchObject({ fase: "fin", motivoFin: "tiempo", historial: [] });
});
