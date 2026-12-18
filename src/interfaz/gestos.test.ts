import { describe, expect, it } from "vitest";
import { efectosDeMimica } from "./gestos";

const base: Parameters<typeof efectosDeMimica>[1] = { fase: "jugando", turno: 0, paso: "actuando", aciertos: [],
  castigos: 0, segundos: 30, desempate: false, enJuego: 0 };

describe("sonidos de Mímica", () => {
  it("suena el acierto, la cuenta atrás y el final del tiempo", () => {
    expect(efectosDeMimica(base, { ...base, aciertos: ["Perro"] })).toEqual([{ tipo: "acierto", indice: 0 }]);
    expect(efectosDeMimica({ ...base, segundos: 6 }, { ...base, segundos: 5 })).toEqual([{ tipo: "tictac", segundos: 5 }]);
    expect(efectosDeMimica(base, { ...base, paso: "resultado", segundos: 0 })).toEqual([{ tipo: "tiempo" }]);
  });

  it("la pausa y lo que no cambia no suenan", () => {
    expect(efectosDeMimica(base, { ...base, fase: "pausa" })).toEqual([]);
    expect(efectosDeMimica(base, base)).toEqual([]);
  });
});
