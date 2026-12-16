import { describe, expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import { BANCO_LOCAL, gruposPara, sortearRapidas } from "../datos/banco";
import { CAMPANADAS, campanadasIniciales, reducirCampanadas } from "../motor/campanadas";
import { crearMotorDe } from "../motor/motor";
import { crearVistaCampanadas } from "./minijuegos";

const grupos = gruposPara(BANCO_LOCAL, { tematica: "navidad", nivel: "facil" });

describe("doce campanadas en la pantalla del concursante", () => {
  it("solo enseña la letra, y las respuestas perdidas al final", () => {
    let hora = 0;
    const preguntas = sortearRapidas(grupos, CAMPANADAS);
    const motor = crearMotorDe(campanadasIniciales(), reducirCampanadas, () => hora);
    const vista = () => crearVistaCampanadas(motor.obtenerEstado(), preguntas, "navidad");
    motor.enviar({ tipo: "configurar", duracionMs: 10_000 });
    expect(limpiarVista(vista())).toEqual(vista());
    motor.enviar({ tipo: "empezar" });
    for (const [i, { letra, tipo, definicion, respuesta }] of preguntas.entries()) {
      const limpia = limpiarVista(vista());
      expect(limpia).toEqual(vista());
      expect(limpia).toMatchObject({ actual: i, pista: { letra, tipo }, repaso: null });
      expect(JSON.stringify(limpia)).not.toContain(definicion);
      expect(JSON.stringify(limpia)).not.toContain(`"${respuesta}"`);
      hora += 5000;
      motor.enviar({ tipo: i < 4 ? "fallo" : "acierto" });
    }
    expect(limpiarVista(vista())).toEqual(vista());
    expect(vista().repaso?.map((r) => r.respuesta)).toEqual(preguntas.slice(0, 4).map((p) => p.respuesta));
  });

  it("no deja pasar campos desconocidos, respuestas a destiempo ni vistas mal formadas", () => {
    const buena = crearVistaCampanadas({ ...campanadasIniciales(), fase: "jugando" }, [], "navidad");
    const repaso = [{ campanada: 1, respuesta: "Turrón", definicion: "Dulce" }];
    expect(limpiarVista({ ...buena, repaso, respuesta: "Turrón" })).toEqual(buena);
    const errores = [
      { minijuego: "otro" },
      { minijuego: "toString" },
      { decorado: "otro" },
      { fase: "otra" },
      { uvas: [] },
      { uvas: Array(12).fill("verde") },
      { actual: 12 },
      { segundos: -1 },
      { duracion: 0 },
      { espera: 1 },
      { pista: { letra: "Turrón", tipo: "empieza" } },
      { pista: undefined },
      { repaso: "todo" },
      { repaso: [null] }
    ];
    for (const error of errores) expect(limpiarVista({ ...buena, ...error }), JSON.stringify(error)).toBeNull();
  });
});

describe("sorteo rápido", () => {
  it("da 12 letras distintas y prefiere las preguntas que no han salido", () => {
    const primera = sortearRapidas(grupos, CAMPANADAS);
    expect(new Set(primera.map((p) => p.letra)).size).toBe(CAMPANADAS);
    expect(primera.every((p) => p.tematica === "navidad" && p.dificultad === 1)).toBe(true);
    const segunda = sortearRapidas(grupos, CAMPANADAS, primera.map((p) => p.id));
    expect(segunda.some((p) => primera.includes(p))).toBe(false);
  });
});
