import { describe, expect, it } from "vitest";
import { CATEGORIAS_ALTURAS } from "./alturas";
import { PALABRAS_MIMICA } from "./mimica";
import {
  copiarDelJuego,
  corrigeAlJuego,
  juntarAlturas,
  juntarMimica,
  juntarSubasta,
  problemaDe,
  revisarPropios,
  type TemaGuardado
} from "./propios";
import { TEMAS_SUBASTA } from "./subasta";

const tema: TemaGuardado = {
  id: "propio-1",
  tema: "Primos de la familia",
  tematica: "familia",
  respuestas: Array.from({ length: 15 }, (_, i) => `Primo ${String.fromCharCode(65 + i)}`)
};

describe("contenidos propios", () => {
  it("usa las reglas de los archivos del juego", () => {
    expect(problemaDe("subasta", tema)).toBe("");
    expect(problemaDe("subasta", { ...tema, respuestas: ["Uno"] })).toMatch(/15 respuestas/);
    const { propios, descartados } = revisarPropios({ subasta: [tema, { ...tema, tema: "" }], mimica: [{} as never] });
    expect(propios.subasta).toHaveLength(1);
    expect(descartados).toBe(2);
  });

  it("lo propio se suma a lo del juego", () => {
    const todos = juntarSubasta([tema]);
    expect(todos).toHaveLength(TEMAS_SUBASTA.length + 1);
    expect(todos.at(-1)!.tematica).toBe("familia");
  });

  it("copiar algo del juego y guardarlo lo corrige en vez de duplicarlo", () => {
    const original = TEMAS_SUBASTA[0]!;
    const copia = copiarDelJuego("subasta", original.id)!;
    expect(problemaDe("subasta", copia)).toBe("");
    expect(corrigeAlJuego("subasta", copia)).toBe(true);
    copia.tema = "Corregido";
    const todos = juntarSubasta([copia]);
    expect(todos).toHaveLength(TEMAS_SUBASTA.length);
    expect(todos.find((t) => t.id === original.id)!.tema).toBe("Corregido");

    const categoria = PALABRAS_MIMICA[0]!.categoria;
    const grupo = copiarDelJuego("mimica", categoria)!;
    grupo.palabras = { "1": ["Saltar a la comba"] };
    expect(juntarMimica([grupo]).filter((p) => p.categoria === categoria).map((p) => p.palabra)).toEqual(["Saltar a la comba"]);

    const alturas = copiarDelJuego("alturas", CATEGORIAS_ALTURAS[0]!.categoria)!;
    expect(problemaDe("alturas", alturas)).toBe("");
    expect(juntarAlturas([alturas])).toHaveLength(CATEGORIAS_ALTURAS.length);
  });
});

describe("revisión del proceso principal", async () => {
  const { limpiarJuegos } = await import("../../electron/juegos");
  it("acepta todo lo del juego copiado como propio", () => {
    const datos = {
      subasta: TEMAS_SUBASTA.map((t) => copiarDelJuego("subasta", t.id)!),
      mimica: [...new Set(PALABRAS_MIMICA.map((p) => p.categoria))].map((c) => copiarDelJuego("mimica", c)!),
      alturas: CATEGORIAS_ALTURAS.map((c) => copiarDelJuego("alturas", c.categoria)!)
    };
    expect(limpiarJuegos(datos)).toEqual(datos);
    expect(limpiarJuegos({ subasta: [{ ...tema, respuestas: [42] }] })).toBeNull();
  });
});

describe("escribir a mano", async () => {
  const p = await import("./propios");
  it("respuestas, palabras y cartas van y vuelven igual", () => {
    const respuestas = ["Pinocho", ["Blancanieves y los siete enanitos", "Blancanieves"]];
    expect(p.textoARespuestas(p.respuestasATexto(respuestas))).toEqual(respuestas);
    expect(p.textoAPalabras(" Perro \n\nGato")).toEqual(["Perro", "Gato"]);
    const cartas: [string, string][] = [["¿Cuánto es 2 | 2?", "Cuatro"]];
    expect(p.textoACartas(p.cartasATexto(cartas))).toEqual([["¿Cuánto es 2 | 2?", "Cuatro"]]);
  });

  it("lo importado sustituye a lo que tiene la misma clave", () => {
    const lista = p.anadirPropios([tema], [{ ...tema, tema: "Nuevo" }, { ...tema, id: "otro" }], "subasta");
    expect(lista.map((t) => [t.id, t.tema])).toEqual([["propio-1", "Nuevo"], ["otro", tema.tema]]);
  });
});
