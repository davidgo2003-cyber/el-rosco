import { describe, expect, it } from "vitest";
import { ABECEDARIO, cifrar, limpiar, patronDe, sirveParaEnigma, TIPOS_POR_NIVEL } from "./enigma";

/** Azar fijo, para que los tests no dependan de la suerte. */
const azar = () => {
  let semilla = 7;
  return () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
};

describe("Enigma: cifrados", () => {
  it("limpia tildes y signos pero conserva la Ñ", () => {
    expect(limpiar("  Árbol  de  Navidad ")).toBe("ARBOL DE NAVIDAD");
    expect(limpiar("Muñeca")).toBe("MUÑECA");
    expect(limpiar("Pingüino")).toBe("PINGUINO");
    expect(limpiar("R2-D2")).toBeNull();
    expect(sirveParaEnigma("Sol")).toBe(false);
    expect(sirveParaEnigma("Árbol de Navidad")).toBe(false);
    expect(sirveParaEnigma("Castaña")).toBe(true);
  });

  it("al revés, con números y desordenada", () => {
    expect(cifrar("Hola mundo", "reves").cifrado.map((p) => p.join(""))).toEqual(["ODNUM", "ALOH"]);
    expect(cifrar("Año", "numeros").cifrado).toEqual([["1", "15", "16"]]);
    const mezcla = cifrar("Castaña", "desordenada", azar()).cifrado[0]!;
    expect(mezcla.join("")).not.toBe("CASTAÑA");
    expect([...mezcla].sort()).toEqual([..."CASTAÑA"].sort());
  });

  it("el César da la vuelta al abecedario con la Ñ", () => {
    const enigma = cifrar("Zorro", "cesar", () => 0);
    expect(enigma.cifrado[0]!.join("")).toBe("APSSP");
    expect(enigma.clave).toContain("1 puesto");
    expect(ABECEDARIO).toHaveLength(27);
  });

  it("con símbolos, cada letra tiene siempre el mismo y se sabe la mitad", () => {
    const enigma = cifrar("Banana", "simbolos", azar());
    const [b, a, n] = enigma.cifrado[0]!;
    expect(enigma.cifrado[0]).toEqual([b, a, n, a, n, a]);
    expect(new Set([b, a, n]).size).toBe(3);
    expect(enigma.leyenda).toHaveLength(2);
  });

  it("el patrón enseña solo la primera y la última letra", () => {
    expect(patronDe("PAPA NOEL")).toEqual([["P", "", "", "A"], ["N", "", "", "L"]]);
  });

  it("todos los tipos de cada nivel cifran", () => {
    for (const tipos of Object.values(TIPOS_POR_NIVEL)) {
      for (const tipo of tipos) expect(cifrar("Turrón", tipo).solucion).toBe("TURRON");
    }
  });
});
