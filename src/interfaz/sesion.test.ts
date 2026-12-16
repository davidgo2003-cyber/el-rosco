import { get, readable } from "svelte/store";
import { beforeEach, expect, it } from "vitest";
import { BANCO_LOCAL } from "../datos/banco";
import { crearMotor, type Motor } from "../motor/motor";
import { crearSesion, type Ajustes, type Sesion } from "./sesion";

const AJUSTES: Ajustes = { juego: "rosco", formacion: "4-3-3", tema: "", modo: "familiar", nombre: " Ana ", rival: " Luis ", segundos: 90, tematica: "general", nivel: "dificil" };

const dificultadDe = (id: string) => BANCO_LOCAL.find((p) => p.id === id)?.dificultad ?? 0;

let hora: number;
let motor: Motor;
let sesion: Sesion;

beforeEach(() => {
  hora = 0;
  motor = crearMotor(() => hora);
  sesion = crearSesion(motor, readable(BANCO_LOCAL), BANCO_LOCAL);
});

it("aplica los ajustes y no pasa las respuestas al motor", () => {
  sesion.prepararPartida(AJUSTES);
  expect(get(sesion.ajustes)).toEqual({ ...AJUSTES, nombre: "Ana", rival: "Luis" });
  expect(get(sesion.preguntas)).toHaveLength(25);
  expect(get(sesion.preguntas).every((p) => dificultadDe(p.id) >= 2)).toBe(true);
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
  expect(get(sesion.preguntas).every((p) => dificultadDe(p.id) >= 2)).toBe(true);
  expect(motor.obtenerEstado().restanteMs).toBe(90_000);
});

it("una temática incompleta se completa con General, y las letras ocultas con la reserva", () => {
  const propia = { ...BANCO_LOCAL[0]!, id: "mia", tematica: "familia", dificultad: 1 as const };
  const sinB = BANCO_LOCAL.filter((p) => p.letra !== "B");
  sesion = crearSesion(motor, readable([propia, ...sinB]), BANCO_LOCAL);
  expect(get(sesion.tematicas)).toEqual(["familia", "general", "navidad"]);
  sesion.prepararPartida({ ...AJUSTES, tematica: "familia" });
  const rosco = get(sesion.preguntas);
  expect(rosco[0]!.id).toBe("mia");
  expect(rosco[1]!.letra).toBe("B");
  expect(rosco.slice(2).every((p) => dificultadDe(p.id) >= 2)).toBe(true);
});

it("recuerda lo que ha salido solo si se empieza a jugar, y lo pone al final", () => {
  let guardadas: readonly string[] = ["vieja"];
  const memoria = { leer: () => guardadas, guardar: (v: readonly string[]) => void (guardadas = v) };
  sesion = crearSesion(motor, readable(BANCO_LOCAL), BANCO_LOCAL, memoria);
  sesion.prepararPartida(AJUSTES);
  motor.enviar({ tipo: "volver" });
  expect(guardadas).toEqual(["vieja"]);
  sesion.prepararPartida(AJUSTES);
  motor.enviar({ tipo: "empezar" });
  motor.enviar({ tipo: "acierto" });
  expect(guardadas).toEqual(["vieja", ...get(sesion.preguntas).map((p) => p.id)]);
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

it("en un duelo, cada jugador tiene preguntas distintas para las mismas letras", () => {
  // Con una sola pregunta propia en la A, el segundo jugador tiene que recibir una de General
  const propia = { ...BANCO_LOCAL[0]!, id: "mia", tematica: "familia", dificultad: 1 as const };
  sesion = crearSesion(motor, readable([propia, ...BANCO_LOCAL]), BANCO_LOCAL);
  sesion.prepararPartida({ ...AJUSTES, modo: "duelo", tematica: "familia" });
  const primero = get(sesion.preguntas);
  const segundo = get(sesion.preguntasRival);
  expect(primero[0]!.id).toBe("mia");
  expect(segundo.map((p) => p.letra)).toEqual(primero.map((p) => p.letra));
  expect(segundo.some((p) => primero.some((q) => q.id === p.id))).toBe(false);

  motor.enviar({ tipo: "empezar" });
  motor.enviar({ tipo: "fallo" });
  expect(get(sesion.preguntas)).toBe(segundo);
  expect(get(sesion.preguntasRival)).toBe(primero);
});

it("en la revancha empieza el otro jugador, y en un duelo nuevo, el primero", () => {
  const duelo = { ...AJUSTES, modo: "duelo" as const };
  const empieza = () => motor.obtenerEstado().duelo?.turno;
  sesion.prepararPartida(duelo);
  expect(empieza()).toBe(0);
  sesion.prepararPartida();
  expect(empieza()).toBe(1);
  sesion.prepararPartida();
  expect(empieza()).toBe(0);
  sesion.prepararPartida();
  sesion.prepararPartida(duelo);
  expect(empieza()).toBe(0);
  sesion.prepararPartida(AJUSTES);
  expect(motor.obtenerEstado().duelo).toBeNull();
  expect(get(sesion.preguntasRival)).toEqual([]);
});

it("en el fútbol sortea un once con la formación elegida y sin dar las respuestas al motor", () => {
  sesion.prepararPartida({ ...AJUSTES, juego: "futbol", formacion: "3-5-2" });
  const once = get(sesion.preguntas);
  expect(once).toHaveLength(11);
  expect(motor.obtenerEstado().rosco.map((c) => c.letra)).toEqual(once.map((p) => p.letra));
  expect(JSON.stringify(motor.obtenerEstado())).not.toContain(once[0]!.respuesta);
  motor.enviar({ tipo: "empezar" });
  expect(sesion.responder(once[0]!.respuesta)).toEqual({ tipo: "acierto", letra: "POR", respuesta: once[0]!.respuesta });
});

it("en un duelo de fútbol, los dos tienen las mismas posiciones y ningún futbolista en común", () => {
  for (const nivel of ["facil", "dificil"] as const) {
    for (const formacion of ["4-3-3", "4-4-2", "3-5-2"] as const) {
      sesion.prepararPartida({ ...AJUSTES, juego: "futbol", modo: "duelo", nivel, formacion });
      const [suyas, otras] = [get(sesion.preguntas), get(sesion.preguntasRival)];
      expect(otras.map((p) => p.letra)).toEqual(suyas.map((p) => p.letra));
      expect(new Set([...suyas, ...otras].map((p) => p.id)).size).toBe(22);
    }
  }
});
