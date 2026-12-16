import { expect, it } from "vitest";
import {
  anotar,
  clasificar,
  listarCategorias,
  listarJugadores,
  logroDe,
  MAX_PUNTUACIONES,
  type Puntuacion
} from "./puntuaciones";

let numero = 0;
const partida = (cambios: Partial<Puntuacion>): Puntuacion => ({
  id: `p${++numero}`,
  jugador: "Ana",
  fecha: new Date(2026, 0, 1, 0, numero).toISOString(),
  modo: "familiar",
  tematica: "general",
  nivel: "mezclado",
  segundos: 150,
  aciertos: 10,
  fallos: 5,
  restanteMs: 0,
  ...cambios
});

it("ordena por aciertos, después menos fallos y después más tiempo", () => {
  const lista = [
    partida({ jugador: "Luis", fallos: 3 }),
    partida({ jugador: "Eva", fallos: 3, restanteMs: 2000 }),
    partida({ jugador: "Ana", aciertos: 12, fallos: 13 }),
    partida({ jugador: "Leo", aciertos: 2 })
  ];
  expect(clasificar(lista, lista[0]!).map((p) => p.jugador)).toEqual(["Ana", "Eva", "Luis", "Leo"]);
});

it("cada jugador sale una vez, con su mejor partida y el nombre de la última", () => {
  const lista = [
    partida({ jugador: "Ana", aciertos: 3 }),
    partida({ jugador: "aná", aciertos: 20 }),
    partida({ jugador: "ANA ", aciertos: 25, nivel: "facil" })
  ];
  expect(clasificar(lista, lista[0]!)).toEqual([{ puesto: 1, jugador: "Ana", mejor: lista[1], partidas: 2, victorias: 0 }]);
  expect(listarJugadores(lista)).toEqual(["Ana"]);
});

it("los empatados comparten puesto y el siguiente no", () => {
  const lista = [partida({ jugador: "Leo", aciertos: 1 }), partida({ jugador: "Eva" }), partida({ jugador: "Ana" })];
  expect(clasificar(lista, lista[0]!).map((p) => [p.jugador, p.puesto])).toEqual([["Eva", 1], ["Ana", 1], ["Leo", 3]]);
});

it("solo hay récord si se supera una marca propia con las mismas condiciones", () => {
  const previa = partida({});
  const tipo = (cambios: Partial<Puntuacion>) => logroDe([previa], partida(cambios)).tipo;
  expect(tipo({ aciertos: 11 })).toBe("record");
  expect(tipo({ restanteMs: 1 })).toBe("record");
  expect(tipo({})).toBe("guardada");
  expect(tipo({ aciertos: 9 })).toBe("guardada");
  expect(tipo({ jugador: "Luis" })).toBe("primera");
  expect(tipo({ segundos: 160 })).toBe("primera");
  expect(tipo({ modo: "individual" })).toBe("primera");
  // Al corregir una partida no se compara consigo misma
  expect(logroDe([previa], { ...previa, aciertos: 11 }).tipo).toBe("primera");
  expect(logroDe([partida({ aciertos: 0, fallos: 9 })], partida({ aciertos: 0, fallos: 1 })).tipo).toBe("guardada");
  expect(logroDe([previa], partida({ aciertos: 4 })).mejor).toBe(10);
});

it("anota al principio, sustituye la misma partida y no crece sin límite", () => {
  const primera = partida({});
  const lista = anotar([partida({}), primera], { ...primera, aciertos: 11 });
  expect(lista.map((p) => p.aciertos)).toEqual([11, 10]);
  const llena = Array.from({ length: MAX_PUNTUACIONES }, () => partida({}));
  expect(anotar(llena, primera)).toHaveLength(MAX_PUNTUACIONES);
});

it("las categorías empiezan por la última jugada", () => {
  const lista = [partida({ segundos: 60 }), partida({}), partida({ segundos: 60 })];
  expect(listarCategorias(lista).map((c) => c.segundos)).toEqual([60, 150]);
});
