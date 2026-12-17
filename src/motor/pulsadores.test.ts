import { describe, expect, it } from "vitest";
import {
  CASTIGO_MS,
  PULSAR_MS,
  pulsadoresInicial,
  reducirPulsadores,
  RESPONDER_MS,
  type AccionPulsadores,
  type EstadoPulsadores
} from "./pulsadores";

/** Partida con su propio reloj. */
function partida(jugadores = ["ana", "luis", "eva"], { total = 2, resta = true } = {}) {
  let estado: EstadoPulsadores = pulsadoresInicial();
  let hora = 0;
  const enviar = (...acciones: AccionPulsadores[]) => {
    for (const accion of acciones) estado = reducirPulsadores(estado, accion, hora);
    return estado;
  };
  enviar({ tipo: "configurar", jugadores, total, resta, valor: 2 }, { tipo: "empezar" });
  return {
    enviar,
    pulsa: (jugador: string, numero = estado.numero) => enviar({ tipo: "pulsar", jugador, numero }),
    esperar: (ms: number) => ((hora += ms), enviar({ tipo: "tick" })),
    puntos: () => estado.jugadores.map((j) => j.puntos),
    ver: () => estado
  };
}

describe("pulsadores", () => {
  it("contesta el primero que pulsa, y los demás ya no cuentan", () => {
    const { enviar, pulsa, puntos, ver } = partida();
    enviar({ tipo: "abrir" });
    pulsa("luis");
    pulsa("ana");
    expect(ver()).toMatchObject({ paso: "responde", quien: "luis", restanteMs: RESPONDER_MS });
    enviar({ tipo: "acierto" });
    expect(puntos()).toEqual([0, 2, 0]);
    expect(ver()).toMatchObject({ paso: "resultado", ultima: { jugador: "luis", puntos: 2 } });
  });

  it("si falla pierde un punto, queda fuera y la pregunta rebota", () => {
    const { enviar, pulsa, puntos, ver } = partida();
    enviar({ tipo: "abrir" });
    pulsa("luis");
    enviar({ tipo: "fallo" });
    expect(ver()).toMatchObject({ paso: "abierto", quien: null });
    expect(pulsa("luis").paso).toBe("abierto");
    expect(pulsa("ana").quien).toBe("ana");
    enviar({ tipo: "acierto" });
    expect(puntos()).toEqual([2, -1, 0]);
  });

  it("se puede jugar sin restar", () => {
    const { enviar, pulsa, puntos } = partida(undefined, { resta: false });
    enviar({ tipo: "abrir" });
    pulsa("ana");
    enviar({ tipo: "fallo" });
    expect(puntos()).toEqual([0, 0, 0]);
  });

  it("cuando han fallado todos, nadie se la lleva", () => {
    const { enviar, pulsa, ver } = partida();
    enviar({ tipo: "abrir" });
    for (const j of ["ana", "luis", "eva"]) {
      pulsa(j);
      enviar({ tipo: "fallo" });
    }
    expect(ver()).toMatchObject({ paso: "resultado", ultima: { jugador: null } });
  });

  it("quien se adelanta espera dos segundos al abrirse los pulsadores", () => {
    const { enviar, pulsa, esperar, ver } = partida();
    pulsa("ana");
    expect(ver()).toMatchObject({ paso: "leyendo", adelantados: ["ana"] });
    enviar({ tipo: "abrir" });
    expect(pulsa("ana").paso).toBe("abierto");
    esperar(CASTIGO_MS);
    expect(pulsa("ana").quien).toBe("ana");
  });

  it("no cuenta lo que llega de otra pregunta ni de un desconocido", () => {
    const { enviar, pulsa } = partida();
    enviar({ tipo: "abrir" });
    expect(pulsa("ana", 5).paso).toBe("abierto");
    expect(pulsa("otro").paso).toBe("abierto");
  });

  it("el tiempo de contestar cuenta como fallo, y el de pulsar cierra la pregunta", () => {
    const { enviar, pulsa, esperar, puntos, ver } = partida();
    enviar({ tipo: "abrir" });
    pulsa("ana");
    esperar(RESPONDER_MS);
    expect(puntos()).toEqual([-1, 0, 0]);
    expect(ver().paso).toBe("abierto");
    esperar(PULSAR_MS);
    expect(ver()).toMatchObject({ paso: "resultado", ultima: { jugador: null } });
    enviar({ tipo: "corregir" });
    expect(ver()).toMatchObject({ fase: "pausa", paso: "abierto" });
  });

  it("corregir devuelve los puntos y vuelve en pausa a quien contestaba", () => {
    const { enviar, pulsa, puntos, ver } = partida();
    enviar({ tipo: "abrir" });
    pulsa("ana");
    enviar({ tipo: "fallo" }, { tipo: "corregir" });
    expect(puntos()).toEqual([0, 0, 0]);
    expect(ver()).toMatchObject({ fase: "pausa", paso: "responde", quien: "ana" });
    enviar({ tipo: "reanudar" }, { tipo: "acierto" });
    expect(puntos()).toEqual([2, 0, 0]);
  });

  it("gana quien tiene más puntos al acabar las preguntas", () => {
    const { enviar, pulsa, ver } = partida();
    for (const _ of [1, 2]) {
      enviar({ tipo: "abrir" });
      pulsa("eva");
      enviar({ tipo: "acierto" }, { tipo: "siguiente", valor: 1 });
    }
    expect(ver()).toMatchObject({ fase: "fin", ganadores: ["eva"] });
  });

  it("con empate solo siguen los empatados, y decide un acierto, nunca un fallo", () => {
    const { enviar, pulsa, puntos, ver } = partida();
    enviar({ tipo: "abrir" });
    pulsa("ana");
    enviar({ tipo: "acierto" }, { tipo: "siguiente", valor: 2 }, { tipo: "abrir" });
    pulsa("luis");
    enviar({ tipo: "acierto" }, { tipo: "siguiente", valor: 3 });
    expect(ver()).toMatchObject({ fase: "jugando", paso: "leyendo", numero: 2, empatados: ["ana", "luis"], valor: 1 });
    enviar({ tipo: "abrir" });
    expect(pulsa("eva").paso).toBe("abierto");
    pulsa("ana");
    enviar({ tipo: "fallo" });
    expect(puntos()).toEqual([2, 2, 0]);
    enviar({ tipo: "nadie" }, { tipo: "siguiente", valor: 1 });
    expect(ver()).toMatchObject({ fase: "jugando", numero: 3, empatados: ["ana", "luis"] });
    enviar({ tipo: "abrir" });
    pulsa("luis");
    enviar({ tipo: "acierto" }, { tipo: "siguiente", valor: 1 });
    expect(ver()).toMatchObject({ fase: "fin", ganadores: ["luis"] });
  });

  it("si se va quien contestaba, la pregunta sigue para los demás sin restarle", () => {
    const { enviar, pulsa, puntos, ver } = partida(["ana", "luis"]);
    enviar({ tipo: "abrir" });
    pulsa("ana");
    enviar({ tipo: "abandonar", jugador: "ana" });
    expect(ver().paso).toBe("abierto");
    expect(puntos()).toEqual([0, 0]);
    enviar({ tipo: "abandonar", jugador: "luis" });
    expect(ver().paso).toBe("resultado");
  });

  it("al corregir, quien se ha ido no vuelve a tener la palabra", () => {
    const { enviar, pulsa, ver } = partida();
    enviar({ tipo: "abrir" });
    pulsa("ana");
    enviar({ tipo: "acierto" }, { tipo: "abandonar", jugador: "ana" }, { tipo: "corregir" });
    expect(ver()).toMatchObject({ fase: "pausa", paso: "abierto", quien: null, marca: null });
  });

  it("en pausa no corre el tiempo ni se puede pulsar", () => {
    const { enviar, pulsa, esperar, ver } = partida();
    enviar({ tipo: "abrir" }, { tipo: "pausar" });
    esperar(60_000);
    expect(pulsa("ana")).toMatchObject({ paso: "abierto", restanteMs: PULSAR_MS });
    enviar({ tipo: "reanudar" });
    pulsa("ana");
    expect(ver().quien).toBe("ana");
  });
});
