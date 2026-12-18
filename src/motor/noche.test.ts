import { describe, expect, it } from "vitest";
import { clasificacionNoche, ganadoresNoche, nocheInicial, puestosDe, reducirNoche, type AccionNoche, type EstadoNoche } from "./noche";

const jugar = (e: EstadoNoche, ...acciones: AccionNoche[]) => acciones.reduce(reducirNoche, e);
const configurada = (equipos = ["A", "B", "C", "D"], eliminacion = false, finalDoble = true) =>
  jugar(nocheInicial(), { tipo: "configurar", equipos, pruebas: ["subasta", "mimica", "alturas"], eliminacion, finalDoble }, { tipo: "empezar" });
const prueba = (marcas: number[], ganadores: number[] = []): AccionNoche[] => [
  { tipo: "jugar" },
  { tipo: "terminar", marcas, ganadores },
  { tipo: "siguiente" }
];

describe("Noche de concurso", () => {
  it("puestos: más es mejor, los empatados comparten y los ganadores del juego van delante", () => {
    expect(puestosDe([10, 30, 20, 30])).toEqual([4, 1, 3, 1]);
    // Desempate jugado dentro de la prueba: con los mismos puntos, el ganador queda primero
    expect(puestosDe([30, 30, 5], [1])).toEqual([2, 1, 3]);
  });

  it("suma puntos por puesto y la última prueba vale doble", () => {
    const e = jugar(configurada(), ...prueba([4, 3, 2, 1]), ...prueba([1, 2, 3, 4]), ...prueba([9, 0, 0, 0]));
    expect(e.fase).toBe("fin");
    // A: 5 + 1 + 10; B, C y D empatan segundos en la última (3, doble): B 3 + 2 + 6; C 2 + 3 + 6; D 1 + 5 + 6
    expect(e.puntos).toEqual([16, 11, 11, 12]);
    expect(ganadoresNoche(e)).toEqual([0]);
    // B y C empatan a 11 y sin primeros: decide la última prueba en la que no empataron (C, 2.º en la segunda)
    expect(clasificacionNoche(e).map((c) => c.equipo)).toEqual([0, 3, 2, 1]);
  });

  it("con empate a puntos, desempatan los primeros puestos y después la última prueba", () => {
    const e = jugar(configurada(["A", "B"], false, false), ...prueba([1, 0]), ...prueba([0, 1]), ...prueba([0, 1]));
    // A: 5 + 3 + 3 = 11; B: 3 + 5 + 5 = 13
    expect(clasificacionNoche(e)[0]!.equipo).toBe(1);
    // 13 a 13 y dos primeros cada uno: decide la última prueba en la que no empataron (la segunda, de B)
    const casi = jugar(configurada(["A", "B"], false, false), ...prueba([1, 0]), ...prueba([0, 1]), ...prueba([1, 1]));
    expect(ganadoresNoche(casi)).toEqual([1]);
    // Empatados en todo: comparten la victoria
    const empate = jugar(configurada(["A", "B"], false, false), ...prueba([1, 1]), ...prueba([1, 1]), ...prueba([1, 1]));
    expect(ganadoresNoche(empate)).toEqual([0, 1]);
  });

  it("con eliminación, el último se va antes de la última prueba y no la juega", () => {
    let e = jugar(configurada(["A", "B", "C"], true), ...prueba([3, 2, 1]));
    e = jugar(e, { tipo: "jugar" }, { tipo: "terminar", marcas: [3, 2, 1], ganadores: [] });
    expect(e.eliminadoAhora).toBe(2);
    e = jugar(e, { tipo: "siguiente" }, { tipo: "jugar" });
    // Solo juegan A y B
    expect(reducirNoche(e, { tipo: "terminar", marcas: [1, 2, 3], ganadores: [] })).toBe(e);
    e = jugar(e, { tipo: "terminar", marcas: [0, 5], ganadores: [] }, { tipo: "siguiente" });
    expect(e.resultados.at(-1)!.puestos).toEqual([2, 1, null]);
    expect(clasificacionNoche(e).at(-1)!.equipo).toBe(2);
  });

  it("si empatan en el último puesto, no se elimina a nadie", () => {
    const e = jugar(configurada(["A", "B", "C"], true), ...prueba([3, 1, 1]), { tipo: "jugar" }, { tipo: "terminar", marcas: [3, 1, 1], ganadores: [] });
    expect(e.eliminadoAhora).toBeNull();
  });

  it("corregir devuelve la prueba recién apuntada, también desde el final", () => {
    const e = jugar(configurada(), ...prueba([1, 2, 3, 4]), { tipo: "jugar" });
    const apuntada = reducirNoche(e, { tipo: "terminar", marcas: [4, 3, 2, 1], ganadores: [] });
    expect(reducirNoche(apuntada, { tipo: "corregir" })).toEqual(e);
    const fin = jugar(apuntada, { tipo: "siguiente" }, ...prueba([1, 1, 1, 1]));
    expect(reducirNoche(fin, { tipo: "corregir" }).fase).toBe("recuento");
  });

  it("no acepta configuraciones imposibles", () => {
    const base = nocheInicial();
    const mal = (equipos: string[], pruebas: string[]) =>
      reducirNoche(base, { tipo: "configurar", equipos, pruebas: pruebas as never, eliminacion: false, finalDoble: false });
    expect(mal(["A"], ["subasta", "mimica"])).toBe(base);
    expect(mal(["A", "A"], ["subasta", "mimica"])).toBe(base);
    expect(mal(["A", "B"], ["subasta"])).toBe(base);
    expect(mal(["A", "B"], ["subasta", "rosco"])).toBe(base);
  });
});

describe("resultado de cada juego", async () => {
  const { resultadoDeJuego } = await import("./noche");
  it("pone las marcas en el orden de la noche aunque el juego sorteara los turnos", () => {
    const estado = {
      fase: "fin",
      equipos: [{ id: "e2", puntos: 4 }, { id: "e0", puntos: 7 }, { id: "e1", puntos: 7 }],
      ganadores: ["e0", "e1"]
    } as never;
    expect(resultadoDeJuego(estado, ["e0", "e1", "e2"])).toEqual({ marcas: [7, 7, 4], ganadores: [0, 1] });
    expect(resultadoDeJuego({ fase: "fin", adornos: [3, 9], ganadores: [1] } as never, ["1", "0"])).toEqual({ marcas: [9, 3], ganadores: [0] });
    expect(resultadoDeJuego({ fase: "jugando" } as never, [])).toBeNull();
    expect(resultadoDeJuego(estado, ["e0", "x"])).toBeNull();
  });
});
