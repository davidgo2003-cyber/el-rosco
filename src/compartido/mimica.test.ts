import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { crearMotorDe } from "../motor/motor";
import { mimicaInicial, reducirMimica } from "../motor/mimica";
import { crearVistaMimica, type VistaMimica } from "./mimica";

const equipos = [
  { nombre: "Ana", cara: { color: "azul", avatar: "robot" } },
  { nombre: "Luis", cara: { color: "rosa", avatar: "robot" } }
] as const;
const mazo = ["Perro", "Gato", "Paraguas", "Escoba"].map((palabra) => ({ palabra, categoria: "Cosas" }));

function partida() {
  let hora = 0;
  const motor = crearMotorDe(mimicaInicial(), reducirMimica, () => hora);
  const vista = () => crearVistaMimica(motor.obtenerEstado(), equipos, mazo, "plato")!;
  motor.enviar({ tipo: "configurar", equipos: ["a", "l"], turnos: 1, segundos: 60 });
  motor.enviar({ tipo: "empezar" });
  motor.enviar({ tipo: "arrancar" });
  return { motor, vista, pasar: (ms: number) => ((hora += ms), motor.enviar({ tipo: "tick" })) };
}

describe("Mímica en la pantalla grande", () => {
  it("se ven la categoría y las acertadas, nunca la palabra en juego", () => {
    const { motor, vista } = partida();
    motor.enviar({ tipo: "acierto" });
    motor.enviar({ tipo: "pasar" });
    const limpia = limpiarVista(vista());
    expect(limpia).toEqual(vista());
    expect(limpia).toMatchObject({ categoria: "Cosas", aciertos: ["Perro"], pasadas: null, enElAire: null });
    const texto = JSON.stringify(limpia);
    expect(texto).not.toContain("Gato");
    expect(texto).not.toContain("Paraguas");
  });

  it("al acabar el turno enseña las pasadas y la que se quedó en el aire", () => {
    const { motor, vista, pasar } = partida();
    motor.enviar({ tipo: "pasar" });
    pasar(60_000);
    const limpia = limpiarVista(vista()) as VistaMimica;
    expect(limpia).toEqual(vista());
    expect(limpia).toMatchObject({ paso: "resultado", categoria: "", pasadas: ["Perro"], enElAire: "Gato" });
  });

  it("no deja pasar la palabra a destiempo ni vistas mal formadas", () => {
    const { vista } = partida();
    const buena = vista();
    expect(limpiarVista({ ...buena, palabra: "Gato" })).toEqual(buena);
    expect(limpiarVista({ ...buena, pasadas: ["Gato"], enElAire: "Gato" })).toEqual(buena);
    const errores = [{ paso: "otro" }, { equipos: [buena.equipos[0]] }, { enJuego: 5 }, { aciertos: "todo" }, { segundos: -1 }, { ganadores: [9] }];
    for (const error of errores) expect(limpiarVista({ ...buena, ...error }), JSON.stringify(error)).toBeNull();
  });
});
