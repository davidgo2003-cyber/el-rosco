import { describe, expect, it } from "vitest";
import {
  ESPERA_ACIERTO_MS,
  ESPERA_EXPLOSION_MS,
  ESPERA_INICIO_MS,
  ganadorDe,
  mechaDe,
  mechaInicial,
  reducirMecha,
  type AccionMecha
} from "./mecha";
import { crearMotorDe } from "./motor";

function preparar(jugadores = ["a", "b", "c"], vidas = 2, duracionMs = 10_000) {
  let hora = 0;
  const motor = crearMotorDe(mechaInicial(), reducirMecha, () => hora);
  const estado = () => motor.obtenerEstado();
  const pasan = (ms: number) => {
    hora += ms;
    motor.enviar({ tipo: "tick" });
  };
  const juego = {
    enviar: (accion: AccionMecha) => motor.enviar(accion),
    estado,
    pasan,
    quien: () => estado().jugadores[estado().turno!]?.id,
    vidas: () => estado().jugadores.map((j) => j.vidas).join(""),
    encender: () => pasan(estado().esperaMs),
    acierta: (jugador = juego.quien()!, pregunta = estado().pregunta) => motor.enviar({ tipo: "acierto", jugador, pregunta }),
    explota: () => pasan(estado().esperaMs + estado().restanteMs)
  };
  motor.enviar({ tipo: "configurar", jugadores, vidas, duracionMs });
  motor.enviar({ tipo: "empezar" });
  return juego;
}

describe("mecha corta", () => {
  it("no empieza con menos de dos, con más del máximo ni con alguien repetido", () => {
    for (const jugadores of [["a"], ["a", "a"], [..."abcdefghijklm"]]) expect(preparar(jugadores).estado().fase).toBe("configuracion");
  });

  it("la mecha no arde hasta que pasa la espera", () => {
    const j = preparar();
    j.pasan(ESPERA_INICIO_MS - 1);
    j.acierta();
    expect(j.quien()).toBe("a");
    expect(j.estado().restanteMs).toBe(10_000);
    j.pasan(1001);
    expect(j.estado().restanteMs).toBe(9000);
  });

  it("acertar pasa la bomba al siguiente, con otra pregunta y la mecha entera", () => {
    const j = preparar();
    j.encender();
    j.pasan(4000);
    j.acierta();
    expect(j.estado()).toMatchObject({ turno: 1, pregunta: 1, esperaMs: ESPERA_ACIERTO_MS, restanteMs: 10_000 });
    expect(j.vidas()).toBe("222");
  });

  it("no cuentan las respuestas de otro, de otra pregunta ni las que llegan tarde", () => {
    const j = preparar();
    j.encender();
    j.acierta("b");
    j.acierta("a", 7);
    expect(j.quien()).toBe("a");
    j.pasan(10_000);
    j.acierta("a", 0);
    expect(j.quien()).toBe("b");
    expect(j.vidas()).toBe("122");
  });

  it("al acabarse la mecha explota, quita una vida y pasa", () => {
    const j = preparar();
    j.explota();
    expect(j.estado()).toMatchObject({
      turno: 1,
      esperaMs: ESPERA_EXPLOSION_MS,
      ultima: { tipo: "explosion", jugador: 0, pregunta: 0 }
    });
    expect(j.vidas()).toBe("122");
  });

  it("se salta a los eliminados y gana el último que queda", () => {
    const j = preparar(["a", "b", "c"], 1);
    j.explota();
    j.encender();
    j.acierta();
    j.encender();
    j.acierta();
    expect(j.quien()).toBe("b");
    expect(ganadorDe(j.estado())).toBeNull();
    j.explota();
    expect(j.estado()).toMatchObject({ fase: "fin", turno: null });
    expect(ganadorDe(j.estado())).toBe("c");
  });

  it("la mecha se acorta en cada vuelta, hasta la mitad", () => {
    const j = preparar(["a", "b"]);
    for (let i = 0; i < 2; i++) {
      j.encender();
      j.acierta();
    }
    expect(j.estado()).toMatchObject({ vuelta: 1, mechaMs: 9200, restanteMs: 9200 });
    expect(mechaDe(10_000, 50)).toBe(5000);
  });

  it("en pausa no corre el tiempo", () => {
    const j = preparar();
    j.encender();
    j.enviar({ tipo: "pausar" });
    j.pasan(60_000);
    j.acierta();
    expect(j.estado()).toMatchObject({ fase: "pausa", turno: 0, restanteMs: 10_000 });
    j.enviar({ tipo: "reanudar" });
    j.pasan(1000);
    expect(j.estado().restanteMs).toBe(9000);
  });

  it("quien abandona pierde sus vidas y, si la tenía, suelta la bomba", () => {
    const j = preparar();
    j.enviar({ tipo: "abandonar", jugador: "b" });
    expect([j.vidas(), j.quien()]).toEqual(["202", "a"]);
    j.enviar({ tipo: "abandonar", jugador: "a" });
    expect(j.estado().fase).toBe("fin");
    expect(ganadorDe(j.estado())).toBe("c");

    const otro = preparar();
    otro.enviar({ tipo: "abandonar", jugador: "a" });
    expect([otro.vidas(), otro.quien()]).toEqual(["022", "b"]);
  });

  it("perdonar devuelve la última vida una sola vez, también si la partida había acabado", () => {
    const j = preparar(["a", "b"], 1);
    j.explota();
    expect(j.estado().fase).toBe("fin");
    j.enviar({ tipo: "perdonar" });
    j.enviar({ tipo: "perdonar" });
    expect(j.estado().fase).toBe("pausa");
    expect([j.vidas(), j.quien()]).toEqual(["11", "b"]);

    const sigue = preparar();
    sigue.explota();
    sigue.enviar({ tipo: "perdonar" });
    expect([sigue.vidas(), sigue.quien()]).toEqual(["222", "b"]);
  });
});
