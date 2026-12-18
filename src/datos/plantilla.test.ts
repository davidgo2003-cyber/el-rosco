import { describe, expect, it } from "vitest";
import { problemasDeFutbolista } from "./futbol";
import { importarPlantilla, type FutbolistaPropio } from "./plantilla";

const uno = (id: string, tema: string, nombre = "Juan Pérez"): FutbolistaPropio => ({
  id, tema, nombre, puesto: "portero", alternativas: [], pista: "Paraba penaltis en el patio del colegio", dificultad: 1
});
const valido = (f: FutbolistaPropio) => problemasDeFutbolista(f).length === 0;
let n = 0;
const nuevoId = () => `nuevo-${++n}`;

describe("importar una plantilla", () => {
  it("un tema que ya existe entra con otro nombre y los ids repetidos cambian", () => {
    const propios = [uno("a", "Familia")];
    const r = importarPlantilla(propios, { futbolistas: [uno("a", "familia"), uno("b", "Amigos")] }, valido, nuevoId)!;
    expect(r.temas).toEqual(["familia (2)", "Amigos"]);
    expect(r.futbolistas.map((f) => f.id)).toEqual(["nuevo-1", "b"]);
    expect(r.descartados).toBe(0);
  });

  it("descarta los que no valen y rechaza lo que no es una lista", () => {
    const malo = { ...uno("c", "Amigos"), pista: "" };
    expect(importarPlantilla([], { futbolistas: [malo, uno("d", "")] }, valido, nuevoId)!.descartados).toBe(2);
    expect(importarPlantilla([], { preguntas: [] }, valido, nuevoId)).toBeNull();
  });
});

describe("corregir y ocultar los del juego", async () => {
  const { delJuegoCorregidos, temasDe, CORREGIDOS, OCULTOS } = await import("./plantilla");
  const { FUTBOLISTAS, sortearOnce } = await import("./futbol");
  it("aplica las correcciones, quita los ocultos y no los enseña como temas", () => {
    const [a, b] = FUTBOLISTAS;
    const propios = [{ ...a!, pista: "Pista corregida por la familia", tema: CORREGIDOS }, { ...b!, tema: OCULTOS }];
    const juego = delJuegoCorregidos(FUTBOLISTAS, propios);
    expect(juego).toHaveLength(FUTBOLISTAS.length - 1);
    expect(juego.find((f) => f.id === a!.id)!.pista).toBe("Pista corregida por la familia");
    expect(juego.some((f) => f.id === b!.id)).toBe(false);
    expect(temasDe(propios)).toEqual([]);
  });

  it("si se ocultan todos los de un puesto, el once sale igual", () => {
    const sinPorteros = FUTBOLISTAS.filter((f) => f.puesto !== "portero");
    expect(sortearOnce("4-3-3", "mezclado", { juego: sinPorteros })).toHaveLength(11);
  });

  it("no importa correcciones ni ocultos de otro ordenador", () => {
    const r = importarPlantilla([], { futbolistas: [uno("z", "@ocultos")] }, valido, nuevoId)!;
    expect(r.futbolistas).toHaveLength(0);
    expect(r.descartados).toBe(1);
  });
});
