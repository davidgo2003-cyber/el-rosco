import { describe, expect, it } from "vitest";
import { barajarPalabras, leerPalabras, PALABRAS_MIMICA, tematicasMimica } from "./mimica";

describe("palabras de Mímica", () => {
  it("cargan sin repetidas y con suficientes por temática y nivel", () => {
    expect(PALABRAS_MIMICA.length).toBeGreaterThan(150);
    for (const tematica of tematicasMimica()) {
      for (const dificultad of [1, 2, 3]) {
        const cuantas = PALABRAS_MIMICA.filter((p) => p.tematica === tematica && p.dificultad === dificultad).length;
        expect(cuantas, `${tematica} ${dificultad}`).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it("rechaza una palabra repetida aunque cambien las tildes", () => {
    const grupo = (palabras: string[]) => ({ categoria: "X", tematica: "general", palabras: { "1": palabras } });
    expect(() => leerPalabras([grupo(["Camión"]), grupo(["camion"])])).toThrow(/repetida/);
  });

  it("baraja primero la temática y el nivel elegidos, y deja las vistas al final", () => {
    const vista = PALABRAS_MIMICA.find((p) => p.tematica === "navidad" && p.dificultad === 1)!;
    const mazo = barajarPalabras(PALABRAS_MIMICA, { tematica: "navidad", nivel: "facil" }, [vista.id]);
    expect(mazo).toHaveLength(PALABRAS_MIMICA.length);
    const primeras = mazo.slice(0, 5);
    expect(primeras.every((p) => p.tematica === "navidad" && p.dificultad === 1)).toBe(true);
    expect(mazo.at(-1)).toBe(vista);
  });
});
