import { describe, expect, it } from "vitest";
import { efectosDeDesactiva } from "./cables";

const base = { fase: "jugando", turno: 0, bomba: 0, paso: "desactivando", ultima: null, jugada: 0, segundos: 30, enJuego: 0 } as const;

describe("sonidos de Desactiva la Bomba", () => {
  it("suenan el corte, el fallo, la explosión y la bomba desactivada", () => {
    expect(efectosDeDesactiva(base, { ...base, ultima: "acierto", jugada: 1 })).toEqual([{ tipo: "acierto", indice: 0 }]);
    expect(efectosDeDesactiva(base, { ...base, ultima: "fallo", jugada: 1, segundos: 20 })).toEqual([{ tipo: "fallo", indice: 0 }]);
    expect(efectosDeDesactiva(base, { ...base, paso: "explotada", segundos: 0 })).toEqual([{ tipo: "explosion" }]);
    expect(efectosDeDesactiva(base, { ...base, paso: "desactivada", ultima: "acierto", jugada: 1 })).toEqual([
      { tipo: "acierto", indice: 0 },
      { tipo: "completado", pleno: false }
    ]);
  });

  it("hace tictac en los últimos 10 segundos y calla en pausa", () => {
    expect(efectosDeDesactiva({ ...base, segundos: 11 }, { ...base, segundos: 10 })).toEqual([{ tipo: "tictac", segundos: 10 }]);
    expect(efectosDeDesactiva({ ...base, segundos: 12 }, { ...base, segundos: 11 })).toEqual([]);
    expect(efectosDeDesactiva(base, { ...base, fase: "pausa" })).toEqual([]);
  });
});
