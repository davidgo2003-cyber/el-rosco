import { describe, expect, it } from "vitest";
import { sortearOnce } from "../datos/futbol";
import { limpiarVista } from "../../electron/vista.js";
import { BANCO_LOCAL, sortearRosco } from "../datos/banco";
import { crearMotor } from "../motor/motor";
import { crearVista, verDesde } from "./vista";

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

describe("duelo", () => {
  const otras = sortearRosco([BANCO_LOCAL.filter((p) => !preguntas.includes(p))]);
  const letras = preguntas.map((p) => p.letra);
  const preparar = () => {
    const motor = crearMotor(() => 0);
    motor.enviar({ tipo: "configurar", letras, duelo: { empieza: 0 } });
    motor.enviar({ tipo: "empezar" });
    return {
      motor,
      vista: () => {
        const estado = motor.obtenerEstado();
        const [suyas, rival] = estado.duelo?.turno === 1 ? [otras, preguntas] : [preguntas, otras];
        const [yo, otro] = estado.duelo?.turno === 1 ? ["Luis", "Ana"] : ["Ana", "Luis"];
        return crearVista(estado, suyas, yo!, undefined, false, { nombre: otro!, preguntas: rival! });
      }
    };
  };
  const todas = [...preguntas, ...otras];
  const seEscapaAlgo = (dato: unknown) => todas.some((p) => JSON.stringify(dato).includes(p.definicion));

  it("enseña a los dos en su orden y no lleva definiciones hasta el final", () => {
    const { motor, vista } = preparar();
    motor.enviar({ tipo: "fallo" });
    const v = vista();
    expect(v).toMatchObject({ nombre: "Luis", duelo: { turno: 1, cambio: true, ganador: null } });
    expect(v.duelo?.jugadores.map((j) => j.nombre)).toEqual(["Ana", "Luis"]);
    expect(seEscapaAlgo(v)).toBe(false);
    expect(limpiarVista(v)).toEqual(v);
    const deAna = verDesde(v, 0);
    expect(deAna.nombre).toBe("Ana");
    expect(deAna.rosco[0]?.estado).toBe("fallo");
    expect(verDesde(v, 1)).toBe(v);

    for (let i = 0; i < 200; i++) motor.enviar({ tipo: i % 2 ? "fallo" : "reanudar" });
    const final = vista();
    expect(final).toMatchObject({ fase: "fin", duelo: { ganador: "empate" } });
    expect(final.duelo?.jugadores.map((j) => j.repaso?.[0]?.respuesta)).toEqual([
      preguntas[0]?.respuesta,
      otras[0]?.respuesta
    ]);
    expect(limpiarVista(final)).toEqual(final);
    // Con la partida en marcha, el proceso principal no deja pasar el repaso de ninguno
    expect(seEscapaAlgo(limpiarVista({ ...final, fase: "pausa" }))).toBe(false);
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
      { record: "sí" },
      { duelo: undefined },
      { formacion: "2-2-2" },
      { decorado: "otro" },
      { duelo: { turno: 2 } }
    ];
    for (const error of errores) expect(limpiarVista({ ...jugando(), ...error }), JSON.stringify(error)).toBeNull();
    for (const nada of [null, undefined, "hola", []]) expect(limpiarVista(nada)).toBeNull();
  });
});

it("en el fútbol lleva la formación, y la pista y el nombre solo al final", () => {
  const once = sortearOnce("4-3-3", "facil");
  const motor = crearMotor(() => 0);
  const ambiente = { tematica: "4-3-3", camara: "cerca", decorado: "retro", formacion: "4-3-3" } as const;
  const vista = () => crearVista(motor.obtenerEstado(), once, "Ana", ambiente);
  motor.enviar({ tipo: "configurar", letras: once.map((f) => f.letra) });
  motor.enviar({ tipo: "empezar" });
  for (const ficha of once) {
    const limpia = limpiarVista(vista());
    expect(limpia).toEqual(vista());
    expect(limpia).toMatchObject({ formacion: "4-3-3", decorado: "retro", tipoPista: null });
    expect(JSON.stringify(limpia)).not.toContain(ficha.definicion);
    expect(JSON.stringify(limpia)).not.toContain(ficha.respuesta);
    motor.enviar({ tipo: "fallo" });
  }
  expect((limpiarVista(vista()) as ReturnType<typeof vista>).repaso).toHaveLength(11);
});
