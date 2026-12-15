import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista.js";
import { BANCO_LOCAL, sortearRosco } from "../datos/banco";
import { crearMotor } from "../motor/motor";
import { crearVista } from "./vista";

const preguntas = sortearRosco([BANCO_LOCAL]);

function preparar() {
  let hora = 0;
  const motor = crearMotor(() => hora);
  motor.enviar({ tipo: "configurar", letras: preguntas.map((p) => p.letra) });
  return {
    motor,
    avanzar: (ms: number) => (hora += ms),
    vista: () => crearVista(motor.obtenerEstado(), preguntas, "Ana", { tematica: "cine", camara: "inclina" })
  };
}

const seEscapa = (dato: unknown) => {
  const texto = JSON.stringify(dato);
  return preguntas.some((p) => texto.includes(p.definicion) || texto.includes(p.respuesta));
};

describe("vista del concursante", () => {
  it("no lleva definiciones ni respuestas en ningún momento de la partida", () => {
    const { motor, vista } = preparar();
    expect(seEscapa(vista())).toBe(false);
    motor.enviar({ tipo: "empezar" });
    for (let i = 0; i < 24; i++) {
      expect(vista().tipoPista).toBe(preguntas[i]?.tipo);
      expect(seEscapa(vista())).toBe(false);
      motor.enviar({ tipo: "fallo" });
    }
    motor.enviar({ tipo: "pausar" });
    expect(vista().tipoPista).toBeNull();
    expect(seEscapa(vista())).toBe(false);
  });

  it("al final incluye el repaso de las falladas y pendientes", () => {
    const { motor, avanzar, vista } = preparar();
    motor.enviar({ tipo: "empezar" });
    motor.enviar({ tipo: "acierto" });
    motor.enviar({ tipo: "fallo" });
    avanzar(150_000);
    motor.enviar({ tipo: "tick" });
    const final = vista();
    expect(final.repaso).toHaveLength(24);
    expect(final.repaso?.[0]).toEqual({
      letra: "B",
      estado: "fallo",
      respuesta: preguntas[1]?.respuesta,
      definicion: preguntas[1]?.definicion
    });
    expect(limpiarVista(final)).toEqual(final);
  });

  it("solo cambia una vez por segundo aunque el reloj avise más", () => {
    const { motor, avanzar, vista } = preparar();
    motor.enviar({ tipo: "empezar" });
    const vistas = new Set<string>();
    for (let i = 0; i < 20; i++) {
      avanzar(100);
      motor.enviar({ tipo: "tick" });
      vistas.add(JSON.stringify(vista()));
    }
    expect(vistas.size).toBeLessThanOrEqual(3);
  });
});

describe("revisión en el proceso principal", () => {
  const jugando = () => {
    const { motor, vista } = preparar();
    motor.enviar({ tipo: "empezar" });
    return vista();
  };

  it("deja pasar una vista correcta sin cambiarla", () => {
    expect(limpiarVista(jugando())).toEqual(jugando());
    expect(limpiarVista(crearVista(crearMotor(() => 0).obtenerEstado(), [], ""))?.fase).toBe("configuracion");
  });

  it("quita los datos que no tocan", () => {
    const secreto = preguntas[0]!;
    const sucia = {
      ...jugando(),
      definicion: secreto.definicion,
      rosco: preguntas.map((p) => ({ ...p, estado: "pendiente" })),
      repaso: [{ letra: "A", estado: "fallo", respuesta: secreto.respuesta, definicion: secreto.definicion }]
    };
    expect(seEscapa(sucia)).toBe(true);
    expect(seEscapa(limpiarVista(sucia))).toBe(false);
  });

  it("rechaza vistas mal formadas", () => {
    const errores = [
      { fase: "otra" },
      { segundos: -1 },
      { segundos: "10" },
      { actual: 25 },
      { nombre: "x".repeat(41) },
      { rosco: [{ letra: "<b>", estado: "pendiente" }] },
      { rosco: [null] },
      { rosco: Array(26).fill({ letra: "A", estado: "pendiente" }) },
      { tipoPista: "Ancla" },
      { jugadas: -1 },
      { ultimaJugada: { tipo: "Ancla", indice: 0 } },
      { ultimaJugada: { tipo: "acierto", indice: 25 } },
      { ultimaJugada: undefined },
      { repaso: "todo" },
      { record: "sí" }
    ];
    for (const error of errores) expect(limpiarVista({ ...jugando(), ...error }), JSON.stringify(error)).toBeNull();
    for (const nada of [null, undefined, "hola", []]) expect(limpiarVista(nada)).toBeNull();
  });
});
