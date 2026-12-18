import { describe, expect, it } from "vitest";
import { precioInicial, puntosDeRonda, reducirPrecio, type AccionPrecio, type EstadoPrecio } from "./precio";

function partida(equipos = ["a", "b", "c"], rondas = 5) {
  let estado = precioInicial();
  let reloj = 0;
  const enviar = (accion: AccionPrecio, ms = 0) => {
    reloj += ms;
    estado = reducirPrecio(estado, accion, reloj);
    return estado;
  };
  enviar({ tipo: "configurar", equipos, rondas, segundos: 30, precio: 100 });
  enviar({ tipo: "empezar" });
  return { enviar, get estado(): EstadoPrecio { return estado; } };
}
const puntos = (e: EstadoPrecio) => e.equipos.map((x) => x.puntos);

describe("Sin pasarse", () => {
  it("gana el más cercano sin pasarse; clavarlo vale 3; si todos se pasan, nadie", () => {
    expect(puntosDeRonda({ a: 90, b: 99, c: 101 }, 100)).toEqual({ b: 1 });
    expect(puntosDeRonda({ a: 100, b: 99 }, 100)).toEqual({ a: 3 });
    expect(puntosDeRonda({ a: 95, b: 95, c: 20 }, 100)).toEqual({ a: 1, b: 1 });
    expect(puntosDeRonda({ a: 120, b: 101 }, 100)).toEqual({});
    expect(puntosDeRonda({}, 100)).toEqual({});
  });

  it("se apunta, se cambia y se quita lo que dice cada equipo; al destapar se reparten los puntos", () => {
    const p = partida();
    p.enviar({ tipo: "apostar", equipo: "a", cantidad: 50 });
    p.enviar({ tipo: "apostar", equipo: "a", cantidad: 80 });
    p.enviar({ tipo: "apostar", equipo: "b", cantidad: 100 });
    p.enviar({ tipo: "apostar", equipo: "c", cantidad: 70 });
    p.enviar({ tipo: "quitar", equipo: "c" });
    p.enviar({ tipo: "apostar", equipo: "x", cantidad: 70 });
    expect(p.estado.apuestas).toEqual({ a: 80, b: 100 });
    p.enviar({ tipo: "revelar" });
    expect(p.estado.paso).toBe("resultado");
    expect(puntos(p.estado)).toEqual([0, 3, 0]);
    // Ya destapado no se puede cambiar
    p.enviar({ tipo: "apostar", equipo: "a", cantidad: 100 });
    expect(p.estado.apuestas.a).toBe(80);
  });

  it("al acabarse el tiempo se destapa con lo que haya", () => {
    const p = partida();
    p.enviar({ tipo: "apostar", equipo: "a", cantidad: 10 });
    p.enviar({ tipo: "tick" }, 31_000);
    expect(p.estado.paso).toBe("resultado");
    expect(puntos(p.estado)).toEqual([1, 0, 0]);
  });

  it("corregir deshace el destape y vuelve en pausa con las apuestas", () => {
    const p = partida();
    p.enviar({ tipo: "apostar", equipo: "a", cantidad: 100 });
    p.enviar({ tipo: "revelar" });
    p.enviar({ tipo: "corregir" });
    expect(p.estado).toMatchObject({ fase: "pausa", paso: "pensando", apuestas: { a: 100 } });
    expect(puntos(p.estado)).toEqual([0, 0, 0]);
  });

  it("al acabar las rondas gana quien más tiene; con empate, rondas solo entre los empatados", () => {
    const p = partida(["a", "b", "c"], 5);
    const ronda = (quien: string) => {
      p.enviar({ tipo: "apostar", equipo: quien, cantidad: 100 });
      p.enviar({ tipo: "revelar" });
      p.enviar({ tipo: "siguiente", precio: 100 });
    };
    ["a", "b", "a", "b", "c"].forEach(ronda);
    expect(p.estado.empatados).toEqual(["a", "b"]);
    expect(p.estado.fase).toBe("jugando");
    // El tercero ya no juega el desempate
    p.enviar({ tipo: "apostar", equipo: "c", cantidad: 100 });
    expect(p.estado.apuestas).toEqual({});
    ronda("b");
    expect(p.estado.fase).toBe("fin");
    expect(p.estado.ganadores).toEqual(["b"]);
  });
});
