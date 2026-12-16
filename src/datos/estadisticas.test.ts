import { expect, it } from "vitest";
import { estadisticasDe, flojasDe, juegosDe, valorDe } from "./estadisticas";
import type { Puntuacion } from "./puntuaciones";

let numero = 0;
const partida = (cambios: Partial<Puntuacion> = {}): Puntuacion => ({
  id: `p${++numero}`,
  jugador: "Ana",
  fecha: new Date(2026, 0, 1, 12).toISOString(),
  modo: "familiar",
  tematica: "general",
  nivel: "mezclado",
  segundos: 150,
  aciertos: 10,
  fallos: 5,
  restanteMs: 0,
  ...cambios
});
const dia = (n: number, hora = 12) => new Date(2026, 1, n, hora).toISOString();

it("cuenta solo las partidas de ese jugador y de ese juego", () => {
  const lista = [
    partida({ jugador: "aná", aciertos: 20, fallos: 0 }),
    partida({ jugador: "Luis" }),
    partida({ juego: "futbol", tematica: "4-3-3", aciertos: 3 }),
    partida()
  ];
  expect(estadisticasDe(lista, "Ana", "rosco")).toMatchObject({ partidas: 2, aciertos: 30, fallos: 5, media: 15, mediaReciente: null });
  expect(estadisticasDe(lista, "Ana", "futbol")).toMatchObject({ partidas: 1, aciertos: 3 });
  expect(estadisticasDe(lista, "Luis", "futbol")).toBeNull();
  expect(juegosDe(lista, "Ana")).toEqual(["rosco", "futbol"]);
});

it("la evolución va de la más antigua a la más reciente, con las 20 últimas", () => {
  const lista = Array.from({ length: 25 }, (_, i) => partida({ aciertos: 25 - i }));
  const e = estadisticasDe(lista, "Ana", "rosco")!;
  expect(e.evolucion.map((p) => p.aciertos)).toEqual(Array.from({ length: 20 }, (_, i) => i + 6));
  expect(e.mediaReciente).toBe(23);
  expect(e.mejor.aciertos).toBe(25);
});

it("la racha cuenta días seguidos, aunque haya varias partidas en un día o cambie el mes", () => {
  const racha = (...fechas: string[]) => estadisticasDe(fechas.map((fecha) => partida({ fecha })), "Ana", "rosco")!.racha;
  expect(racha(dia(3))).toBe(1);
  expect(racha(dia(9), dia(3, 23), dia(3, 1), dia(2), dia(1), dia(0))).toBe(4);
  expect(racha(dia(5), dia(3))).toBe(1);
});

it("suma los aciertos y fallos de cada letra y junta las posiciones de un mismo puesto", () => {
  const rosco = [partida({ casillas: { bien: ["A", "B"], mal: ["Ñ"] } }), partida({ casillas: { bien: ["A"], mal: ["B"] } }), partida()];
  expect([...estadisticasDe(rosco, "Ana", "rosco")!.grupos]).toEqual([
    ["A", { bien: 2, mal: 0 }],
    ["B", { bien: 1, mal: 1 }],
    ["Ñ", { bien: 0, mal: 1 }]
  ]);
  const futbol = [partida({ juego: "futbol", casillas: { bien: ["CTD", "POR"], mal: ["CTI"] } })];
  expect(estadisticasDe(futbol, "Ana", "futbol")!.grupos.get("central")).toEqual({ bien: 1, mal: 1 });
});

it("las flojas necesitan tres respuestas y van de peor a mejor", () => {
  expect(
    flojasDe(new Map([
      ["A", { bien: 0, mal: 2 }],
      ["B", { bien: 1, mal: 2 }],
      ["C", { bien: 0, mal: 3 }],
      ["D", { bien: 3, mal: 1 }]
    ]))
  ).toEqual(["C", "B"]);
  expect([{ bien: 3, mal: 1 }, { bien: 1, mal: 1 }, { bien: 1, mal: 2 }].map(valorDe)).toEqual(["buena", "regular", "floja"]);
});
