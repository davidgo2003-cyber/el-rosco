import { expect, it } from "vitest";
import { temporadaDe } from "./temporada";

it("la temporada va del 1 de diciembre al 6 de enero y cuenta como una sola", () => {
  expect(temporadaDe(new Date(2026, 10, 30, 23, 59))).toBeNull();
  expect(temporadaDe(new Date(2026, 11, 1))).toBe(2026);
  expect(temporadaDe(new Date(2027, 0, 6, 23, 59))).toBe(2026);
  expect(temporadaDe(new Date(2027, 0, 7))).toBeNull();
});
