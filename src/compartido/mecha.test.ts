import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { BANCO_LOCAL } from "../datos/banco";
import { mechaInicial, reducirMecha, type AccionMecha } from "../motor/mecha";
import { crearMotorDe } from "../motor/motor";
import { efectosDeMecha } from "../interfaz/mechas";
import { crearPartidaMecha, enMano, type FaseMecha, type Intento } from "./mecha";
import type { VistaMecha } from "./minijuegos";

const PREGUNTAS = BANCO_LOCAL.slice(0, 40);

function preparar(vidas = 1) {
  let hora = 0;
  let intento: Intento | null = null;
  const motor = crearMotorDe(mechaInicial(), reducirMecha, () => hora);
  motor.enviar({ tipo: "configurar", jugadores: ["a", "b", "c"], vidas, duracionMs: 10_000 });
  motor.enviar({ tipo: "empezar" });
  const vista = (): VistaMecha => ({
    minijuego: "mecha",
    decorado: "plato",
    fase: motor.obtenerEstado().fase as FaseMecha,
    sala: null,
    partida: crearPartidaMecha(motor.obtenerEstado(), vidas, PREGUNTAS, (id) => ({ nombre: id, cara: null, conectado: true }), intento)
  });
  let previa = vista();
  return {
    vista,
    enviar: (accion: AccionMecha) => motor.enviar(accion),
    escribe: (texto: string) => (intento = { pregunta: motor.obtenerEstado().pregunta, numero: 1, texto }),
    pasan(ms: number) {
      hora += ms;
      motor.enviar({ tipo: "tick" });
    },
    sonidos() {
      const tipos = efectosDeMecha(previa, vista()).map((e) => e.tipo);
      previa = vista();
      return tipos;
    }
  };
}

describe("mecha corta en la pantalla grande", () => {
  it("con la mecha encendida no sale ni la pregunta ni la respuesta", () => {
    const j = preparar();
    expect(limpiarVista(j.vista())).toEqual(j.vista());
    expect(j.vista().partida).toMatchObject({ espera: 3, pista: null, ultima: null });
    for (let i = 0; i < 5; i++) {
      j.pasan(j.vista().partida!.espera * 1000);
      const { letra, tipo, definicion, respuesta } = PREGUNTAS[i]!;
      const limpia = limpiarVista(j.vista());
      expect(limpia).toEqual(j.vista());
      expect(limpia).toMatchObject({ partida: { numero: i, pista: { letra, tipo }, ultima: null } });
      expect(JSON.stringify(limpia)).not.toContain(definicion);
      expect(JSON.stringify(limpia)).not.toContain(`"${respuesta}"`);
      j.enviar({ tipo: "acierto", jugador: "abc"[i % 3]!, pregunta: i });
      expect(limpiarVista(j.vista())).toMatchObject({ partida: { ultima: { tipo: "acierto", respuesta } } });
    }
  });

  it("aunque llegue por error, la respuesta no pasa con la mecha encendida", () => {
    const j = preparar();
    j.pasan(3000);
    const vista = j.vista();
    const ultima = { tipo: "acierto", jugador: 0, definicion: "x", respuesta: "secreto" } as const;
    const limpia = limpiarVista({ ...vista, partida: { ...vista.partida!, ultima } });
    expect(limpia).toEqual(vista);
  });

  it("tras explotar enseña a quién, y después se va con el siguiente", () => {
    const j = preparar();
    j.pasan(3000);
    j.pasan(10_000);
    expect(enMano(j.vista().partida!)).toBe(0);
    j.pasan(4000);
    expect(enMano(j.vista().partida!)).toBe(1);
  });

  it("cada cosa suena una vez", () => {
    const j = preparar();
    expect(j.sonidos()).toEqual([]);
    j.pasan(3000);
    expect(j.sonidos()).toEqual(["tictac"]);
    j.escribe("no");
    expect(j.sonidos()).toEqual(["casi"]);
    expect(j.sonidos()).toEqual([]);
    j.enviar({ tipo: "acierto", jugador: "a", pregunta: 0 });
    expect(j.sonidos()).toEqual(["acierto"]);
    j.pasan(1500);
    j.sonidos();
    j.pasan(10_000);
    expect(j.sonidos()).toEqual(["explosion"]);
    j.enviar({ tipo: "perdonar" });
    expect(j.sonidos()).toEqual([]);
    j.enviar({ tipo: "abandonar", jugador: "a" });
    j.pasan(4500);
    j.sonidos();
    j.pasan(10_000);
    expect(j.sonidos()).toEqual(["explosion", "final"]);
    expect(j.vista().partida!.ganador).toBe(1);
    expect(limpiarVista(j.vista())).toEqual(j.vista());
  });
});
