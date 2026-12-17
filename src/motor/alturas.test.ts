import { describe, expect, it } from "vitest";
import {
  alturasInicial,
  equipoDeAlturas,
  maxRondas,
  reducirAlturas,
  valorCarta,
  valorRobo,
  type AccionAlturas,
  type EstadoAlturas
} from "./alturas";

function partida(equipos = ["a", "b"], rondas = 2) {
  let estado = alturasInicial();
  let reloj = 0;
  const enviar = (accion: AccionAlturas, ms = 0) => {
    reloj += ms;
    estado = reducirAlturas(estado, accion, reloj);
    return estado;
  };
  enviar({ tipo: "configurar", equipos, rondas, segundos: 30 });
  enviar({ tipo: "empezar" });
  return { enviar, get estado(): EstadoAlturas { return estado; } };
}

const puntos = (estado: EstadoAlturas) => estado.equipos.map((e) => e.puntos);

describe("Cinco alturas", () => {
  it("cada altura vale de 1 a 5 y robar, la mitad hacia arriba", () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(valorCarta)).toEqual([1, 2, 3, 4, 5, 1, 5]);
    expect([0, 1, 2, 3, 4].map(valorRobo)).toEqual([1, 1, 2, 2, 3]);
    expect(maxRondas(4)).toBe(6);
  });

  it("acertar suma la altura y la carta ya no se puede elegir", () => {
    const p = partida();
    p.enviar({ tipo: "elegir", carta: 4 });
    p.enviar({ tipo: "acierto" }, 1000);
    expect(puntos(p.estado)).toEqual([5, 0]);
    expect(p.estado.cartas[4]).toEqual({ equipo: "a" });
    p.enviar({ tipo: "siguiente" });
    expect(equipoDeAlturas(p.estado)).toBe("b");
    p.enviar({ tipo: "elegir", carta: 4 });
    expect(p.estado.paso).toBe("eligiendo");
  });

  it("si falla, los demás pueden robarla por la mitad", () => {
    const p = partida(["a", "b", "c"]);
    p.enviar({ tipo: "elegir", carta: 3 });
    p.enviar({ tipo: "fallo" }, 1000);
    expect(p.estado.paso).toBe("robo");
    p.enviar({ tipo: "acierto", equipo: "a" });
    expect(p.estado.paso).toBe("robo");
    p.enviar({ tipo: "acierto", equipo: "c" });
    expect(puntos(p.estado)).toEqual([0, 0, 2]);
    expect(p.estado.cartas[3]).toEqual({ equipo: "c" });
  });

  it("si se acaba el tiempo y nadie la roba, se pierde", () => {
    const p = partida();
    p.enviar({ tipo: "elegir", carta: 0 });
    p.enviar({ tipo: "tick" }, 30_000);
    expect(p.estado.paso).toBe("robo");
    p.enviar({ tipo: "tick" }, 10_000);
    expect(p.estado).toMatchObject({ paso: "resultado", ultima: null });
    expect(p.estado.cartas[0]).toBe("perdida");
  });

  it("acaba tras las rondas y con empate ganan los dos", () => {
    const p = partida(["a", "b"], 1);
    for (const carta of [2, 7]) {
      p.enviar({ tipo: "elegir", carta });
      p.enviar({ tipo: "acierto" });
      p.enviar({ tipo: "siguiente" });
    }
    expect(p.estado.fase).toBe("fin");
    expect(p.estado.ganadores).toEqual(["a", "b"]);
  });

  it("corregir devuelve la carta al tablero en pausa", () => {
    const p = partida();
    p.enviar({ tipo: "elegir", carta: 1 });
    p.enviar({ tipo: "corregir" });
    expect(p.estado).toMatchObject({ fase: "pausa", paso: "eligiendo", carta: null });
  });
});
