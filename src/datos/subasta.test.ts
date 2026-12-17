import { describe, expect, it } from "vitest";
import {
  buscarRespuesta,
  leerTemas,
  MIN_RESPUESTAS,
  sortearTema,
  TEMAS_SUBASTA,
  tematicasSubasta,
  type TemaSubasta
} from "./subasta";

const tema = (id: string, tematica = "general"): TemaSubasta => ({
  id,
  tema: id,
  tematica,
  respuestas: Array.from({ length: MIN_RESPUESTAS }, (_, i) => ({ respuesta: `r${i}`, alternativas: [] }))
});

describe("temas de La Subasta", () => {
  it("hay al menos 40, con ids distintos, y todos pasan la revisión", () => {
    expect(TEMAS_SUBASTA.length).toBeGreaterThanOrEqual(40);
    expect(new Set(TEMAS_SUBASTA.map((t) => t.id)).size).toBe(TEMAS_SUBASTA.length);
    for (const t of TEMAS_SUBASTA) expect(t.respuestas.length).toBeGreaterThanOrEqual(MIN_RESPUESTAS);
  });

  it("hay temas de General y de Navidad, con General la primera", () => {
    expect(tematicasSubasta()).toEqual(["general", "navidad"]);
  });

  it("rechaza temas cortos, respuestas repetidas e ids repetidos", () => {
    const respuestas = Array.from({ length: MIN_RESPUESTAS }, (_, i) => `r${i}`);
    const base = { id: "a", tema: "A", tematica: "general", respuestas };
    expect(() => leerTemas([base])).not.toThrow();
    expect(() => leerTemas([{ ...base, respuestas: respuestas.slice(1) }])).toThrow(/al menos/);
    expect(() => leerTemas([{ ...base, respuestas: [...respuestas, "R0"] }])).toThrow(/repetida/);
    expect(() => leerTemas([{ ...base, respuestas: [...respuestas, ["otra", "r3"]] }])).toThrow(/repetida/);
    expect(() => leerTemas([base, base])).toThrow(/id/);
    expect(() => leerTemas([{ ...base, respuestas: [...respuestas, ""] }])).toThrow(/vacía/);
  });

  it("reconoce lo que se escribe sin tildes, mayúsculas ni artículo, y con sus alternativas", () => {
    const disney = TEMAS_SUBASTA.find((t) => t.id === "su-001")!;
    expect(buscarRespuesta(disney, "rey leon")?.respuesta).toBe("El rey león");
    expect(buscarRespuesta(disney, "Alicia")?.respuesta).toBe("Alicia en el país de las maravillas");
    expect(buscarRespuesta(disney, "Shrek")).toBeNull();
  });

  it("sortea primero de la temática y sin repetir en la partida", () => {
    const temas = [tema("g1"), tema("g2"), tema("n1", "navidad")];
    expect(sortearTema(temas, "navidad").id).toBe("n1");
    expect(sortearTema(temas, "navidad", ["n1"], [], () => 0).id).toBe("g1");
    expect(sortearTema(temas, "general", ["g1"], [], () => 0).id).toBe("g2");
  });

  it("prefiere los que no han salido en otras partidas, y si salieron todos, repite", () => {
    const temas = [tema("g1"), tema("g2"), tema("g3")];
    expect(sortearTema(temas, "general", [], ["g1", "g3"], () => 0.99).id).toBe("g2");
    expect(() => sortearTema(temas, "general", ["g1", "g2", "g3"], ["g1", "g2", "g3"])).not.toThrow();
  });
});
