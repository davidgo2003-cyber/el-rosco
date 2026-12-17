import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { cifrar } from "../datos/enigma";
import { enigmaInicial, reducirEnigma } from "../motor/enigma";
import { crearMotorDe } from "../motor/motor";
import { crearVistaEnigma, type VistaEnigma } from "./enigma";

const equipos = [
  { nombre: "Ana", cara: { color: "azul", avatar: "robot" } },
  { nombre: "Luis", cara: { color: "rosa", avatar: "robot" } }
] as const;
const enigma = { ...cifrar("Castaña", "simbolos"), definicion: "Fruto que se asa en otoño" };

function partida() {
  let hora = 0;
  const motor = crearMotorDe(enigmaInicial(), reducirEnigma, () => hora);
  const vista = () => crearVistaEnigma(motor.obtenerEstado(), equipos, enigma, "plato")!;
  motor.enviar({ tipo: "configurar", equipos: ["a", "l"], rondas: 1, segundos: 60 });
  motor.enviar({ tipo: "empezar" });
  return { motor, vista };
}

describe("Enigma en la pantalla grande", () => {
  it("el mensaje sale al arrancar y la solución, nunca antes de acabar", () => {
    const { motor, vista } = partida();
    expect(vista().cifrado).toEqual([]);
    motor.enviar({ tipo: "arrancar" });
    const limpia = limpiarVista(vista()) as VistaEnigma;
    expect(limpia).toEqual(vista());
    expect(limpia).toMatchObject({ largos: [7], definicion: null, patron: null, solucion: null, valor: 3 });
    expect(limpia.cifrado[0]).toHaveLength(7);
    expect(JSON.stringify(limpia)).not.toContain("CASTA");
  });

  it("cada pista enseña un poco más, y al acabar se ve la solución", () => {
    const { motor, vista } = partida();
    motor.enviar({ tipo: "arrancar" });
    motor.enviar({ tipo: "pista" });
    expect(limpiarVista(vista())).toMatchObject({ definicion: enigma.definicion, patron: null, valor: 2 });
    motor.enviar({ tipo: "pista" });
    expect(limpiarVista(vista())).toMatchObject({ patron: [["C", "", "", "", "", "", "A"]], valor: 1 });
    motor.enviar({ tipo: "acierto" });
    expect(limpiarVista(vista())).toMatchObject({ solucion: "CASTAÑA", patron: null, ultima: { equipo: 0, puntos: 1 } });
  });

  it("no deja pasar la solución a destiempo ni vistas mal formadas", () => {
    const { motor, vista } = partida();
    motor.enviar({ tipo: "arrancar" });
    const buena = vista();
    expect(limpiarVista({ ...buena, solucion: "CASTAÑA", definicion: "x", patron: [["C"]] })).toEqual(buena);
    const errores = [{ paso: "otro" }, { tipo: "otro" }, { enJuego: 4 }, { cifrado: "todo" }, { largos: [] }, { pistas: 3 }];
    for (const error of errores) expect(limpiarVista({ ...buena, ...error }), JSON.stringify(error)).toBeNull();
  });
});
