import { describe, expect, it } from "vitest";
import { efectosDeAlturas } from "./escalones";

const base: Parameters<typeof efectosDeAlturas>[1] = {
  fase: "jugando",
  turno: 0,
  paso: "eligiendo",
  segundos: 0,
  enJuego: 0,
  ultima: null,
  valor: 0
};

describe("sonidos de Cinco alturas", () => {
  it("suenan elegir carta, el robo, el acierto y el fallo", () => {
    expect(efectosDeAlturas(base, { ...base, paso: "respondiendo", valor: 3 })).toEqual([{ tipo: "puja", cantidad: 6 }]);
    const responde = { ...base, paso: "respondiendo" as const, segundos: 20 };
    expect(efectosDeAlturas(responde, { ...responde, paso: "robo" })).toEqual([{ tipo: "tiempo" }]);
    expect(efectosDeAlturas(responde, { ...responde, paso: "resultado", ultima: { equipo: 1, puntos: 3 } })).toEqual([
      { tipo: "acierto", indice: 1 }
    ]);
    expect(efectosDeAlturas(responde, { ...responde, paso: "resultado" })).toEqual([{ tipo: "fallo", indice: 0 }]);
  });

  it("la pausa no suena", () => {
    expect(efectosDeAlturas(base, { ...base, fase: "pausa" })).toEqual([]);
  });
});
