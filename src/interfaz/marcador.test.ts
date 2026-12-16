// @ts-expect-error: los tests corren en Node, pero el proyecto no incluye sus tipos
import { mkdtemp, rm } from "node:fs/promises";
// @ts-expect-error
import { tmpdir } from "node:os";
// @ts-expect-error
import { join } from "node:path";
import { get, writable } from "svelte/store";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { crearAlmacen } from "../../electron/almacen";
import { limpiarPuntuaciones } from "../../electron/puntuaciones";
import { crearMotor } from "../motor/motor";
import { crearMarcador } from "./marcador";
import type { Ajustes } from "./sesion";

const AJUSTES: Ajustes = { juego: "rosco", formacion: "4-3-3", tema: "", modo: "familiar", nombre: "Ana", rival: "", segundos: 150, tematica: "general", nivel: "mezclado" };
let carpeta: string;

beforeEach(async () => void (carpeta = await mkdtemp(join(tmpdir(), "rosco-"))));
afterEach(() => rm(carpeta, { recursive: true }));

// Con el almacén de verdad: es lo mismo que hace la app, sin el paso por IPC
async function abrir() {
  const almacen = crearAlmacen(join(carpeta, "puntuaciones.json"), limpiarPuntuaciones);
  const motor = crearMotor(() => 0);
  const ajustes = writable(AJUSTES);
  const marcador = crearMarcador(motor, ajustes, {
    leerPuntuaciones: almacen.leer,
    guardarPuntuaciones: almacen.guardar
  });
  await marcador.cargar();
  const jugar = (...jugadas: ("acierto" | "fallo")[]) => {
    motor.enviar({ tipo: "configurar", letras: (["A", "B", "C"] as const).slice(0, jugadas.length) });
    motor.enviar({ tipo: "empezar" });
    for (const tipo of jugadas) motor.enviar({ tipo });
  };
  const anotada = () => vi.waitFor(() => expect(get(marcador.anotaciones)).not.toEqual([]));
  return { motor, ajustes, marcador, jugar, anotada };
}

it("apunta las partidas terminadas y las conserva al volver a abrir", async () => {
  const { marcador, jugar, anotada, motor } = await abrir();
  jugar("acierto", "fallo");
  await anotada();
  expect(get(marcador.anotaciones)).toEqual([{ tipo: "primera", mejor: 1 }]);
  jugar("acierto", "acierto");
  expect(get(marcador.anotaciones)).toEqual([]);
  await anotada();
  expect(get(marcador.anotaciones)).toEqual([{ tipo: "record", mejor: 2 }]);

  // Una partida abandonada no cuenta
  motor.enviar({ tipo: "configurar", letras: ["A"] });
  motor.enviar({ tipo: "empezar" });
  motor.enviar({ tipo: "volver" });

  const otra = await abrir();
  expect(get(otra.marcador.partidas)).toEqual(get(marcador.partidas));
  expect(get(otra.marcador.partidas).map((p) => p.aciertos)).toEqual([2, 1]);
  expect(get(otra.marcador.partidas)[1]!.casillas).toEqual({ bien: ["A"], mal: ["B"] });
});

it("al deshacer el final, la partida se corrige en vez de apuntarse dos veces", async () => {
  const { marcador, jugar, anotada, motor } = await abrir();
  jugar("acierto", "acierto");
  await anotada();
  motor.enviar({ tipo: "deshacer" });
  expect(get(marcador.anotaciones)).toEqual([]);
  await vi.waitFor(() => expect(get(marcador.partidas)).toEqual([]));
  motor.enviar({ tipo: "reanudar" });
  motor.enviar({ tipo: "fallo" });
  await anotada();
  expect(get(marcador.partidas)).toMatchObject([{ aciertos: 1, fallos: 1 }]);
});

it("sin nombre no apunta nada", async () => {
  const { marcador, jugar, ajustes, anotada } = await abrir();
  ajustes.set({ ...AJUSTES, nombre: "" });
  jugar("acierto");
  await anotada();
  expect(get(marcador.anotaciones)).toEqual([{ tipo: "sin-nombre" }]);
  expect(get(marcador.partidas)).toEqual([]);
});

it("en un duelo apunta a los dos, con quién ha ganado, y al deshacer quita a los dos", async () => {
  const { marcador, motor, ajustes, anotada } = await abrir();
  ajustes.set({ ...AJUSTES, modo: "duelo", rival: "Luis" });
  motor.enviar({ tipo: "configurar", letras: ["A"], duelo: { empieza: 1 } });
  for (const tipo of ["empezar", "acierto", "reanudar", "fallo"] as const) motor.enviar({ tipo });
  await anotada();
  expect(get(marcador.anotaciones).map((a) => a.tipo)).toEqual(["primera", "primera"]);
  const partidas = [...get(marcador.partidas)].sort((a, b) => a.jugador.localeCompare(b.jugador));
  expect(partidas).toMatchObject([
    { jugador: "Ana", aciertos: 0, duelo: { rival: "Luis", resultado: "pierde" } },
    { jugador: "Luis", aciertos: 1, duelo: { rival: "Ana", resultado: "gana" } }
  ]);
  const otra = await abrir();
  expect(get(otra.marcador.partidas)).toEqual(get(marcador.partidas));

  motor.enviar({ tipo: "deshacer" });
  await vi.waitFor(() => expect(get(marcador.partidas)).toEqual([]));
  ajustes.set({ ...AJUSTES, modo: "duelo" });
  motor.enviar({ tipo: "reanudar" });
  motor.enviar({ tipo: "acierto" });
  await anotada();
  expect(get(marcador.anotaciones).map((a) => a.tipo)).toEqual(["primera", "sin-nombre"]);
  expect(get(marcador.partidas)).toMatchObject([{ duelo: { rival: "Jugador 2", resultado: "empata" } }]);
});

it("avisa si no se puede guardar", async () => {
  const motor = crearMotor(() => 0);
  const marcador = crearMarcador(motor, writable(AJUSTES), {
    leerPuntuaciones: async () => ({ estado: "bien", datos: null }),
    guardarPuntuaciones: async () => false
  });
  motor.enviar({ tipo: "configurar", letras: ["A"] });
  motor.enviar({ tipo: "empezar" });
  motor.enviar({ tipo: "acierto" });
  await vi.waitFor(() => expect(get(marcador.anotaciones)).toEqual([{ tipo: "error" }]));
  expect(get(marcador.partidas)).toEqual([]);
});

it("el proceso principal rechaza puntuaciones mal formadas", async () => {
  const { marcador, jugar, anotada } = await abrir();
  jugar("acierto");
  await anotada();
  const buena = get(marcador.partidas)[0]!;
  expect(limpiarPuntuaciones({ partidas: [{ ...buena, raro: 1 }], otro: 1 })).toEqual({ partidas: [buena] });
  const errores = [{ aciertos: 26 }, { fallos: 25 }, { jugador: "" }, { fecha: "ayer" }, { modo: "x" }, { restanteMs: 1e9 }, { duelo: { rival: "", resultado: "gana" } }, { casillas: null }, { casillas: { bien: [], mal: [] } }, { casillas: { bien: ["<b>"], mal: [] } }, { casillas: { bien: ["A"], mal: ["A"] }, fallos: 1 }];
  const { casillas: _, ...antigua } = buena;
  expect(limpiarPuntuaciones({ partidas: [antigua] })).toEqual({ partidas: [antigua] });
  for (const error of errores) expect(limpiarPuntuaciones({ partidas: [{ ...buena, ...error }] })).toBeNull();
  for (const nada of [null, {}, { partidas: "x" }]) expect(limpiarPuntuaciones(nada)).toBeNull();
});

it("el fútbol se guarda aparte del rosco, con su formación", async () => {
  const { marcador, jugar, ajustes, anotada } = await abrir();
  jugar("acierto", "acierto");
  await anotada();
  ajustes.set({ ...AJUSTES, juego: "futbol", formacion: "4-4-2" });
  jugar("acierto");
  await anotada();
  expect(get(marcador.anotaciones)).toMatchObject([{ tipo: "primera" }]);
  expect(get(marcador.partidas)[0]).toMatchObject({ juego: "futbol", tematica: "4-4-2" });
  expect(get((await abrir()).marcador.partidas)).toEqual(get(marcador.partidas));
});
