import { expect, it } from "vitest";
import { LETRAS } from "../datos/letras";
import { girarHasta, moverConTecla, OPCIONES, opcionesDe, PASO } from "./menus";

it.each(Object.entries(OPCIONES))("las opciones de %s usan letras distintas que existen en el rosco", (_n, opciones) => {
  const letras = opciones.map((o) => o.letra);
  expect(new Set(letras).size).toBe(letras.length);
  expect(letras.every((l) => LETRAS.includes(l))).toBe(true);
});

it("Navidad solo está en el menú principal y en su temporada, con una letra libre", () => {
  expect(opcionesDe("menu", false)).toBe(OPCIONES.menu);
  const letras = opcionesDe("menu", true).map((o) => o.letra);
  expect(letras).toContain("N");
  expect(new Set(letras).size).toBe(OPCIONES.menu.length + 1);
  expect(opcionesDe("modos", true)).toBe(OPCIONES.modos);
});

it("gira por el camino más corto y deja la letra en su sitio", () => {
  for (const giro of [0, 90, -725, 1000]) {
    for (const letra of LETRAS) {
      const nuevo = girarHasta(giro, "menu", letra);
      expect(Math.abs(nuevo - giro)).toBeLessThanOrEqual(180.001);
      const angulo = nuevo + LETRAS.indexOf(letra) * PASO;
      expect(Math.cos(((angulo - 90) * Math.PI) / 180)).toBeCloseTo(1);
    }
  }
  expect(girarHasta(0, "modos", "A")).toBeCloseTo(0);
});

it("las flechas dan la vuelta y las demás teclas no mueven", () => {
  expect(moverConTecla("ArrowDown", 3, 4)).toBe(0);
  expect(moverConTecla("ArrowLeft", 0, 4)).toBe(3);
  expect(moverConTecla("End", 0, 4)).toBe(3);
  expect(moverConTecla("x", 0, 4)).toBeNull();
});
