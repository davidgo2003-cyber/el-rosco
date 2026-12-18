import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { nocheInicial, reducirNoche, type AccionNoche } from "../motor/noche";
import { crearVistaNoche, type VistaNoche } from "./noche";

const caras = [
  { color: "azul", avatar: "robot" },
  { color: "rosa", avatar: "robot" },
  { color: "naranja", avatar: "robot" }
] as const;

const noche = (...acciones: AccionNoche[]) =>
  [
    { tipo: "configurar", equipos: ["A", "B", "C"], pruebas: ["subasta", "alturas"], eliminacion: false, finalDoble: true },
    { tipo: "empezar" },
    ...acciones
  ].reduce((e, a) => reducirNoche(e, a as AccionNoche), nocheInicial());

describe("la noche en la pantalla grande", () => {
  it("mientras se juega una prueba no hay vista de la noche: la pone el juego", () => {
    expect(crearVistaNoche(noche({ tipo: "jugar" }), caras, "plato")).toBeNull();
  });

  it("en el recuento se ven los puntos ganados y pasa la revisión del proceso principal", () => {
    const e = noche({ tipo: "jugar" }, { tipo: "terminar", marcas: [1, 5, 3], ganadores: [1] });
    const vista = crearVistaNoche(e, caras, "plato")!;
    expect(vista.equipos.map((x) => [x.puesto, x.ganados, x.puestoPrueba])).toEqual([
      [3, 2, 3],
      [1, 5, 1],
      [2, 3, 2]
    ]);
    expect(limpiarVista(vista) as VistaNoche).toEqual(vista);
  });

  it("al final, los ganadores y nada de la última prueba", () => {
    const e = noche(
      { tipo: "jugar" },
      { tipo: "terminar", marcas: [1, 5, 3], ganadores: [] },
      { tipo: "siguiente" },
      { tipo: "jugar" },
      { tipo: "terminar", marcas: [9, 0, 0], ganadores: [] },
      { tipo: "siguiente" }
    );
    const vista = crearVistaNoche(e, caras, "plato")!;
    // A: 2 + 10 = 12; B: 5 + 6 = 11; C: 3 + 6 = 9
    expect(vista).toMatchObject({ fase: "fin", ganadores: [0], doble: true });
    expect(vista.equipos.every((x) => x.ganados === null)).toBe(true);
    expect(limpiarVista(vista)).toEqual(vista);
  });
});
