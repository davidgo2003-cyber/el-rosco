import { expect, it } from "vitest";
import { esCorrecta } from "./correccion";
import { FORMACIONES, LISTA_FORMACIONES, PUESTOS, puestoDe } from "./formaciones";
import { FUTBOLISTAS, leerFutbolistas, sortearOnce } from "./futbol";
import { NIVELES, type Nivel } from "./banco";

const niveles = Object.keys(NIVELES) as Nivel[];

it.each(LISTA_FORMACIONES)("%s tiene once posiciones distintas, dentro del campo y con portería", (formacion) => {
  const sitios = FORMACIONES[formacion];
  expect(new Set(sitios.map((s) => s.posicion)).size).toBe(11);
  expect(sitios[0].posicion).toBe("POR");
  expect(sitios.every(({ x, y }) => Math.abs(x) < 1 && y > 0 && y < 1)).toBe(true);
});

it("cada nivel tiene futbolistas de sobra para dos onces distintos", () => {
  for (const formacion of LISTA_FORMACIONES) {
    for (const nivel of niveles) {
      const hacenFalta = new Map<string, number>();
      for (const { posicion } of FORMACIONES[formacion]) {
        hacenFalta.set(puestoDe(posicion), (hacenFalta.get(puestoDe(posicion)) ?? 0) + 1);
      }
      for (const [puesto, cuantos] of hacenFalta) {
        const dificultades: readonly number[] = NIVELES[nivel];
        const hay = FUTBOLISTAS.filter((f) => f.puesto === puesto && dificultades.includes(f.dificultad)).length;
        expect(hay, `${puesto} ${nivel}`).toBeGreaterThanOrEqual(cuantos * 2);
      }
    }
  }
});

it("en cada puesto y nivel hay al menos tres, para que no salgan siempre los mismos", () => {
  for (const puesto of PUESTOS) {
    for (const nivel of niveles) {
      const dificultades: readonly number[] = NIVELES[nivel];
      const hay = FUTBOLISTAS.filter((f) => f.puesto === puesto && dificultades.includes(f.dificultad)).length;
      expect(hay, `${puesto} ${nivel}`).toBeGreaterThanOrEqual(3);
    }
  }
});

it("sortea un once sin repetir, con cada futbolista en su puesto y del nivel pedido", () => {
  const porId = new Map(FUTBOLISTAS.map((f) => [f.id, f]));
  for (const formacion of LISTA_FORMACIONES) {
    const once = sortearOnce(formacion, "facil");
    expect(new Set(once.map((f) => f.id)).size).toBe(11);
    once.forEach((ficha, i) => {
      const { posicion } = FORMACIONES[formacion][i]!;
      expect(ficha.letra).toBe(posicion);
      expect(porId.get(ficha.id)).toMatchObject({ puesto: puestoDe(posicion), dificultad: 1 });
    });
  }
});

it("prefiere a quien todavía no ha salido", () => {
  const primero = sortearOnce("4-4-2", "mezclado").map((f) => f.id);
  const segundo = sortearOnce("4-4-2", "mezclado", { vistas: primero }).map((f) => f.id);
  expect(segundo.some((id) => primero.includes(id))).toBe(false);
});

it("vale con el apellido y sin tildes", () => {
  const de = (id: string) => {
    const f = FUTBOLISTAS.find((x) => x.id === id)!;
    return { respuesta: f.nombre, alternativas: f.alternativas };
  };
  expect(esCorrecta("modric", de("fut-luka-modric"))).toBe(true);
  expect(esCorrecta("ETO'O", de("fut-samuel-eto-o"))).toBe(true);
  expect(esCorrecta("etoo", de("fut-samuel-eto-o"))).toBe(true);
  expect(esCorrecta("el niño", de("fut-fernando-torres"))).toBe(true);
  expect(esCorrecta("iniesta", de("fut-xavi-hernandez"))).toBe(false);
});

it("rechaza listas con errores", () => {
  const [bueno] = FUTBOLISTAS;
  expect(() => leerFutbolistas([bueno, bueno])).toThrow("repetido");
  expect(() => leerFutbolistas([{ ...bueno, puesto: "líbero" }])).toThrow("no es válido");
  expect(() => leerFutbolistas([{ ...bueno, pista: `Se llama ${bueno!.nombre}.` }])).toThrow("contiene su nombre");
});
