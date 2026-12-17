import { describe, expect, it } from "vitest";
import {
  cablesDe,
  desactivaInicial,
  equipoConBomba,
  reducirDesactiva,
  type AccionDesactiva,
  type EstadoDesactiva
} from "./desactiva";

function partida(equipos = ["a", "b"], bombas = 3, rondas = 1) {
  let estado = desactivaInicial();
  let reloj = 0;
  const enviar = (accion: AccionDesactiva, ms = 0) => {
    reloj += ms;
    estado = reducirDesactiva(estado, accion, reloj);
    return estado;
  };
  enviar({ tipo: "configurar", equipos, rondas, bombas, segundos: 60 });
  enviar({ tipo: "empezar" });
  /** Corta todos los cables de la bomba en juego. */
  const desactivar = () => {
    enviar({ tipo: "arrancar" });
    for (let i = 0; i < cablesDe(estado.bomba); i++) enviar({ tipo: "acierto" }, 100);
  };
  return { enviar, desactivar, get estado(): EstadoDesactiva { return estado; } };
}

const puntos = (estado: EstadoDesactiva) => estado.equipos.map((e) => e.puntos);

describe("Desactiva la Bomba", () => {
  it("rechaza ajustes fuera de los límites y admite un solo equipo", () => {
    const fase = (equipos: string[], bombas: number) =>
      reducirDesactiva(desactivaInicial(), { tipo: "configurar", equipos, rondas: 1, bombas, segundos: 60 }, 0).fase;
    expect(fase([], 3)).toBe("configuracion");
    expect(fase(["a", "b", "c", "d", "e"], 3)).toBe("configuracion");
    expect(fase(["a"], 1)).toBe("configuracion");
    expect(fase(["a"], 3)).toBe("listo");
  });

  it("cada acierto corta un cable y al cortarlos todos suma lo que vale la bomba", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "acierto" }, 1000);
    expect(p.estado.cortados).toBe(1);
    p.enviar({ tipo: "acierto" }, 1000);
    p.enviar({ tipo: "acierto" }, 1000);
    expect(p.estado.paso).toBe("desactivada");
    expect(puntos(p.estado)).toEqual([1, 0]);
    p.enviar({ tipo: "siguiente" });
    expect(p.estado).toMatchObject({ bomba: 1, cortados: 0, paso: "preparada", restanteMs: 60_000 });
    expect(cablesDe(1)).toBe(4);
  });

  it("un fallo quita 10 segundos y, si no queda tiempo, explota", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "fallo" }, 5000);
    expect(p.estado.restanteMs).toBe(45_000);
    expect(p.estado.cortados).toBe(0);
    p.enviar({ tipo: "fallo" }, 36_000);
    expect(p.estado.paso).toBe("explotada");
  });

  it("si se acaba el tiempo explota y el turno pasa al otro equipo", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "acierto" }, 1000);
    p.enviar({ tipo: "tick" }, 60_000);
    expect(p.estado.paso).toBe("explotada");
    const pregunta = p.estado.pregunta;
    p.enviar({ tipo: "siguiente" });
    expect(equipoConBomba(p.estado)).toBe("b");
    expect(p.estado.bomba).toBe(0);
    // La pregunta que se quedó sin contestar no vuelve a salir
    expect(p.estado.pregunta).toBe(pregunta + 1);
  });

  it("al acabar los turnos gana quien más tiene, y con empate ganan los dos", () => {
    const p = partida(["a", "b"], 2);
    p.desactivar();
    p.enviar({ tipo: "siguiente" });
    p.desactivar();
    p.enviar({ tipo: "siguiente" });
    expect(equipoConBomba(p.estado)).toBe("b");
    p.desactivar();
    p.enviar({ tipo: "siguiente" });
    p.desactivar();
    p.enviar({ tipo: "siguiente" });
    expect(p.estado.fase).toBe("fin");
    expect(puntos(p.estado)).toEqual([3, 3]);
    expect(p.estado.ganadores).toEqual(["a", "b"]);
  });

  it("corregir deshace la última respuesta y vuelve en pausa con tiempo", () => {
    const p = partida();
    p.enviar({ tipo: "arrancar" });
    p.enviar({ tipo: "fallo" }, 1000);
    p.enviar({ tipo: "corregir" });
    expect(p.estado).toMatchObject({ fase: "pausa", restanteMs: 59_000, pregunta: 0 });
    p.enviar({ tipo: "reanudar" });
    p.enviar({ tipo: "tick" }, 1000);
    expect(p.estado.restanteMs).toBe(58_000);
  });

  it("corregir desde una bomba desactivada devuelve el último cable y el punto", () => {
    const p = partida();
    p.desactivar();
    p.enviar({ tipo: "corregir" });
    expect(p.estado).toMatchObject({ paso: "desactivando", cortados: 2, fase: "pausa" });
    expect(puntos(p.estado)).toEqual([0, 0]);
  });
});
