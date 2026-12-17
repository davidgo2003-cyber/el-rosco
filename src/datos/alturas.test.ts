import { describe, expect, it } from "vitest";
import { CATEGORIAS_ALTURAS, leerAlturas, sortearTablero } from "./alturas";

describe("preguntas de Cinco alturas", () => {
  it("cargan con al menos 2 por altura y sin la respuesta en la pregunta", () => {
    expect(CATEGORIAS_ALTURAS.length).toBeGreaterThanOrEqual(5);
    for (const { categoria, alturas } of CATEGORIAS_ALTURAS) {
      for (const cartas of alturas) {
        expect(cartas.length, categoria).toBeGreaterThanOrEqual(2);
        for (const { pregunta, respuesta } of cartas) {
          if (respuesta.length > 2) expect(pregunta.toLowerCase(), pregunta).not.toContain(respuesta.toLowerCase().replace(/^(el|la|los|las|un|una) /, ""));
        }
      }
    }
  });

  it("rechaza una altura que falta", () => {
    expect(() => leerAlturas([{ categoria: "X", alturas: { "1": [["¿?", "Sí"]] } }])).toThrow(/altura 2/);
  });

  it("sortea 5 categorías, primero las de la temática, con una carta por altura", () => {
    const tablero = sortearTablero(CATEGORIAS_ALTURAS, "navidad");
    expect(tablero).toHaveLength(5);
    expect(tablero[0]!.categoria).toBe("Navidad");
    expect(tablero.every((c) => c.cartas.length === 5)).toBe(true);
    expect(new Set(tablero.map((c) => c.categoria)).size).toBe(5);
  });
});
