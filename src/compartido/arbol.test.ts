import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { BANCO_LOCAL } from "../datos/banco";
import { opcionesPara, sortearReto } from "../datos/retos";
import { normalizar } from "../datos/validacion";
import { arbolInicial, reducirArbol, type AccionArbol, type Reto } from "../motor/arbol";
import { crearMotorDe } from "../motor/motor";
import { crearVistaArbol, type Tarjeta, taparLetras } from "./arbol";

const EQUIPOS = [
  { nombre: "Los primos", cara: { color: "azul", avatar: "oso" } },
  { nombre: "Los tíos", cara: { color: "rosa", avatar: "zorro" } }
] as const;
const FILTRO = { tematica: "navidad", nivel: "mezclado" } as const;

describe("el árbol en la pantalla grande", () => {
  function partida(reto: Reto) {
    const pregunta = sortearReto(BANCO_LOCAL, reto, FILTRO);
    const tarjeta: Tarjeta = { pregunta, opciones: reto === "opciones" ? opcionesPara(pregunta, BANCO_LOCAL) : null };
    const motor = crearMotorDe({ ...arbolInicial(), adornos: [3, 3] }, reducirArbol, () => 0);
    const ver = () => crearVistaArbol(motor.obtenerEstado(), EQUIPOS, tarjeta, "navidad");
    const jugar = (...acciones: AccionArbol[]) => acciones.forEach(motor.enviar);
    jugar({ tipo: "configurar", equipos: 2, meta: 10, duracionMs: 30_000 }, { tipo: "empezar" });
    return { pregunta, ver, jugar };
  }

  it.each(["definicion", "letras"] as const)("en %s no salen la definición ni la respuesta hasta el resultado", (reto) => {
    const { pregunta, ver, jugar } = partida(reto);
    const sinSecretos = () => {
      const limpia = limpiarVista(ver());
      expect(limpia).toEqual(ver());
      expect(JSON.stringify(limpia)).not.toContain(pregunta.definicion);
      expect(normalizar(JSON.stringify(limpia))).not.toContain(`"${normalizar(pregunta.respuesta)}"`);
    };
    sinSecretos();
    jugar({ tipo: "elegir", reto });
    sinSecretos();
    jugar({ tipo: "pista" }, { tipo: "pista" });
    sinSecretos();
    jugar({ tipo: "fallo" });
    sinSecretos();
    jugar({ tipo: "corregir" });
    sinSecretos();
    jugar({ tipo: "reanudar" }, { tipo: "acierto" });
    expect(limpiarVista(ver())).toEqual(ver());
    expect(ver().ultima?.respuesta).toBe(pregunta.respuesta);
  });

  it("con tres opciones se ven las tres, sin decir cuál es", () => {
    const { pregunta, ver, jugar } = partida("opciones");
    jugar({ tipo: "elegir", reto: "opciones" });
    expect(ver()).toMatchObject({ pista: null, ultima: null });
    expect(ver().opciones).toHaveLength(3);
    expect(ver().opciones).toContain(pregunta.respuesta);
    expect(limpiarVista(ver())).toEqual(ver());
  });

  it("no deja pasar una respuesta a destiempo ni vistas mal formadas", () => {
    const { ver, jugar } = partida("definicion");
    jugar({ tipo: "elegir", reto: "definicion" });
    const buena = ver();
    const ultima = { equipo: 0, acierto: true, adornos: 2, respuesta: "Turrón", definicion: "Dulce" };
    expect(limpiarVista({ ...buena, ultima, respuesta: "Turrón" })).toEqual(buena);
    const errores = [
      { equipos: [] },
      { equipos: [null, null] },
      { equipos: buena.equipos.map((e) => ({ ...e, cara: null })) },
      { turno: 2 },
      { paso: "otro" },
      { reto: "otro" },
      { opciones: ["una"] },
      { segundos: -1 },
      { tapada: 3 },
      { ganadores: [5] },
      { ultima: "todo" },
      { pista: { letra: "Turrón", tipo: "empieza" } }
    ];
    for (const error of errores) expect(limpiarVista({ ...buena, ...error }), JSON.stringify(error)).toBeNull();
  });
});

describe("las preguntas del árbol", () => {
  it("no repite en una partida larga y la dificultad va con el premio", () => {
    const usadas: string[] = [];
    for (let i = 0; i < 60; i++) {
      const reto = (["opciones", "definicion", "letras", "estrella"] as const)[i % 4]!;
      const { id, dificultad } = sortearReto(BANCO_LOCAL, reto, FILTRO, usadas);
      expect(usadas).not.toContain(id);
      expect(dificultad === 3).toBe(i % 4 > 1);
      usadas.push(id);
    }
  });

  it("primero gasta la temática, después General y solo al final repite", () => {
    const navidad = BANCO_LOCAL.filter((p) => p.tematica === "navidad").map((p) => p.id);
    expect(sortearReto(BANCO_LOCAL, "letras", FILTRO, [], [navidad[0]!]).tematica).toBe("navidad");
    expect(sortearReto(BANCO_LOCAL, "letras", FILTRO, [], navidad).tematica).toBe("general");
    expect(sortearReto(BANCO_LOCAL, "letras", FILTRO, [], BANCO_LOCAL.map((p) => p.id)).dificultad).toBe(3);
  });

  it("las tres opciones son distintas y solo una es buena", () => {
    for (const pregunta of BANCO_LOCAL.filter((_p, i) => i % 9 === 0)) {
      const opciones = opcionesPara(pregunta, BANCO_LOCAL);
      expect(new Set(opciones.map(normalizar)).size).toBe(3);
      const validas = [pregunta.respuesta, ...pregunta.alternativas].map(normalizar);
      expect(opciones.filter((o) => validas.includes(normalizar(o)))).toEqual([pregunta.respuesta]);
    }
  });

  it("destapa las letras poco a poco y deja ver los espacios", () => {
    expect(taparLetras("Papá Noel", 0)).toBe("____ ____");
    expect(taparLetras("Papá Noel", 1)).toBe("P__Á __E_");
    expect(taparLetras("Papá Noel", 2)).toBe("P_PÁ _OE_");
  });

  it("nunca destapa una respuesta entera", () => {
    for (const { respuesta } of BANCO_LOCAL) expect(taparLetras(respuesta, 2), respuesta).toContain("_");
  });
});
