import { expect, it } from "vitest";
import { crearVistaCampanadas } from "../compartido/minijuegos";
import { CAMPANADAS, campanadasIniciales, reducirCampanadas, type AccionCampanadas } from "../motor/campanadas";
import { efectosDe } from "./uvas";

it("suenan los cuartos, un tictac por segundo, doce campanadas y el final", () => {
  let estado = campanadasIniciales();
  const sonado: string[] = [];
  const enviar = (accion: AccionCampanadas, hora: number) => {
    const antes = crearVistaCampanadas(estado, [], "plato");
    estado = reducirCampanadas(estado, accion, hora);
    const tipos = efectosDe(antes, crearVistaCampanadas(estado, [], "plato")).map((e) => e.tipo);
    sonado.push(...tipos);
    return tipos;
  };
  enviar({ tipo: "configurar", duracionMs: 5000 }, 0);
  expect(enviar({ tipo: "empezar" }, 0)).toEqual(["cuartos"]);
  for (let hora = 100; estado.fase !== "fin"; hora += 100) enviar({ tipo: "tick" }, hora);

  const cuantos = (tipo: string) => sonado.filter((t) => t === tipo).length;
  expect(cuantos("campanada")).toBe(CAMPANADAS);
  expect(cuantos("tictac")).toBe(CAMPANADAS * 5);
  expect(cuantos("final")).toBe(1);
  expect(enviar({ tipo: "corregir" }, 1e6)).toEqual([]);
});
