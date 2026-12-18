import { describe, expect, it } from "vitest";
import { convertirRespuestaIA } from "./generacionJuegos";

describe("lo que escribe la IA para los juegos", () => {
  it("La Subasta: quita repetidas y necesita 15 respuestas", () => {
    const respuestas = Array.from({ length: 16 }, (_, i) => ({ respuesta: `Río ${String.fromCharCode(65 + i)}`, alternativas: [] }));
    const tema = convertirRespuestaIA("subasta", [{ tema: "Ríos", respuestas: [...respuestas, respuestas[0]] }], "Ríos", "geografía", () => "x")!;
    expect(tema).toMatchObject({ id: "x", tema: "Ríos", tematica: "geografía" });
    expect((tema as { respuestas: unknown[] }).respuestas).toHaveLength(16);
    expect(convertirRespuestaIA("subasta", [{ tema: "Ríos", respuestas: respuestas.slice(0, 5) }], "Ríos", "g", () => "x")).toBeNull();
  });

  it("Mímica: agrupa por dificultad y descarta lo que no vale", () => {
    const grupo = convertirRespuestaIA(
      "mimica",
      [{ palabra: "Nadar", dificultad: 1 }, { palabra: "nadar", dificultad: 2 }, { palabra: "", dificultad: 1 }, { palabra: "Bucear", dificultad: 3 }],
      "Deportes",
      "general",
      () => "x"
    );
    expect(grupo).toEqual({ categoria: "Deportes", tematica: "general", palabras: { "1": ["Nadar"], "3": ["Bucear"] } });
  });

  it("Cinco alturas: necesita todas las alturas y quita preguntas que dicen la respuesta", () => {
    const cartas = [1, 2, 3, 4, 5].map((altura) => ({ altura, pregunta: `¿Pregunta ${altura}?`, respuesta: `R${altura}` }));
    expect(convertirRespuestaIA("alturas", cartas, "Mi familia", "familia", () => "x")).not.toBeNull();
    const mala = [...cartas.slice(1), { altura: 1, pregunta: "¿Es París la capital?", respuesta: "París" }];
    expect(convertirRespuestaIA("alturas", mala, "Mi familia", "familia", () => "x")).toBeNull();
  });
});
