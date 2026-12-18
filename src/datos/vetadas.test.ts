import { describe, expect, it } from "vitest";
import { barajarPrecios, leerApuesta, leerPrecios, OBJETOS_PRECIO, tematicasPrecios } from "./precios";
import { barajarVetadas, leerVetadas, TARJETAS_VETADAS, tematicasVetadas } from "./vetadas";

describe("tarjetas de Palabras vetadas", () => {
  it("las del juego valen y hay de General y de Navidad en los tres niveles", () => {
    expect(tematicasVetadas()).toEqual(["general", "navidad"]);
    for (const tematica of ["general", "navidad"]) {
      for (const d of [1, 2, 3]) expect(TARJETAS_VETADAS.filter((t) => t.tematica === tematica && t.dificultad === d).length).toBeGreaterThanOrEqual(3);
    }
  });

  it("rechaza una palabra que se veta a sí misma o con pocas vetadas", () => {
    const grupo = (tarjeta: object) => [{ categoria: "X", tematica: "general", tarjetas: [tarjeta] }];
    expect(() => leerVetadas(grupo({ palabra: "Sol", vetadas: ["sol", "Luz", "Día"], dificultad: 1 }))).toThrow(/sí misma/);
    expect(() => leerVetadas(grupo({ palabra: "Sol", vetadas: ["Luz", "Día"], dificultad: 1 }))).toThrow(/de 3 a 5/);
  });

  it("baraja primero las de la temática que no han salido", () => {
    const vista = TARJETAS_VETADAS.find((t) => t.tematica === "navidad")!;
    const orden = barajarVetadas(TARJETAS_VETADAS, { tematica: "navidad", nivel: "mezclado" }, [vista.id]);
    expect(orden[0]!.tematica).toBe("navidad");
    expect(orden.at(-1)!.id).toBe(vista.id);
  });
});

describe("cartas de Sin pasarse", () => {
  it("los del juego valen", () => {
    expect(OBJETOS_PRECIO.length).toBeGreaterThanOrEqual(30);
    expect(tematicasPrecios()).toEqual(["general", "navidad"]);
  });

  it("la cifra es un entero, con unidad o sin ella", () => {
    expect(() => leerPrecios([{ categoria: "X", tematica: "general", objetos: [{ objeto: "Pan", cifra: 1.5, unidad: "€" }] }])).toThrow(/entero/);
    const [ano] = leerPrecios([{ categoria: "X", tematica: "general", objetos: [{ objeto: "Colón", cifra: 1492 }] }]);
    expect(ano).toMatchObject({ cifra: 1492, unidad: "" });
    // Hay cartas que no son precios
    expect(OBJETOS_PRECIO.some((o) => o.unidad !== "€")).toBe(true);
  });

  it("lee lo que se escribe al apostar", () => {
    expect(leerApuesta("1.250")).toBe(1250);
    expect(leerApuesta(" 1250 € ")).toBe(1250);
    expect(leerApuesta("1250,00")).toBe(1250);
    expect(leerApuesta("206 huesos")).toBe(206);
    expect(leerApuesta("384.400 km")).toBe(384400);
    expect(leerApuesta("1a2")).toBeNull();
    expect(leerApuesta("mucho")).toBeNull();
    expect(leerApuesta("")).toBeNull();
  });

  it("baraja primero los de la temática y deja los vistos al final", () => {
    const visto = OBJETOS_PRECIO[0]!;
    const orden = barajarPrecios(OBJETOS_PRECIO, "navidad", [visto.id]);
    expect(orden[0]!.tematica).toBe("navidad");
    expect(orden.at(-1)!.id).toBe(visto.id);
  });
});
