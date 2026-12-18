import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { OBJETOS_PRECIO } from "../datos/precios";
import { TARJETAS_VETADAS } from "../datos/vetadas";
import { mimicaInicial, reducirMimica } from "../motor/mimica";
import { precioInicial, reducirPrecio, type AccionPrecio } from "../motor/precio";
import { crearVistaMimica, type VistaMimica } from "./mimica";
import { conUnidad, crearVistaPrecio, type VistaPrecio } from "./precio";

const equipos = [
  { nombre: "Ana", cara: { color: "azul", avatar: "robot" } },
  { nombre: "Luis", cara: { color: "rosa", avatar: "robot" } }
] as const;

describe("Sin pasarse en la pantalla grande", () => {
  const jugar = (...acciones: AccionPrecio[]) =>
    [
      { tipo: "configurar", equipos: ["a", "b"], rondas: 5, segundos: 30, precio: OBJETOS_PRECIO[0]!.cifra } as AccionPrecio,
      { tipo: "empezar" } as AccionPrecio,
      ...acciones
    ].reduce((e, a) => reducirPrecio(e, a, 0), precioInicial());

  it("mientras se piensa solo se sabe quién ha contestado; ni lo que dice ni el precio", () => {
    const vista = crearVistaPrecio(jugar({ tipo: "apostar", equipo: "a", cantidad: 1 }), equipos, OBJETOS_PRECIO, "plato")!;
    expect(vista.equipos.map((e) => [e.contesto, e.apuesta])).toEqual([[true, null], [false, null]]);
    expect(vista.precio).toBeNull();
    // Aunque llegue con el precio, el proceso principal lo quita
    const trampa = { ...vista, precio: 5, equipos: vista.equipos.map((e) => ({ ...e, apuesta: 3 })) };
    expect(limpiarVista(trampa)).toEqual(vista);
  });

  it("al destapar se ven los precios y quién gana", () => {
    const precio = OBJETOS_PRECIO[0]!.cifra;
    const vista = crearVistaPrecio(jugar({ tipo: "apostar", equipo: "b", cantidad: precio }, { tipo: "revelar" }), equipos, OBJETOS_PRECIO, "plato")!;
    expect(vista).toMatchObject({ paso: "resultado", precio, unidad: "€" });
    expect(vista.equipos[1]).toMatchObject({ apuesta: precio, ganados: 3, puntos: 3 });
    expect(limpiarVista(vista) as VistaPrecio).toEqual(vista);
    expect(conUnidad(1250, "€")).toBe("1250 €");
    expect(conUnidad(384400, "km")).toBe("384.400 km");
    expect(conUnidad(1492)).toBe("1492");
  });
});

describe("Palabras vetadas en la pantalla grande", () => {
  it("la palabra y sus vetadas no salen; las vetadas dichas se cuentan", () => {
    const e = [
      { tipo: "configurar", equipos: ["a", "b"], turnos: 1, segundos: 60 },
      { tipo: "empezar" },
      { tipo: "arrancar" },
      { tipo: "vetada" }
    ].reduce((s, a) => reducirMimica(s, a as never, 0), mimicaInicial());
    const vista = crearVistaMimica(e, equipos, TARJETAS_VETADAS, "plato", "vetadas")!;
    expect(vista).toMatchObject({ minijuego: "vetadas", castigos: 1, vetadas: null });
    const texto = JSON.stringify(limpiarVista(vista));
    for (const t of TARJETAS_VETADAS.slice(0, 2)) expect(texto).not.toContain(t.palabra);
    expect(limpiarVista(vista) as VistaMimica).toEqual(vista);
  });
});
