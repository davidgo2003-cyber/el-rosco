import { beforeEach, describe, expect, it, vi } from "vitest";
import { LETRAS } from "../datos/letras";
import { crearMotor, type Motor } from "./motor";
import { contarLetras, segundosRestantes } from "./partida";
import type { Accion, Configuracion } from "./tipos";

let hora: number;
let motor: Motor;

beforeEach(() => {
  hora = 5_000;
  motor = crearMotor(() => hora);
});

const estado = () => motor.obtenerEstado();
const letraActual = () => {
  const { actual, rosco } = estado();
  return actual === null ? null : rosco[actual]?.letra;
};
const enviar = (...tipos: Exclude<Accion["tipo"], "configurar">[]) =>
  tipos.forEach((tipo) => motor.enviar({ tipo }));

function empezar(configuracion: Partial<Configuracion> = {}, letras = LETRAS.slice(0, 3)) {
  motor.enviar({ tipo: "configurar", letras, configuracion });
  enviar("empezar");
}

describe("preparación", () => {
  it("empieza en configuración y pasa a listo con 150 s y 25 letras pendientes", () => {
    expect(estado().fase).toBe("configuracion");
    motor.enviar({ tipo: "configurar", letras: LETRAS });
    expect(estado().fase).toBe("listo");
    expect(segundosRestantes(estado())).toBe(150);
    expect(contarLetras(estado().rosco)).toEqual({ pendiente: 25, acierto: 0, fallo: 0 });
    expect(letraActual()).toBe("A");
  });

  it("no gasta tiempo hasta pulsar Empezar", () => {
    motor.enviar({ tipo: "configurar", letras: LETRAS });
    hora += 60_000;
    enviar("tick", "empezar");
    hora += 1_000;
    enviar("tick");
    expect(estado().restanteMs).toBe(149_000);
  });

  it("rechaza un rosco vacío o una duración que no es válida", () => {
    expect(() => motor.enviar({ tipo: "configurar", letras: [] })).toThrow(RangeError);
    for (const duracionMs of [0, -1, NaN, Infinity]) {
      expect(() =>
        motor.enviar({ tipo: "configurar", letras: LETRAS, configuracion: { duracionMs } })
      ).toThrow(RangeError);
    }
    expect(estado().fase).toBe("configuracion");
  });
});

describe("jugadas y vueltas", () => {
  it("acierto y fallo marcan la letra y avanzan", () => {
    empezar();
    enviar("acierto");
    expect(letraActual()).toBe("B");
    enviar("fallo");
    expect(letraActual()).toBe("C");
    expect(estado().rosco.map((c) => c.estado)).toEqual(["acierto", "fallo", "pendiente"]);
  });

  it("en la segunda vuelta solo visita las pendientes", () => {
    empezar();
    enviar("pasar", "acierto", "pasar");
    expect(letraActual()).toBe("A");
    enviar("pasar");
    expect(letraActual()).toBe("C");
  });

  it("si solo queda una pendiente, pasar vuelve a ella", () => {
    empezar();
    enviar("acierto", "acierto", "pasar");
    expect(letraActual()).toBe("C");
    expect(estado().fase).toBe("jugando");
  });

  it("termina cuando no quedan pendientes", () => {
    empezar();
    enviar("acierto", "fallo", "acierto");
    expect(estado()).toMatchObject({ fase: "fin", motivoFin: "completado", actual: null });
    expect(contarLetras(estado().rosco)).toEqual({ pendiente: 0, acierto: 2, fallo: 1 });
  });
});

describe("tiempo", () => {
  it("usa la hora real aunque lleguen pocos ticks", () => {
    empezar();
    hora += 42_300;
    enviar("tick");
    expect(estado().restanteMs).toBe(107_700);
    expect(segundosRestantes(estado())).toBe(108);
  });

  it("termina al agotarse y no acepta una jugada que llega tarde", () => {
    empezar({ duracionMs: 10_000 });
    hora += 10_000;
    enviar("acierto");
    expect(estado()).toMatchObject({ fase: "fin", motivoFin: "tiempo", restanteMs: 0 });
    expect(contarLetras(estado().rosco).acierto).toBe(0);
  });

  it("acepta una jugada en el último milisegundo", () => {
    empezar({ duracionMs: 10_000 });
    hora += 9_999;
    enviar("acierto");
    expect(contarLetras(estado().rosco).acierto).toBe(1);
    expect(segundosRestantes(estado())).toBe(1);
  });

  it("no suma tiempo si el reloj retrocede", () => {
    empezar();
    hora -= 3_000;
    enviar("tick");
    expect(estado().restanteMs).toBe(150_000);
  });
});

describe("pausa", () => {
  it("congela el tiempo, conserva las fracciones y bloquea las jugadas", () => {
    empezar();
    hora += 1_250;
    enviar("pausar");
    hora += 60_000;
    enviar("tick", "acierto");
    expect(estado()).toMatchObject({ fase: "pausa", motivoPausa: "manual", restanteMs: 148_750 });
    expect(letraActual()).toBe("A");
    enviar("reanudar");
    hora += 750;
    enviar("tick");
    expect(estado()).toMatchObject({ fase: "jugando", motivoPausa: null, restanteMs: 148_000 });
  });

  it("pasar no detiene el tiempo por defecto", () => {
    empezar();
    enviar("pasar");
    hora += 1_000;
    enviar("tick");
    expect(estado()).toMatchObject({ fase: "jugando", restanteMs: 149_000 });
  });

  it("pasar detiene el tiempo si se configura", () => {
    empezar({ pasarDetieneTiempo: true });
    enviar("pasar");
    hora += 5_000;
    enviar("tick");
    expect(estado()).toMatchObject({ fase: "pausa", motivoPausa: "pasar", restanteMs: 150_000 });
    expect(letraActual()).toBe("B");
    enviar("reanudar");
    expect(estado().fase).toBe("jugando");
  });
});

describe("deshacer", () => {
  it("recupera la letra y el turno, pero no el tiempo", () => {
    empezar();
    enviar("fallo");
    hora += 2_000;
    enviar("deshacer");
    expect(letraActual()).toBe("A");
    expect(contarLetras(estado().rosco).pendiente).toBe(3);
    expect(estado()).toMatchObject({ fase: "jugando", restanteMs: 148_000, historial: [] });
  });

  it("deshace varias jugadas seguidas, también los pases", () => {
    empezar();
    enviar("acierto", "pasar", "fallo", "deshacer", "deshacer");
    expect(letraActual()).toBe("B");
    enviar("deshacer");
    expect(letraActual()).toBe("A");
    expect(contarLetras(estado().rosco).pendiente).toBe(3);
  });

  it("funciona en pausa sin reanudar la partida", () => {
    empezar();
    enviar("acierto", "pausar", "deshacer");
    expect(estado().fase).toBe("pausa");
    expect(letraActual()).toBe("A");
  });

  it("rescata la última jugada si cerró el rosco y vuelve en pausa", () => {
    empezar();
    enviar("acierto", "acierto", "fallo");
    hora += 30_000;
    enviar("deshacer");
    expect(estado()).toMatchObject({
      fase: "pausa",
      motivoPausa: "deshacer",
      motivoFin: null,
      restanteMs: 150_000
    });
    expect(letraActual()).toBe("C");
  });

  it("no revive una partida que acabó por tiempo", () => {
    empezar({ duracionMs: 1_000 });
    enviar("acierto");
    hora += 1_000;
    enviar("tick");
    const final = estado();
    enviar("deshacer");
    expect(estado()).toBe(final);
  });

  it("sin jugadas no hace nada", () => {
    empezar();
    const antes = estado();
    enviar("deshacer");
    expect(estado()).toBe(antes);
  });
});

describe("acciones no válidas y avisos", () => {
  it("ignora lo que no toca en cada fase", () => {
    enviar("empezar", "acierto", "pausar", "reanudar", "deshacer", "tick", "volver");
    expect(estado().fase).toBe("configuracion");

    empezar();
    const jugando = estado();
    motor.enviar({ tipo: "configurar", letras: LETRAS });
    enviar("empezar", "reanudar");
    expect(estado()).toBe(jugando);
  });

  it("permite jugar otra vez y volver al inicio", () => {
    empezar();
    enviar("acierto", "acierto", "acierto");
    motor.enviar({ tipo: "configurar", letras: LETRAS });
    expect(estado()).toMatchObject({ fase: "listo", historial: [], motivoFin: null });
    enviar("volver");
    expect(estado().fase).toBe("configuracion");
  });

  it("avisa al suscribirse y en cada cambio, hasta darse de baja", () => {
    const oyente = vi.fn();
    const baja = motor.suscribir(oyente);
    expect(oyente).toHaveBeenCalledTimes(1);
    enviar("acierto");
    expect(oyente).toHaveBeenCalledTimes(1);
    motor.enviar({ tipo: "configurar", letras: LETRAS });
    expect(oyente).toHaveBeenLastCalledWith(estado());
    baja();
    enviar("empezar");
    expect(oyente).toHaveBeenCalledTimes(2);
  });

  it("el estado se puede enviar como JSON sin perder nada", () => {
    empezar();
    enviar("acierto", "pasar");
    expect(JSON.parse(JSON.stringify(estado()))).toEqual(estado());
  });
});
