import { expect, it } from "vitest";
import { limpiarFutbolistas, PUESTOS as PUESTOS_ELECTRON } from "../../electron/futbolistas";
import { FORMACIONES, LISTA_FORMACIONES, PUESTOS } from "./formaciones";
import { FUTBOLISTAS, problemasDeFutbolista, sortearOnce } from "./futbol";
import type { RespuestaIA } from "./generacion";
import { generarOnce, PLANTILLA, type PeticionFutbolIA } from "./generacionFutbol";
import { cuantosFaltan, delTema, esElMismo, guardarTema, temasDe, type FutbolistaPropio } from "./plantilla";

const uso = { entrada: 1000, salida: 2000 };
const encargo = { tema: "Inventados", nivel: "mezclado", existentes: [] } as const;
let n = 0;
const inventado = (puesto: string, cambios = {}) => {
  const letras = [...String(++n)].map((c) => "abcdefghij"[Number(c)]).join("");
  return { puesto, nombre: `Fulano ${letras}ez`, alternativas: [], pista: "Marcó un gol en una final.", dificultad: 2, ...cambios };
};

function simular(...turnos: ((p: PeticionFutbolIA) => unknown[] | RespuestaIA)[]) {
  const peticiones: PeticionFutbolIA[] = [];
  let id = 0;
  return {
    peticiones,
    pedir: async (p: PeticionFutbolIA): Promise<RespuestaIA> => {
      peticiones.push(p);
      const r = turnos[Math.min(peticiones.length, turnos.length) - 1]!(p);
      return Array.isArray(r) ? { bien: true, lista: r, uso } : r;
    },
    nuevoId: () => `ia-${++id}`
  };
}

it("la plantilla que se pide vale para todas las formaciones", () => {
  const plantilla = PLANTILLA.map((puesto) => ({ ...FUTBOLISTAS[0]!, puesto }));
  for (const formacion of LISTA_FORMACIONES) expect(cuantosFaltan(plantilla, formacion)).toBe(0);
  expect(cuantosFaltan([], "4-3-3")).toBe(11);
  expect(PUESTOS_ELECTRON).toEqual([...PUESTOS]);
});

it("con todo bien, hace una sola petición y pone el tema y el id", async () => {
  const s = simular((p) => p.puestos.map((x) => inventado(x)));
  const r = await generarOnce(encargo, s.pedir, s.nuevoId);
  expect(s.peticiones).toHaveLength(1);
  expect(r.futbolistas.map((f) => f.puesto)).toEqual([...PLANTILLA]);
  expect(r.futbolistas.every((f) => f.tema === "Inventados" && f.id.startsWith("ia-"))).toBe(true);
  expect(r.futbolistas.flatMap(problemasDeFutbolista)).toEqual([]);
  expect(r).toMatchObject({ faltan: [], error: null, uso });
  expect(limpiarFutbolistas({ futbolistas: r.futbolistas })).toEqual({ futbolistas: r.futbolistas });
});

it("vuelve a pedir solo los que fallan, y no repite a nadie", async () => {
  const s = simular(
    (p) => [
      null,
      { puesto: "utillero", nombre: "Nadie" },
      ...p.puestos.map((x) => inventado(x)).map((f) => {
        if (f.puesto === "portero") return { ...f, nombre: "Pepe Parado", pista: "Se apellida Parado." };
        if (f.puesto === "delantero") return { ...f, nombre: "Juan Golez", alternativas: ["Golez", "", 3] };
        return f;
      })
    ],
    (p) => p.puestos.map((x) => inventado(x))
  );
  const r = await generarOnce({ ...encargo, nivel: "dificil" }, s.pedir, s.nuevoId);
  expect(s.peticiones[1]!.puestos).toEqual(["portero", "delantero"]);
  expect(s.peticiones[1]!.correcciones.join()).toMatch(/contiene su nombre.*ya está/);
  expect(s.peticiones[1]!.evitar).toContain("Juan Golez");
  expect(r.faltan).toEqual([]);
  expect(r.futbolistas.find((f) => f.nombre === "Juan Golez")!.alternativas).toEqual(["Golez"]);
});

it("conserva lo conseguido si falla a medias", async () => {
  const s = simular((p) => p.puestos.slice(0, 5).map((x) => inventado(x)), () => ({ bien: false, error: "conexion" }));
  const r = await generarOnce(encargo, s.pedir, s.nuevoId);
  expect(r.futbolistas).toHaveLength(5);
  expect(r.faltan).toHaveLength(8);
  expect(r.error).toBe("conexion");
});

it("con un tema, salen los suyos y los puestos que faltan se completan con los del juego, sin repetir a nadie", () => {
  const propio = (puesto: string, cambios = {}) => ({ ...inventado(puesto, cambios), id: `mio-${n}`, tema: "x" }) as FutbolistaPropio;
  const propios = [propio("portero", { nombre: "Casillas", alternativas: ["Iker Casillas"] }), propio("central")];
  for (const formacion of LISTA_FORMACIONES) {
    for (let i = 0; i < 20; i++) {
      const once = sortearOnce(formacion, "facil", { propios });
      expect(once[0]!.id).toBe(propios[0]!.id);
      expect(once.map((f) => f.id)).toContain(propios[1]!.id);
      const rival = sortearOnce(formacion, "facil", { propios, rival: once });
      expect(rival).toHaveLength(FORMACIONES[formacion].length);
      expect(rival.some((a) => once.some((b) => a.id === b.id))).toBe(false);
      // El mismo portero, con otro nombre, está también entre los del juego
      expect(rival[0]!.respuesta).not.toBe("Iker Casillas");
    }
  }
}, 20_000); // Muchos sorteos: con toda la batería a la vez tarda más de 5 s

it("guarda cada tema por separado, y sin futbolistas desaparece", () => {
  const de = (tema: string, nombre: string) => ({ ...FUTBOLISTAS[0]!, id: nombre, nombre, tema });
  const lista = guardarTema([de("B", "uno"), de("A", "dos")], "B", [de("B", "tres")]);
  expect(temasDe(lista)).toEqual(["A", "B"]);
  expect(delTema(lista, "B").map((f) => f.id)).toEqual(["tres"]);
  expect(temasDe(guardarTema(lista, "B", []))).toEqual(["A"]);
  expect(esElMismo({ nombre: "Pelé", alternativas: [] }, { nombre: "pele", alternativas: [] })).toBe(true);
  expect(esElMismo({ nombre: "Cristiano Ronaldo", alternativas: ["Ronaldo"] }, { nombre: "Ronaldo Nazário", alternativas: ["Ronaldo"] })).toBe(false);
});

it("el proceso principal rechaza futbolistas mal formados", () => {
  const bueno = { ...FUTBOLISTAS[0]!, tema: "x" };
  expect(limpiarFutbolistas({ futbolistas: [{ ...bueno, raro: 1 }] })).toEqual({ futbolistas: [bueno] });
  for (const error of [{ puesto: "x" }, { nombre: "" }, { dificultad: 4 }, { tema: undefined }, { alternativas: [1] }]) {
    expect(limpiarFutbolistas({ futbolistas: [{ ...bueno, ...error }] })).toBeNull();
  }
});
