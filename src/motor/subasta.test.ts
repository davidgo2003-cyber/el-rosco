import { describe, expect, it } from "vitest";
import { pujaDe, reducirSubasta, subastaInicial, type AccionSubasta, type EstadoSubasta } from "./subasta";

/** Partida con su propio reloj. */
function partida(jugadores = ["ana", "luis", "eva"], { rondas = 3, segundos = 60, maximo = 20 } = {}) {
  let estado: EstadoSubasta = subastaInicial();
  let hora = 0;
  const enviar = (...acciones: AccionSubasta[]) => {
    for (const accion of acciones) estado = reducirSubasta(estado, accion, hora);
    return estado;
  };
  enviar({ tipo: "configurar", jugadores, rondas, segundos, maximo }, { tipo: "empezar" });
  const dice = (...respuestas: string[]) => {
    for (const respuesta of respuestas) enviar({ tipo: "acierto", respuesta });
    return estado;
  };
  return {
    enviar,
    dice,
    pujar: (jugador: string, cantidad: number) => enviar({ tipo: "pujar", jugador, cantidad }),
    esperar: (ms: number) => ((hora += ms), enviar({ tipo: "tick" })),
    puntos: () => estado.jugadores.map((j) => j.puntos),
    ver: () => estado
  };
}

describe("la subasta", () => {
  it("cada puja tiene que subir, y la última es la que manda", () => {
    const { pujar, ver } = partida();
    pujar("ana", 2);
    pujar("luis", 2);
    pujar("luis", 5);
    pujar("ana", 4);
    expect(ver().pujas).toHaveLength(2);
    expect(pujaDe(ver())).toEqual({ jugador: "luis", cantidad: 5 });
  });

  it("no se puede pujar más que las respuestas que tiene el tema", () => {
    const { pujar, ver } = partida(undefined, { maximo: 8 });
    pujar("ana", 9);
    expect(pujaDe(ver())).toBeNull();
    pujar("ana", 8);
    expect(pujaDe(ver())?.cantidad).toBe(8);
  });

  it("sin puja no hay prueba, y mientras se puja no corre el reloj", () => {
    const { enviar, esperar, ver } = partida();
    enviar({ tipo: "adjudicar" });
    esperar(10_000);
    expect(ver()).toMatchObject({ paso: "pujando", restanteMs: 60_000 });
  });

  it("si llega a su cifra gana lo pujado y el reloj se para", () => {
    const { enviar, pujar, dice, esperar, puntos, ver } = partida();
    pujar("eva", 3);
    enviar({ tipo: "adjudicar" });
    esperar(5000);
    dice("Mulán", "Mulán", "Bambi");
    expect(ver()).toMatchObject({ paso: "prueba", dichas: ["Mulán", "Bambi"] });
    dice("Dumbo");
    expect(ver()).toMatchObject({ paso: "resultado", marca: null, ultima: { jugador: "eva", puntos: 3, logrado: true } });
    expect(puntos()).toEqual([0, 0, 3]);
  });

  it("si se acaba el tiempo pierde lo pujado, aunque se quede en negativo", () => {
    const { enviar, pujar, dice, esperar, puntos, ver } = partida(undefined, { segundos: 30 });
    pujar("ana", 5);
    enviar({ tipo: "adjudicar" });
    dice("uno", "dos");
    esperar(30_000);
    expect(ver()).toMatchObject({ paso: "resultado", ultima: { jugador: "ana", puntos: -5, logrado: false } });
    expect(puntos()).toEqual([-5, 0, 0]);
  });

  it("una respuesta que llega con el tiempo acabado no cuenta", () => {
    const { enviar, pujar, ver } = partida(undefined, { segundos: 20 });
    pujar("luis", 1);
    enviar({ tipo: "adjudicar" });
    // Sin tick de por medio: el motor descuenta el tiempo antes de apuntarla
    const tarde = reducirSubasta(ver(), { tipo: "acierto", respuesta: "tarde" }, 20_001);
    expect(tarde.ultima).toMatchObject({ logrado: false, puntos: -1 });
    const justo = reducirSubasta(ver(), { tipo: "acierto", respuesta: "a tiempo" }, 19_999);
    expect(justo.ultima).toMatchObject({ logrado: true, puntos: 1 });
  });

  it("rendirse pierde lo pujado", () => {
    const { enviar, pujar, puntos } = partida();
    pujar("luis", 4);
    enviar({ tipo: "adjudicar" }, { tipo: "rendirse" });
    expect(puntos()).toEqual([0, -4, 0]);
  });

  it("quien abre la puja va rotando", () => {
    const { enviar, pujar, ver } = partida();
    expect(ver().abre).toBe("ana");
    pujar("ana", 1);
    enviar({ tipo: "adjudicar" }, { tipo: "rendirse" }, { tipo: "siguiente", maximo: 12 });
    expect(ver()).toMatchObject({ ronda: 1, abre: "luis", maximo: 12, pujas: [], dichas: [], paso: "pujando" });
  });

  it("gana quien más puntos tiene al acabar las rondas", () => {
    const { enviar, pujar, dice, ver } = partida(["ana", "luis"], { rondas: 3 });
    for (const [quien, cantidad] of [["ana", 2], ["luis", 1], ["ana", 1]] as const) {
      pujar(quien, cantidad);
      enviar({ tipo: "adjudicar" });
      dice(...Array.from({ length: cantidad }, (_, i) => `r${i}`));
      enviar({ tipo: "siguiente", maximo: 20 });
    }
    expect(ver()).toMatchObject({ fase: "fin", ganadores: ["ana"] });
  });

  it("con empate se juega otra ronda solo entre los empatados", () => {
    const { enviar, pujar, dice, puntos, ver } = partida(["ana", "luis", "eva"], { rondas: 3 });
    for (const quien of ["ana", "luis", "eva"]) {
      pujar(quien, quien === "eva" ? 1 : 2);
      enviar({ tipo: "adjudicar" });
      dice("x", "y");
      enviar({ tipo: "siguiente", maximo: 20 });
    }
    expect(puntos()).toEqual([2, 2, 1]);
    expect(ver()).toMatchObject({ fase: "jugando", empatados: ["ana", "luis"], ronda: 3 });
    pujar("eva", 3);
    expect(pujaDe(ver())).toBeNull();
    pujar("luis", 1);
    enviar({ tipo: "adjudicar" }, { tipo: "rendirse" }, { tipo: "siguiente", maximo: 20 });
    expect(ver()).toMatchObject({ fase: "fin", ganadores: ["ana"] });
  });

  it("corregir quita la última respuesta y vuelve en pausa con algo de tiempo", () => {
    const { enviar, pujar, dice, esperar, ver } = partida();
    pujar("ana", 3);
    enviar({ tipo: "adjudicar" });
    dice("uno", "dos");
    esperar(58_000);
    enviar({ tipo: "corregir" });
    expect(ver()).toMatchObject({ fase: "pausa", paso: "prueba", dichas: ["uno"], marca: null });
    expect(ver().restanteMs).toBeGreaterThanOrEqual(5000);
  });

  it("corregir deshace una prueba ya cerrada y una puja mal apuntada", () => {
    const { enviar, pujar, dice, puntos, ver } = partida();
    pujar("ana", 1);
    enviar({ tipo: "adjudicar" });
    dice("uno");
    expect(puntos()).toEqual([1, 0, 0]);
    enviar({ tipo: "corregir" });
    expect(puntos()).toEqual([0, 0, 0]);
    expect(ver()).toMatchObject({ paso: "prueba", dichas: [] });

    const otra = partida();
    otra.pujar("ana", 2);
    otra.pujar("luis", 9);
    otra.enviar({ tipo: "corregir" }, { tipo: "reanudar" });
    expect(pujaDe(otra.ver())).toEqual({ jugador: "ana", cantidad: 2 });
  });

  it("en pausa el reloj no corre", () => {
    const { enviar, pujar, esperar, ver } = partida();
    pujar("ana", 3);
    enviar({ tipo: "adjudicar" });
    esperar(10_000);
    enviar({ tipo: "pausar" });
    esperar(30_000);
    enviar({ tipo: "reanudar" });
    esperar(1000);
    expect(ver().restanteMs).toBe(49_000);
  });

  it("solo admite rondas, tiempos y jugadores dentro de los límites", () => {
    const configurar = (jugadores: string[], rondas: number, segundos: number) =>
      reducirSubasta(subastaInicial(), { tipo: "configurar", jugadores, rondas, segundos, maximo: 10 }, 0).fase;
    expect(configurar(["a", "b"], 6, 60)).toBe("listo");
    expect(configurar(["a"], 6, 60)).toBe("configuracion");
    expect(configurar(["a", "b", "c", "d", "e"], 6, 60)).toBe("configuracion");
    expect(configurar(["a", "a"], 6, 60)).toBe("configuracion");
    expect(configurar(["a", "b"], 2, 60)).toBe("configuracion");
    expect(configurar(["a", "b"], 6, 200)).toBe("configuracion");
  });

  it("se puede cambiar de tema antes de la primera puja, y no después", () => {
    const { enviar, pujar, ver } = partida(undefined, { maximo: 20 });
    enviar({ tipo: "cambiarTema", maximo: 30 });
    expect(ver()).toMatchObject({ maximo: 30, antes: null });
    pujar("ana", 2);
    enviar({ tipo: "cambiarTema", maximo: 15 });
    expect(ver().maximo).toBe(30);
  });

  it("el estado se puede convertir a JSON", () => {
    const { enviar, pujar, ver } = partida();
    pujar("ana", 2);
    enviar({ tipo: "adjudicar" });
    expect(JSON.parse(JSON.stringify(ver()))).toEqual(ver());
  });
});
