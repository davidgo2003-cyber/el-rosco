import { expect, it } from "vitest";
import { colorDeTematica, tensionDe } from "./ambiente";

it("cada temática tiene un color fijo, y General el suyo", () => {
  expect(colorDeTematica("cine")).toBe(colorDeTematica("cine"));
  expect(colorDeTematica("cine")).not.toBe(colorDeTematica("general"));
  for (const tematica of ["", "ñandú 🦤", "historia"]) expect(colorDeTematica(tematica)).toMatch(/^#[0-9a-f]{6}$/);
});

it("la tensión sube al final y solo durante la partida", () => {
  expect(tensionDe({ fase: "jugando", segundos: 150 })).toBe(0);
  expect(tensionDe({ fase: "jugando", segundos: 24 })).toBe(0.5);
  expect(tensionDe({ fase: "pausa", segundos: 0 })).toBe(1);
  expect(tensionDe({ fase: "fin", segundos: 0 })).toBe(0);
});
