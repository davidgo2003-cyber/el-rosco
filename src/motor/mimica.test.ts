import { describe, expect, it } from "vitest";
import { equipoEnJuego, mimicaInicial, reducirMimica, type AccionMimica, type EstadoMimica } from "./mimica";

function partida(equipos = ["a", "b"], turnos = 1, segundos = 60) {
  let estado = mimicaInicial();
  let reloj = 0;
  const enviar = (accion: AccionMimica, ms = 0) => {
    reloj += ms;
    estado = reducirMimica(estado, accion, reloj);
    return estado;
  };
  enviar({ tipo: "configurar", equipos, turnos, segundos });
  enviar({ tipo: "empezar" });
  return { enviar, get estado(): EstadoMimica { return estado; } };
}

const puntos = (estado: EstadoMimica) => estado.equipos.map((e) => e.puntos);

describe("Mímica Contrarreloj", () => {
  it("rechaza ajustes fuera de los límites", () => {
    const mal = (equipos: string[], turnos: number, segundos: number) =>
      reducirMimica(mimicaInicial(), { tipo: "configurar", equipos, turnos, segundos }, 0).fase;
    expect(mal(["a"], 1, 60)).toBe("configuracion");
    expect(mal(["a", "a"], 1, 60)).toBe("configuracion");
    expect(mal(["a", "b"], 0, 60)).toBe("configuracion");
    expect(mal(["a", "b"], 1, 10)).toBe("configuracion");
    expect(mal(["a", "b"], 2, 45)).toBe("listo");
  });

  it("el reloj no corre hasta arrancar el turno", () => {
    const p = partida();
    p.enviar({ tipo: "tick" }, 30_000);
    expect(p.estado.restanteMs).toBe(60_000);
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "tick" }, 10_000);
    expect(p.estado.restanteMs).toBe(50_000);
  });

  it("cada acierto suma al acabar el tiempo y pasar no resta", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "acierto" }, 1000);
    p.enviar({ tipo: "pasar" }, 1000);
    p.enviar({ tipo: "acierto" }, 1000);
    expect(p.estado.aciertos).toEqual([0, 2]);
    expect(p.estado.pasadas).toEqual([1]);
    p.enviar({ tipo: "tick" }, 60_000);
    expect(p.estado.paso).toBe("resultado");
    expect(puntos(p.estado)).toEqual([2, 0]);
  });

  it("lo que llega con el tiempo acabado no cuenta", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "acierto" }, 61_000);
    expect(p.estado.aciertos).toEqual([]);
    expect(p.estado.paso).toBe("resultado");
  });

  it("la palabra que se queda en el aire no vuelve a salir", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "acierto" }, 1000);
    p.enviar({ tipo: "tick" }, 60_000);
    expect(p.estado.palabra).toBe(1);
    p.enviar({ tipo: "siguiente" });
    expect(p.estado.palabra).toBe(2);
    expect(equipoEnJuego(p.estado)).toBe("b");
  });

  it("gana quien más acierta y con empate juegan otra vuelta los empatados", () => {
    const p = partida(["a", "b", "c"]);
    for (const aciertos of [1, 1, 0]) {
      p.enviar({ tipo: "arrancar" });
      for (let i = 0; i < aciertos; i++) p.enviar({ tipo: "acierto" }, 100);
      p.enviar({ tipo: "tick" }, 60_000);
      p.enviar({ tipo: "siguiente" });
    }
    expect(p.estado.empatados).toEqual(["a", "b"]);
    expect(equipoEnJuego(p.estado)).toBe("a");
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "tick" }, 60_000);
    p.enviar({ tipo: "siguiente" });
    expect(equipoEnJuego(p.estado)).toBe("b");
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "acierto" }, 100);
    p.enviar({ tipo: "tick" }, 60_000);
    p.enviar({ tipo: "siguiente" });
    expect(p.estado.fase).toBe("fin");
    expect(p.estado.ganadores).toEqual(["b"]);
  });

  it("corregir deshace el último acierto y vuelve en pausa con tiempo", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "acierto" }, 58_000);
    p.enviar({ tipo: "corregir" }, 1000);
    expect(p.estado.fase).toBe("pausa");
    expect(p.estado.aciertos).toEqual([]);
    expect(p.estado.restanteMs).toBe(5000);
    p.enviar({ tipo: "reanudar" });
    p.enviar({ tipo: "tick" }, 3000);
    expect(p.estado.restanteMs).toBe(2000);
  });

  it("la pausa para el reloj", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "pausar" }, 10_000);
    p.enviar({ tipo: "tick" }, 20_000);
    expect(p.estado.restanteMs).toBe(50_000);
    p.enviar({ tipo: "acierto" });
    expect(p.estado.aciertos).toEqual([]);
  });

  it("con varios turnos, los equipos se alternan", () => {
    const p = partida(["a", "b"], 2);
    const orden: string[] = [];
    while (p.estado.fase === "jugando") {
      orden.push(equipoEnJuego(p.estado));
      p.enviar({ tipo: "arrancar" });
      if (orden.length === 1) p.enviar({ tipo: "acierto" }, 100);
      p.enviar({ tipo: "tick" }, 60_000);
      p.enviar({ tipo: "siguiente" });
    }
    expect(orden).toEqual(["a", "b", "a", "b"]);
    expect(p.estado.ganadores).toEqual(["a"]);
  });

  it("Palabras vetadas: decir una vetada resta 1 y sale la siguiente", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "acierto" });
    p.enviar({ tipo: "vetada" });
    p.enviar({ tipo: "vetada" });
    expect(p.estado.vetadas).toEqual([1, 2]);
    expect(p.estado.palabra).toBe(3);
    // Ctrl+Z quita la última vetada
    p.enviar({ tipo: "corregir" });
    p.enviar({ tipo: "reanudar" });
    expect(p.estado.vetadas).toEqual([1]);
    p.enviar({ tipo: "tick" }, 61_000);
    // 1 acierto y 1 vetada: 0
    expect(puntos(p.estado)).toEqual([0, 0]);
    p.enviar({ tipo: "siguiente" });
    expect(p.estado.vetadas).toEqual([]);
  });
});
