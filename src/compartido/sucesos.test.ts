import { beforeEach, expect, it } from "vitest";
import { LETRAS } from "../datos/letras";
import { crearMotor, type Motor } from "../motor/motor";
import type { Accion } from "../motor/tipos";
import { detectarSucesos, type Suceso } from "./sucesos";
import { crearVista, type VistaPublica } from "./vista";

let hora: number;
let motor: Motor;
let sucesos: Suceso[];

beforeEach(() => {
  hora = 0;
  sucesos = [];
  motor = crearMotor(() => hora);
  let previa: VistaPublica | null = null;
  motor.suscribir((estado) => {
    const vista = crearVista(estado, [], "");
    sucesos.push(...detectarSucesos(previa, vista));
    previa = vista;
  });
});

const enviar = (...tipos: Exclude<Accion["tipo"], "configurar">[]) => tipos.forEach((tipo) => motor.enviar({ tipo }));
const preparar = (letras = 3, segundos = 150) =>
  motor.enviar({ tipo: "configurar", letras: LETRAS.slice(0, letras), configuracion: { duracionMs: segundos * 1000 } });
const correr = (segundos: number) => {
  for (let i = 0; i < segundos * 10; i++) {
    hora += 100;
    enviar("tick");
  }
};

it("avisa una vez de cada jugada, con su letra", () => {
  preparar();
  enviar("empezar", "acierto", "pasar", "fallo");
  expect(sucesos).toEqual([
    { tipo: "empezar" },
    { tipo: "acierto", indice: 0 },
    { tipo: "pasar", indice: 1 },
    { tipo: "fallo", indice: 2 }
  ]);
});

it("no avisa al deshacer, pausar, continuar ni preparar otra partida", () => {
  preparar();
  enviar("empezar", "acierto", "pasar");
  sucesos.length = 0;
  enviar("deshacer", "deshacer", "pausar", "deshacer", "reanudar", "tick");
  expect(sucesos).toEqual([]);
});

it("una jugada hecha después de deshacer vuelve a avisar", () => {
  preparar();
  enviar("empezar", "fallo", "deshacer", "acierto");
  expect(sucesos.at(-1)).toEqual({ tipo: "acierto", indice: 0 });
});

it("hace un tic por segundo en los últimos 10, se calla en pausa y acaba con el aviso de tiempo", () => {
  preparar(3, 12);
  enviar("empezar");
  correr(5);
  enviar("pausar");
  correr(5);
  enviar("reanudar");
  correr(7);
  const tics = sucesos.flatMap((s) => (s.tipo === "tic" ? [s.segundos] : []));
  expect(tics).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  expect(sucesos.at(-1)).toEqual({ tipo: "tiempo" });
  expect(sucesos.filter((s) => s.tipo === "tiempo")).toHaveLength(1);
});

it("distingue el rosco completado del pleno", () => {
  preparar();
  enviar("empezar", "acierto", "fallo", "acierto");
  expect(sucesos.slice(-2)).toEqual([
    { tipo: "acierto", indice: 2 },
    { tipo: "completado", pleno: false }
  ]);
  preparar();
  enviar("empezar", "acierto", "acierto", "acierto");
  expect(sucesos.at(-1)).toEqual({ tipo: "completado", pleno: true });
});

it("no avisa de nada al recibir la primera vista", () => {
  preparar();
  enviar("empezar", "acierto");
  expect(detectarSucesos(null, crearVista(motor.obtenerEstado(), [], ""))).toEqual([]);
});

it("en un duelo, cambiar de turno no es un tic, y agotar el tiempo avisa aunque siga el otro", () => {
  const letras = LETRAS.slice(0, 2);
  let previa: VistaPublica | null = null;
  sucesos = [];
  motor = crearMotor(() => hora);
  motor.suscribir((estado) => {
    const vista = crearVista(estado, [], "", undefined, false, { nombre: "", preguntas: [] });
    sucesos.push(...detectarSucesos(previa, vista));
    previa = vista;
  });
  motor.enviar({ tipo: "configurar", letras, configuracion: { duracionMs: 5000 }, duelo: { empieza: 0 } });
  enviar("empezar");
  hora += 4900;
  enviar("tick", "fallo", "reanudar", "pasar");
  expect(sucesos.map((s) => s.tipo)).toEqual(["empezar", "tic", "fallo", "pasar"]);
  enviar("reanudar");
  hora += 200;
  enviar("tick");
  expect(sucesos.slice(4)).toEqual([{ tipo: "tiempo" }]);
});
