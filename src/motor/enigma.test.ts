import { describe, expect, it } from "vitest";
import { enigmaInicial, equipoDelEnigma, reducirEnigma, type AccionEnigma, type EstadoEnigma } from "./enigma";

function partida(equipos = ["a", "b"], rondas = 1) {
  let estado = enigmaInicial();
  let reloj = 0;
  const enviar = (accion: AccionEnigma, ms = 0) => {
    reloj += ms;
    estado = reducirEnigma(estado, accion, reloj);
    return estado;
  };
  enviar({ tipo: "configurar", equipos, rondas, segundos: 60 });
  enviar({ tipo: "empezar" });
  return { enviar, get estado(): EstadoEnigma { return estado; } };
}

const puntos = (estado: EstadoEnigma) => estado.equipos.map((e) => e.puntos);

describe("Enigma", () => {
  it("sin pistas vale 3 y cada pista resta uno, hasta dos", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "pista" }, 1000);
    p.enviar({ tipo: "pista" }, 1000);
    p.enviar({ tipo: "pista" }, 1000);
    expect(p.estado.pistas).toBe(2);
    p.enviar({ tipo: "acierto" }, 1000);
    expect(p.estado.paso).toBe("resuelto");
    expect(puntos(p.estado)).toEqual([1, 0]);
    expect(p.estado.ultima).toEqual({ equipo: "a", puntos: 1 });
  });

  it("si se acaba el tiempo, los demás pueden robarlo por un punto", () => {
    const p = partida(["a", "b", "c"]);
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "tick" }, 60_000);
    expect(p.estado.paso).toBe("rebote");
    expect(p.estado.restanteMs).toBe(15_000);
    // El equipo del turno no puede robar
    p.enviar({ tipo: "acierto", equipo: "a" }, 1000);
    expect(p.estado.paso).toBe("rebote");
    p.enviar({ tipo: "acierto", equipo: "c" }, 1000);
    expect(puntos(p.estado)).toEqual([0, 0, 1]);
  });

  it("rendirse pasa al rebote y, si nadie lo roba, se pierde", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "rendirse" }, 1000);
    expect(p.estado.paso).toBe("rebote");
    p.enviar({ tipo: "tick" }, 15_000);
    expect(p.estado.paso).toBe("fallado");
    p.enviar({ tipo: "siguiente" });
    expect(equipoDelEnigma(p.estado)).toBe("b");
  });

  it("con un solo equipo no hay rebote", () => {
    const p = partida(["a"], 2);
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "tick" }, 60_000);
    expect(p.estado.paso).toBe("fallado");
  });

  it("al acabar las rondas gana quien más tiene, y con empate ganan los dos", () => {
    const p = partida();
    for (let i = 0; i < 2; i++) {
      p.enviar({ tipo: "arrancar" });
      p.enviar({ tipo: "acierto" }, 1000);
      p.enviar({ tipo: "siguiente" });
    }
    expect(p.estado.fase).toBe("fin");
    expect(p.estado.ganadores).toEqual(["a", "b"]);
  });

  it("corregir deshace la última jugada y vuelve en pausa", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "acierto" }, 2000);
    p.enviar({ tipo: "corregir" });
    expect(p.estado).toMatchObject({ fase: "pausa", paso: "descifrando", restanteMs: 58_000 });
    expect(puntos(p.estado)).toEqual([0, 0]);
  });
});
