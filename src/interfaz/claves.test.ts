import { describe, expect, it } from "vitest";
import { efectosDeEnigma } from "./claves";

const base: Parameters<typeof efectosDeEnigma>[1] = { fase: "jugando", turno: 0, paso: "descifrando", pistas: 0, segundos: 30, enJuego: 0 };

describe("sonidos de Enigma", () => {
  it("suenan la pista, el rebote, el acierto y la cuenta atrás", () => {
    expect(efectosDeEnigma(base, { ...base, pistas: 1 })).toEqual([{ tipo: "mover" }]);
    expect(efectosDeEnigma(base, { ...base, paso: "rebote", segundos: 15 })).toEqual([{ tipo: "tiempo" }]);
    expect(efectosDeEnigma(base, { ...base, paso: "resuelto" })).toEqual([{ tipo: "completado", pleno: false }]);
    expect(efectosDeEnigma({ ...base, segundos: 6 }, { ...base, segundos: 5 })).toEqual([{ tipo: "tictac", segundos: 5 }]);
  });

  it("la pausa no suena", () => {
    expect(efectosDeEnigma(base, { ...base, fase: "pausa" })).toEqual([]);
  });
});
