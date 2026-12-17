import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { CATEGORIAS_ALTURAS, sortearTablero } from "../datos/alturas";
import { alturasInicial, reducirAlturas } from "../motor/alturas";
import { crearMotorDe } from "../motor/motor";
import { crearVistaAlturas, type VistaAlturas } from "./alturas";

const equipos = [
  { nombre: "Ana", cara: { color: "azul", avatar: "robot" } },
  { nombre: "Luis", cara: { color: "rosa", avatar: "robot" } }
] as const;
const tablero = sortearTablero(CATEGORIAS_ALTURAS, "general");

function partida() {
  let hora = 0;
  const motor = crearMotorDe(alturasInicial(), reducirAlturas, () => hora);
  const vista = () => crearVistaAlturas(motor.obtenerEstado(), equipos, tablero, "plato")!;
  motor.enviar({ tipo: "configurar", equipos: ["a", "l"], rondas: 2, segundos: 30 });
  motor.enviar({ tipo: "empezar" });
  return { motor, vista };
}

describe("Cinco alturas en la pantalla grande", () => {
  it("se ven el tablero y la pregunta; la respuesta, solo al resolverla", () => {
    const { motor, vista } = partida();
    motor.enviar({ tipo: "elegir", carta: 7 });
    const carta = tablero[1]!.cartas[2]!;
    const limpia = limpiarVista(vista()) as VistaAlturas;
    expect(limpia).toEqual(vista());
    expect(limpia).toMatchObject({ carta: 7, pregunta: carta.pregunta, respuesta: null, valor: 3 });
    motor.enviar({ tipo: "acierto" });
    expect(limpiarVista(vista())).toMatchObject({ respuesta: carta.respuesta, ultima: { equipo: 0, puntos: 3 } });
    expect((limpiarVista(vista()) as VistaAlturas).cartas[7]).toBe(0);
  });

  it("no deja pasar la respuesta a destiempo ni vistas mal formadas", () => {
    const { motor, vista } = partida();
    motor.enviar({ tipo: "elegir", carta: 0 });
    const buena = vista();
    expect(limpiarVista({ ...buena, respuesta: "París" })).toEqual(buena);
    const errores = [{ paso: "otro" }, { cartas: [] }, { carta: 30 }, { categorias: ["x"] }, { enJuego: 5 }, { valor: 9 }];
    for (const error of errores) expect(limpiarVista({ ...buena, ...error }), JSON.stringify(error)).toBeNull();
  });
});
