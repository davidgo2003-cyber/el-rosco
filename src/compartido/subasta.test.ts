import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { TEMAS_SUBASTA } from "../datos/subasta";
import { crearMotorDe } from "../motor/motor";
import { reducirSubasta, subastaInicial } from "../motor/subasta";
import { crearVistaSubasta, type VistaSubasta } from "./subasta";

const tema = TEMAS_SUBASTA.find((t) => t.id === "su-001")!;
const jugadores = [
  { nombre: "Ana", cara: { color: "azul", avatar: "robot" } },
  { nombre: "Luis", cara: { color: "rosa", avatar: "robot" } }
] as const;

function partida() {
  let hora = 0;
  const motor = crearMotorDe(subastaInicial(), reducirSubasta, () => hora);
  const vista = () => crearVistaSubasta(motor.obtenerEstado(), jugadores, tema, "plato")!;
  motor.enviar({ tipo: "configurar", jugadores: ["a", "l"], rondas: 3, segundos: 60, maximo: tema.respuestas.length });
  motor.enviar({ tipo: "empezar" });
  return { motor, vista, pasar: (ms: number) => ((hora += ms), motor.enviar({ tipo: "tick" })) };
}

describe("La Subasta en la pantalla grande", () => {
  it("se ve lo que se puja, con quién puja, y nunca la lista mientras se juega", () => {
    const { motor, vista } = partida();
    motor.enviar({ tipo: "pujar", jugador: "a", cantidad: 2 });
    motor.enviar({ tipo: "pujar", jugador: "l", cantidad: 3 });
    expect(vista()).toMatchObject({ tema: tema.tema, abre: 0, pujas: [{ jugador: 0, cantidad: 2 }, { jugador: 1, cantidad: 3 }] });
    motor.enviar({ tipo: "adjudicar" });
    motor.enviar({ tipo: "acierto", respuesta: "Bambi" });
    const limpia = limpiarVista(vista());
    expect(limpia).toEqual(vista());
    expect(limpia).toMatchObject({ dichas: ["Bambi"], faltan: null, segundos: 60 });
    expect(JSON.stringify(limpia)).not.toContain("Dumbo");
  });

  it("al acabar la prueba enseña las que faltaron", () => {
    const { motor, vista, pasar } = partida();
    motor.enviar({ tipo: "pujar", jugador: "l", cantidad: 5 });
    motor.enviar({ tipo: "adjudicar" });
    motor.enviar({ tipo: "acierto", respuesta: "Bambi" });
    pasar(60_000);
    const limpia = limpiarVista(vista()) as VistaSubasta;
    expect(limpia).toEqual(vista());
    expect(limpia.ultima).toEqual({ jugador: 1, puntos: -5, logrado: false });
    expect(limpia.faltan).toContain("Dumbo");
    expect(limpia.faltan).not.toContain("Bambi");
  });

  it("no deja pasar campos desconocidos, la lista a destiempo ni vistas mal formadas", () => {
    const { motor, vista } = partida();
    motor.enviar({ tipo: "pujar", jugador: "a", cantidad: 2 });
    const buena = vista();
    expect(limpiarVista({ ...buena, respuestas: ["Dumbo"] })).toEqual(buena);
    expect(limpiarVista({ ...buena, faltan: ["Dumbo"] })).toEqual(buena);
    const errores = [
      { paso: "otro" },
      { jugadores: [buena.jugadores[0]] },
      { abre: 5 },
      { pujas: [{ jugador: 0, cantidad: 0 }] },
      { pujas: [{ jugador: 3, cantidad: 1 }] },
      { pujas: [{ jugador: 0, cantidad: buena.maximo + 1 }] },
      { dichas: "todo" },
      { tema: 3 },
      { segundos: -1 },
      { ultima: { jugador: 0, puntos: 1 } },
      { ganadores: [9] }
    ];
    for (const error of errores) expect(limpiarVista({ ...buena, ...error }), JSON.stringify(error)).toBeNull();
  });
});
