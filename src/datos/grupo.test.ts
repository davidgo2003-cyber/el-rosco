import { describe, expect, it } from "vitest";
import * as main from "../../electron/grupo";
import {
  AVATARES, caraDe, caraLibre, COLORES, GRUPO_VACIO, guardarEquipo, guardarJugador, problemaDeNombre, quitarDelGrupo,
  type Grupo
} from "./grupo";

const ANA = { id: "1", nombre: "Ana", color: "azul", avatar: "gato" } as const;
const LUIS = { id: "2", nombre: "Luis", color: "rosa", avatar: "oso" } as const;
const PRIMOS = { id: "3", nombre: "Los primos", color: "gris", avatar: "pulpo", miembros: ["1", "2"] } as const;
const GRUPO: Grupo = { jugadores: [ANA, LUIS], equipos: [{ ...PRIMOS, miembros: [...PRIMOS.miembros] }] };

describe("jugadores y equipos", () => {
  it("encuentra a alguien por su nombre, como las puntuaciones", () => {
    expect(caraDe(GRUPO, " aná ")).toEqual({ color: "azul", avatar: "gato" });
    expect(caraDe(GRUPO, "los PRIMOS")).toEqual({ color: "gris", avatar: "pulpo" });
    expect(caraDe(GRUPO, "Eva")).toBeNull();
    expect(caraDe(GRUPO, "  ")).toBeNull();
  });

  it("no deja dos nombres iguales, tampoco entre un jugador y un equipo", () => {
    expect(problemaDeNombre(GRUPO, "luís", "9")).toBe("repetido");
    expect(problemaDeNombre(GRUPO, "Los Primos", "9")).toBe("repetido");
    expect(problemaDeNombre(GRUPO, "Luis", "2")).toBeNull();
    expect(problemaDeNombre(GRUPO, " ", "9")).toBe("vacio");
  });

  it("propone un color y un avatar que no use nadie", () => {
    let grupo = GRUPO_VACIO;
    for (let i = 0; i < COLORES.length; i++) {
      grupo = guardarJugador(grupo, { id: `${i}`, nombre: `J${i}`, ...caraLibre(grupo) });
    }
    expect(new Set(grupo.jugadores.map((j) => j.color)).size).toBe(COLORES.length);
    expect(new Set(grupo.jugadores.map((j) => j.avatar)).size).toBe(COLORES.length);
    expect(COLORES).toContain(caraLibre(grupo).color);
  });

  it("guarda los cambios en su sitio y quita a un jugador también de sus equipos", () => {
    const cambiado = guardarEquipo(guardarJugador(GRUPO, { ...ANA, nombre: "Anita" }), { ...PRIMOS, miembros: ["2", "1"] });
    expect(cambiado.jugadores.map((j) => j.nombre)).toEqual(["Anita", "Luis"]);
    const sinLuis = quitarDelGrupo(cambiado, "2");
    expect(sinLuis.jugadores.map((j) => j.id)).toEqual(["1"]);
    expect(sinLuis.equipos[0]?.miembros).toEqual(["1"]);
    expect(quitarDelGrupo(GRUPO, "3").equipos).toEqual([]);
  });

  it("el proceso principal conoce los mismos colores y avatares, y rechaza lo demás", () => {
    expect(main.COLORES).toEqual(COLORES);
    expect(main.AVATARES).toEqual(AVATARES);
    expect(main.limpiarGrupo({ ...GRUPO, otro: 1 })).toEqual(GRUPO);
    expect(main.limpiarGrupo({ jugadores: [{ ...ANA, color: "red" }], equipos: [] })).toBeNull();
    expect(main.limpiarGrupo({ jugadores: [{ ...ANA, nombre: "x".repeat(17) }], equipos: [] })).toBeNull();
    expect(main.limpiarGrupo({ jugadores: [null], equipos: [] })).toBeNull();
    expect(main.limpiarGrupo({ jugadores: [], equipos: [{ ...PRIMOS, miembros: [3] }] })).toBeNull();
    expect(main.limpiarGrupo({ jugadores: [] })).toBeNull();
  });
});
