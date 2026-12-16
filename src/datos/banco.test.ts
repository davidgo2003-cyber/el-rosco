import { describe, expect, it } from "vitest";
import {
  BANCO_LOCAL,
  filtrarPreguntas,
  leerPreguntas,
  letrasCubiertas,
  listarTematicas,
  NIVELES,
  sortearRosco,
  type Nivel
} from "./banco";
import { LETRAS } from "./letras";
import type { Pregunta } from "./pregunta";
import { cumpleLetra, normalizar, problemasDe } from "./validacion";

const GENERAL = BANCO_LOCAL.filter((p) => p.tematica === "general");

const VALIDA: Pregunta = {
  id: "prueba",
  letra: "A",
  tipo: "empieza",
  definicion: "Mueble con puertas para guardar la ropa.",
  respuesta: "Armario",
  alternativas: [],
  dificultad: 1,
  tematica: "general"
};

describe("validación", () => {
  it("quita tildes y diéresis, pero respeta la ñ", () => {
    expect(normalizar(" CIGÜEÑA ")).toBe("cigueña");
    expect(normalizar("Camión")).toBe("camion");
    expect(cumpleLetra("Ática", "A", "empieza")).toBe(true);
    expect(cumpleLetra("Nube", "Ñ", "contiene")).toBe(false);
    expect(cumpleLetra("Araña", "N", "contiene")).toBe(false);
    expect(cumpleLetra("Payaso", "Y", "contiene")).toBe(true);
    expect(cumpleLetra("Payaso", "Y", "empieza")).toBe(false);
  });

  it("acepta una pregunta correcta y detecta cada error", () => {
    expect(problemasDe(VALIDA)).toEqual([]);
    const errores: Partial<Record<keyof Pregunta, unknown>>[] = [
      { definicion: " " },
      { letra: "K" },
      { tipo: "otro" },
      { dificultad: 4 },
      { alternativas: "Ropero" },
      { alternativas: ["Ropero"] },
      { respuesta: "Ropero" },
      { definicion: "Un ARMARIO es un mueble." },
      { definicion: "x".repeat(111) },
      { respuesta: "A".repeat(41) },
      { tematica: "x".repeat(31) }
    ];
    for (const error of errores) expect(problemasDe({ ...VALIDA, ...error }), JSON.stringify(error)).not.toEqual([]);
    expect(problemasDe(null)).not.toEqual([]);
  });

  it("solo cuenta la respuesta en la definición si es una palabra entera", () => {
    const uva = { ...VALIDA, letra: "U", respuesta: "Uva", definicion: "Crece en zonas de mucha lluvia o uvazo." };
    expect(problemasDe(uva)).toEqual([]);
  });

  it("rechaza un banco con ids repetidos o que no es una lista", () => {
    expect(() => leerPreguntas([VALIDA, VALIDA])).toThrow("repetido");
    expect(() => leerPreguntas({})).toThrow(TypeError);
  });
});

describe("banco local", () => {
  it("tiene al menos 2 preguntas por letra en cada temática y nivel", () => {
    for (const tematica of listarTematicas(BANCO_LOCAL)) {
      for (const nivel of Object.keys(NIVELES) as Nivel[]) {
        const filtradas = filtrarPreguntas(BANCO_LOCAL, { tematica, nivel });
        for (const letra of LETRAS) {
          const cuantas = filtradas.filter((p) => p.letra === letra).length;
          expect(cuantas, `${tematica}, ${nivel}, ${letra}`).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it("General tiene 10 preguntas por letra", () => {
    for (const letra of LETRAS) {
      expect(GENERAL.filter((p) => p.letra === letra), letra).toHaveLength(10);
    }
  });

  it("Navidad tiene 4 preguntas por letra, así que no necesita las de General", () => {
    for (const letra of LETRAS) {
      expect(BANCO_LOCAL.filter((p) => p.tematica === "navidad" && p.letra === letra), letra).toHaveLength(4);
    }
  });

  it("filtra por nivel y por temática", () => {
    const faciles = filtrarPreguntas(BANCO_LOCAL, { tematica: "general", nivel: "facil" });
    expect(faciles.every((p) => p.dificultad === 1)).toBe(true);
    expect(filtrarPreguntas(BANCO_LOCAL, { tematica: "otra", nivel: "facil" })).toEqual([]);
  });

  it("no repite respuestas y las definiciones caben en el centro del rosco", () => {
    const respuestas = BANCO_LOCAL.map((p) => normalizar(p.respuesta));
    expect(new Set(respuestas).size).toBe(respuestas.length);
    for (const p of BANCO_LOCAL) expect(p.definicion.length, p.id).toBeLessThanOrEqual(110);
  });
});

describe("sorteo", () => {
  it("saca una pregunta por letra y en orden", () => {
    for (const azar of [() => 0, () => 0.999999, Math.random]) {
      expect(sortearRosco([BANCO_LOCAL], [], azar).map((p) => p.letra)).toEqual([...LETRAS]);
    }
  });

  it("no repite las de la partida anterior si hay otras", () => {
    const vistas: string[] = [];
    for (let i = 0; i < 10; i++) vistas.push(...sortearRosco([GENERAL], vistas).map((p) => p.id));
    expect(new Set(vistas).size).toBe(GENERAL.length);
  });

  it("si ya han salido todas, elige entre las más antiguas", () => {
    const deLaA = GENERAL.filter((p) => p.letra === "A").map((p) => p.id);
    const vistas = [...deLaA, ...GENERAL.filter((p) => p.letra !== "A").map((p) => p.id)];
    for (let i = 0; i < 40; i++) {
      expect(deLaA.slice(0, 5)).toContain(sortearRosco([GENERAL], vistas)[0]!.id);
    }
  });

  it("usa el primer grupo que tiene la letra, aunque ya haya salido", () => {
    expect(sortearRosco([[], [VALIDA], BANCO_LOCAL], ["prueba"])[0]).toBe(VALIDA);
    expect(letrasCubiertas([VALIDA], "general")).toBe(1);
  });

  it("avisa si falta una letra", () => {
    expect(() => sortearRosco([[VALIDA]])).toThrow("letra B");
  });
});
