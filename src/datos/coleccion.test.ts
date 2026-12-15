import { describe, expect, it } from "vitest";
import {
  analizarImportacion,
  borrarPropia,
  COLECCION_VACIA,
  combinar,
  guardarPregunta,
  listarFichas,
  mostrar,
  ocultar,
  restaurar,
  unificarTematica
} from "./coleccion";
import type { Pregunta } from "./pregunta";

const crear = (id: string, respuesta: string, extra: Partial<Pregunta> = {}): Pregunta => ({
  id,
  letra: "A",
  tipo: "empieza",
  definicion: `Definición de ${id}.`,
  respuesta,
  alternativas: [],
  dificultad: 1,
  tematica: "general",
  ...extra
});
const BASE = [crear("b1", "Abeja"), crear("b2", "Ancla")];

describe("colección de preguntas", () => {
  it("crea, cambia y borra las propias", () => {
    let c = guardarPregunta(BASE, COLECCION_VACIA, crear("p1", "Abuela"));
    c = guardarPregunta(BASE, c, crear("p1", "Abuelo"));
    expect(combinar(BASE, c).map((p) => p.respuesta)).toEqual(["Abuelo", "Abeja", "Ancla"]);
    expect(combinar(BASE, borrarPropia(c, "p1"))).toEqual(BASE);
  });

  it("corrige las del juego sin tocarlas y permite volver a la original", () => {
    const c = guardarPregunta(BASE, COLECCION_VACIA, crear("b1", "Avispa"));
    expect(combinar(BASE, c).map((p) => p.respuesta)).toEqual(["Avispa", "Ancla"]);
    expect(BASE[0]!.respuesta).toBe("Abeja");
    expect(combinar(BASE, restaurar(c, "b1"))).toEqual(BASE);
  });

  it("las ocultas no se juegan, pero siguen en el editor", () => {
    const c = ocultar(ocultar(COLECCION_VACIA, "b1"), "b1");
    expect(c.ocultas).toEqual(["b1"]);
    expect(combinar(BASE, c).map((p) => p.id)).toEqual(["b2"]);
    expect(listarFichas(BASE, c).map((f) => f.origen)).toEqual(["oculta", "juego"]);
    expect(combinar(BASE, mostrar(c, "b1"))).toEqual(BASE);
  });

  it("junta temáticas que solo cambian en mayúsculas o tildes", () => {
    expect(unificarTematica("  MÚSICA ", ["Musica"])).toBe("Musica");
    expect(unificarTematica("Cine   y series", ["general"])).toBe("Cine y series");
  });
});

describe("importación", () => {
  let n = 0;
  const analizar = (datos: unknown) => analizarImportacion(datos, BASE, () => `nuevo-${++n}`);

  it("separa válidas, repetidas y erróneas", () => {
    const copia = crear("y", "Aro", { definicion: "Definición de x." });
    const r = analizar({ preguntas: [crear("x", "Aro"), copia, BASE[0], crear("z", "Barco"), 7] })!;
    expect(r.validas.map((p) => p.id)).toEqual(["x"]);
    expect(r.repetidas).toBe(2);
    expect(r.erroneas.map((e) => e.numero)).toEqual([4, 5]);
  });

  it("cambia los ids que ya existen, unifica la temática y descarta campos desconocidos", () => {
    const r = analizar([{ ...crear("b1", " Aro ", { tematica: "GENERAL" }), extra: 1 }])!;
    expect(r.validas[0]!.id).toMatch(/^nuevo-/);
    expect(r.validas[0]).toMatchObject({ respuesta: "Aro", tematica: "general" });
    expect(r.validas[0]).not.toHaveProperty("extra");
  });

  it("rechaza lo que no es una lista", () => {
    for (const dato of [null, {}, "hola", { preguntas: 3 }]) expect(analizar(dato)).toBeNull();
  });
});
