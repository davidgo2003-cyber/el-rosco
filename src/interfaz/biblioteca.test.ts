// @ts-expect-error: los tests corren en Node, pero el proyecto no incluye sus tipos
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
// @ts-expect-error
import { tmpdir } from "node:os";
// @ts-expect-error
import { join } from "node:path";
import { get } from "svelte/store";
import { afterEach, beforeEach, expect, it } from "vitest";
import { crearAlmacen } from "../../electron/almacen";
import { limpiarColeccion } from "../../electron/preguntas";
import { BANCO_LOCAL } from "../datos/banco";
import { guardarPregunta, ocultar, type Coleccion } from "../datos/coleccion";
import { crearBiblioteca } from "./biblioteca";

const MIA = { ...BANCO_LOCAL[0]!, id: "mia", tematica: "familia" };
let carpeta: string;
let ruta: string;

beforeEach(async () => {
  carpeta = await mkdtemp(join(tmpdir(), "rosco-"));
  ruta = join(carpeta, "preguntas.json");
});
afterEach(() => rm(carpeta, { recursive: true }));

// Con el almacén de verdad: es lo mismo que hace la app, sin el paso por IPC
async function abrir() {
  const almacen = crearAlmacen(ruta, limpiarColeccion);
  const b = crearBiblioteca(BANCO_LOCAL, { leerPreguntas: almacen.leer, guardarPreguntas: almacen.guardar });
  await b.cargar();
  return b;
}
const anadir = (id: string) => (c: Coleccion) => guardarPregunta(BANCO_LOCAL, c, { ...MIA, id });

it("conserva los cambios al volver a abrir", async () => {
  const b = await abrir();
  expect(get(b.banco)).toHaveLength(BANCO_LOCAL.length);
  expect(await Promise.all([b.cambiar(anadir("a")), b.cambiar(anadir("b"))])).toEqual([true, true]);
  await b.cambiar((c) => ocultar(c, BANCO_LOCAL[0]!.id));
  const otra = await abrir();
  expect(get(otra.banco)).toHaveLength(BANCO_LOCAL.length + 1);
  expect(get(otra.banco)).toEqual(get(b.banco));
  expect(get(otra.aviso)).toBe("");
});

it("si el archivo se daña, recupera la copia anterior y aparta el dañado", async () => {
  const b = await abrir();
  await b.cambiar(anadir("a"));
  await b.cambiar(anadir("b"));
  await writeFile(ruta, "{ roto");
  const otra = await abrir();
  expect(get(otra.banco)).toHaveLength(BANCO_LOCAL.length + 1);
  expect(get(otra.aviso)).toContain("recuperado");
  expect(await readFile(`${ruta}.danado`, "utf8")).toBe("{ roto");
});

it("si no se puede guardar, no cambia nada", async () => {
  const b = crearBiblioteca(BANCO_LOCAL, {
    leerPreguntas: async () => ({ estado: "bien", datos: null }),
    guardarPreguntas: async () => false
  });
  expect(await b.cambiar(anadir("a"))).toBe(false);
  expect(get(b.banco)).toHaveLength(BANCO_LOCAL.length);
});

it("si no se puede leer, no sobrescribe el archivo", async () => {
  let guardados = 0;
  const b = crearBiblioteca(BANCO_LOCAL, {
    leerPreguntas: async () => ({ estado: "ilegible", datos: null }),
    guardarPreguntas: async () => (guardados++, true)
  });
  await b.cargar();
  expect(await b.cambiar(anadir("a"))).toBe(false);
  expect(guardados).toBe(0);
});

it("el proceso principal rechaza datos que no son una colección", async () => {
  const almacen = crearAlmacen(ruta, limpiarColeccion);
  const vacia = { propias: [], corregidas: [], ocultas: [] };
  for (const dato of [null, {}, { ...vacia, propias: [{ ...MIA, letra: "AB" }] }, { ...vacia, ocultas: [1] }]) {
    expect(await almacen.guardar(dato)).toBe(false);
  }
  await almacen.guardar({ ...vacia, propias: [{ ...MIA, raro: 1 }], otro: 1 });
  expect(await readFile(ruta, "utf8")).not.toMatch(/raro|otro/);
});
