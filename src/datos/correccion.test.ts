import { describe, expect, it } from "vitest";
import { BANCO_LOCAL } from "./banco";
import { esCorrecta } from "./correccion";

const con = (respuesta: string, ...alternativas: string[]) => ({ respuesta, alternativas });

describe("corrección de respuestas escritas", () => {
  it("no tiene en cuenta tildes, mayúsculas, espacios, signos ni el artículo", () => {
    for (const texto of ["Murciélago", "murcielago", "  MURCIÉLAGO ", "el murciélago", "Un  murcielago.", "¡murciélago!"]) {
      expect(esCorrecta(texto, con("Murciélago")), texto).toBe(true);
    }
    expect(esCorrecta("cigueña", con("Cigüeña"))).toBe(true);
  });

  it("acepta las alternativas", () => {
    expect(esCorrecta("un rayo", con("Relámpago", "Rayo"))).toBe(true);
  });

  it("no acepta faltas, respuestas a medias ni vacías", () => {
    for (const texto of ["murcielgo", "murciélagos", "murcie", "", "  ", "el", "la", "?"]) {
      expect(esCorrecta(texto, con("Murciélago")), texto).toBe(false);
    }
    expect(esCorrecta("arana", con("Araña"))).toBe(false);
  });

  it("un artículo solo no se queda vacío ni recorta otras palabras", () => {
    expect(esCorrecta("una", con("Uña"))).toBe(false);
    expect(esCorrecta("laberinto", con("Laberinto"))).toBe(true);
    expect(esCorrecta("berinto", con("Laberinto"))).toBe(false);
    expect(esCorrecta("unicornio", con("Unicornio"))).toBe(true);
  });

  it("da por buena la respuesta de cada pregunta del banco, y ninguna de las demás de su letra", () => {
    for (const pregunta of BANCO_LOCAL) {
      expect(esCorrecta(pregunta.respuesta.toUpperCase(), pregunta), pregunta.id).toBe(true);
      const otras = BANCO_LOCAL.filter((p) => p.letra === pregunta.letra && p !== pregunta);
      expect(otras.some((p) => esCorrecta(p.respuesta, pregunta)), pregunta.id).toBe(false);
    }
  });
});
