import { expect, it } from "vitest";
import { limpiarVista } from "../../electron/vista";
import type { VistaPulsadores } from "../compartido/minijuegos";
import { crearPartidaPulsadores } from "../compartido/pulsadores";
import { GRUPO_VACIO, repartirCaras } from "../datos/grupo";
import { pulsadoresInicial, reducirPulsadores, type AccionPulsadores } from "../motor/pulsadores";
import { efectosDePulsadores } from "./pulsos";

const caras = repartirCaras(GRUPO_VACIO, ["Ana", "Luis"]);

function partida() {
  let estado = pulsadoresInicial();
  const vista = (): VistaPulsadores => ({
    minijuego: "pulsadores",
    decorado: "plato",
    fase: estado.fase as VistaPulsadores["fase"],
    sala: null,
    partida: crearPartidaPulsadores(estado, { respuesta: "SECRETO", definicion: "PREGUNTA" }, (id) => ({
      nombre: id,
      cara: caras[Number(id)]!,
      conectado: true
    }))
  });
  let antes: VistaPulsadores | null = null;
  return (...acciones: AccionPulsadores[]) => {
    for (const accion of acciones) estado = reducirPulsadores(estado, accion, 0);
    const ahora = vista();
    const sonidos = efectosDePulsadores(antes, ahora).map((e) => e.tipo);
    antes = ahora;
    return { sonidos, ahora };
  };
}

it("cada momento suena a lo suyo", () => {
  const jugar = partida();
  const pulsar = (jugador: string) => ({ tipo: "pulsar", jugador, numero: 0 }) as const;
  expect(jugar({ tipo: "configurar", jugadores: ["0", "1"], total: 1, resta: true, valor: 1 }, { tipo: "empezar" }).sonidos).toEqual(["empezar"]);
  expect(jugar(pulsar("0")).sonidos).toEqual(["casi"]);
  expect(jugar({ tipo: "abrir" }).sonidos).toEqual(["entrar"]);
  expect(jugar(pulsar("1")).sonidos).toEqual(["pulso"]);
  expect(jugar({ tipo: "fallo" }).sonidos).toEqual(["fallo"]);
  expect(jugar({ tipo: "corregir" }).sonidos).toEqual([]);
  expect(jugar({ tipo: "reanudar" }).sonidos).toEqual([]);
  expect(jugar({ tipo: "acierto" }).sonidos).toEqual(["acierto"]);
  expect(jugar({ tipo: "siguiente", valor: 1 }).sonidos).toEqual(["completado"]);
});

it("la revisión del proceso principal deja pasar la vista entera, y la respuesta solo con la pregunta resuelta", () => {
  const jugar = partida();
  const { ahora } = jugar({ tipo: "configurar", jugadores: ["0", "1"], total: 1, resta: true, valor: 1 }, { tipo: "empezar" }, { tipo: "abrir" });
  expect(limpiarVista(ahora)).toEqual(ahora);
  expect(JSON.stringify(ahora)).not.toMatch(/SECRETO|PREGUNTA/);
  const colada = { ...ahora, partida: { ...ahora.partida, ultima: { jugador: 0, puntos: 1, respuesta: "SECRETO", definicion: "PREGUNTA" }, extra: 1 } };
  expect(limpiarVista(colada)).toEqual(ahora);
  const resuelta = jugar({ tipo: "nadie" }).ahora;
  expect(limpiarVista(resuelta)).toEqual(resuelta);
  expect(limpiarVista({ ...ahora, partida: { ...ahora.partida, paso: "otro" } })).toBeNull();
});
