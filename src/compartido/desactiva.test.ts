import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { crearMotorDe } from "../motor/motor";
import { desactivaInicial, reducirDesactiva } from "../motor/desactiva";
import { crearVistaDesactiva } from "./desactiva";

const equipos = [{ nombre: "Ana", cara: { color: "azul", avatar: "robot" } }] as const;

function partida() {
  let hora = 0;
  const motor = crearMotorDe(desactivaInicial(), reducirDesactiva, () => hora);
  const vista = () => crearVistaDesactiva(motor.obtenerEstado(), equipos, "plato")!;
  motor.enviar({ tipo: "configurar", equipos: ["a"], rondas: 1, bombas: 3, segundos: 60 });
  motor.enviar({ tipo: "empezar" });
  motor.enviar({ tipo: "arrancar" });
  return { motor, vista };
}

describe("Desactiva la Bomba en la pantalla grande", () => {
  it("se ven la bomba, los cables y el reloj, y pasan el filtro", () => {
    const { motor, vista } = partida();
    motor.enviar({ tipo: "acierto" });
    motor.enviar({ tipo: "fallo" });
    const limpia = limpiarVista(vista());
    expect(limpia).toEqual(vista());
    expect(limpia).toMatchObject({ bomba: 0, cables: 3, cortados: 1, ultima: "fallo", jugada: 2, segundos: 50 });
  });

  it("no deja pasar campos desconocidos ni vistas mal formadas", () => {
    const { vista } = partida();
    const buena = vista();
    expect(limpiarVista({ ...buena, definicion: "Animal que ladra" })).toEqual(buena);
    const errores = [{ paso: "otro" }, { equipos: [] }, { enJuego: 3 }, { cortados: 9 }, { bomba: 7 }, { ultima: "x" }, { ganadores: [4] }];
    for (const error of errores) expect(limpiarVista({ ...buena, ...error }), JSON.stringify(error)).toBeNull();
  });
});
