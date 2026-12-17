import { describe, expect, it } from "vitest";
import { efectosDeSubasta } from "./mazos";

const base = {
  fase: "jugando" as const,
  ronda: 0,
  paso: "pujando" as const,
  pujas: [] as { jugador: number; cantidad: number }[],
  dichas: [] as string[],
  segundos: 0,
  ultima: null
};

describe("sonidos de La Subasta", () => {
  it("suena al empezar, al pujar y al adjudicar", () => {
    expect(efectosDeSubasta({ ...base, fase: "listo" }, base)).toEqual([{ tipo: "empezar" }]);
    const pujada = { ...base, pujas: [{ jugador: 1, cantidad: 4 }] };
    expect(efectosDeSubasta(base, pujada)).toEqual([{ tipo: "puja", cantidad: 4 }]);
    expect(efectosDeSubasta(pujada, { ...pujada, paso: "prueba", segundos: 60 })).toEqual([{ tipo: "martillo" }]);
  });

  it("cada respuesta buena suena, y el final de la prueba según cómo acabe", () => {
    const prueba = { ...base, paso: "prueba" as const, pujas: [{ jugador: 0, cantidad: 2 }], segundos: 50 };
    expect(efectosDeSubasta(prueba, { ...prueba, dichas: ["a"] })).toEqual([{ tipo: "acierto", indice: 0 }]);
    const fin = { ...prueba, paso: "resultado" as const, segundos: 0 };
    expect(efectosDeSubasta(prueba, { ...fin, ultima: { jugador: 0, puntos: 2, logrado: true } })).toEqual([
      { tipo: "completado", pleno: false }
    ]);
    expect(efectosDeSubasta(prueba, { ...fin, ultima: { jugador: 1, puntos: -2, logrado: false } })).toEqual([
      { tipo: "fallo", indice: 1 }
    ]);
  });

  it("avisa en los últimos segundos y no suena al corregir ni en pausa", () => {
    const prueba = { ...base, paso: "prueba" as const, segundos: 6 };
    expect(efectosDeSubasta(prueba, { ...prueba, segundos: 5 })).toEqual([{ tipo: "tictac", segundos: 5 }]);
    expect(efectosDeSubasta(prueba, { ...prueba, fase: "pausa" })).toEqual([]);
    expect(efectosDeSubasta({ ...prueba, fase: "pausa" }, { ...prueba, dichas: [] })).toEqual([]);
  });
});
