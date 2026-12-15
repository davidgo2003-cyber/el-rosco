import { expect, it } from "vitest";
import { BANCO_LOCAL } from "./banco";
import { costeDe, generarRosco, type PeticionIA, type RespuestaIA } from "./generacion";
import { LETRAS } from "./letras";
import { problemasDe } from "./validacion";

// Respuestas buenas para cualquier letra, sacadas del banco
const buena = (letra: string, n = 0) => {
  const { id: _id, tematica: _t, ...resto } = BANCO_LOCAL.filter((p) => p.letra === letra)[n]!;
  return resto;
};
const uso = { entrada: 1000, salida: 2000 };
const encargo = { tematica: "Cine", edad: "todos", nivel: "mezclado", existentes: [] } as const;

function simular(...turnos: ((p: PeticionIA) => unknown[] | RespuestaIA)[]) {
  const peticiones: PeticionIA[] = [];
  let n = 0;
  return {
    peticiones,
    pedir: async (p: PeticionIA): Promise<RespuestaIA> => {
      peticiones.push(p);
      const r = turnos[Math.min(peticiones.length, turnos.length) - 1]!(p);
      return Array.isArray(r) ? { bien: true, preguntas: r, uso } : r;
    },
    nuevoId: () => `ia-${++n}`
  };
}

it("con todo bien, hace una sola petición y pone la temática y el id", async () => {
  const s = simular((p) => p.letras.map((l) => buena(l)));
  const r = await generarRosco(encargo, s.pedir, s.nuevoId);
  expect(s.peticiones).toHaveLength(1);
  expect(r.preguntas.map((p) => p.letra)).toEqual([...LETRAS]);
  expect(r.preguntas.every((p) => p.tematica === "Cine" && p.id.startsWith("ia-"))).toBe(true);
  expect(r.preguntas.flatMap(problemasDe)).toEqual([]);
  expect(r).toMatchObject({ faltan: [], error: null, uso });
});

it("vuelve a pedir solo las letras que fallan y explica por qué", async () => {
  const s = simular(
    (p) =>
      p.letras.map((l) =>
        l === "B" ? { ...buena("B"), respuesta: "Zapato" } : l === "C" ? { ...buena("C"), definicion: "x".repeat(111) } : buena(l)
      ),
    (p) => p.letras.map((l) => buena(l, 1))
  );
  const r = await generarRosco(encargo, s.pedir, s.nuevoId);
  expect(s.peticiones[1]!.letras).toEqual(["B", "C"]);
  expect(s.peticiones[1]!.correcciones).toHaveLength(2);
  expect(s.peticiones[1]!.correcciones[0]).toContain("Zapato");
  expect(s.peticiones[1]!.evitar).toContain(buena("A").respuesta);
  expect(r.faltan).toEqual([]);
  expect(r.uso.salida).toBe(4000);
});

it("no repite respuestas de la temática ni entre letras, y se rinde a la tercera", async () => {
  const s = simular((p) => p.letras.map((l) => buena(l)));
  const r = await generarRosco({ ...encargo, existentes: [BANCO_LOCAL[0]!] }, s.pedir, s.nuevoId);
  expect(s.peticiones).toHaveLength(3);
  expect(r.faltan).toEqual(["A"]);
  expect(r.preguntas).toHaveLength(24);
  expect(r.error).toBeNull();
});

it("conserva lo conseguido si falla a medias", async () => {
  const s = simular(
    (p) => p.letras.slice(0, 10).map((l) => buena(l)),
    () => ({ bien: false, error: "conexion" })
  );
  const r = await generarRosco(encargo, s.pedir, s.nuevoId);
  expect(r.preguntas).toHaveLength(10);
  expect(r.error).toBe("conexion");
});

it("aguanta datos raros, quita las alternativas malas y respeta el nivel", async () => {
  const s = simular((p) => [
    null,
    7,
    { letra: "K", respuesta: "Kiwi" },
    { letra: "A" },
    ...p.letras.map((l) => ({ ...buena(l), dificultad: 9, alternativas: ["", "%%", 3, buena(l).respuesta] }))
  ]);
  const r = await generarRosco({ ...encargo, nivel: "facil" }, s.pedir, s.nuevoId);
  expect(r.preguntas).toHaveLength(25);
  expect(r.preguntas.every((p) => p.dificultad === 1 && p.alternativas.length === 0)).toBe(true);
});

it("calcula el coste aproximado", () => {
  expect(costeDe({ entrada: 1_000_000, salida: 1_000_000 })).toBe(24);
});
