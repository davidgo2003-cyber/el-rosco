import { mount } from "svelte";
import { BANCO_LOCAL } from "../datos/banco";
import { crearMotor } from "../motor/motor";
import Aplicacion from "./Aplicacion.svelte";
import { conectarReloj } from "./reloj";
import { crearSesion } from "./sesion";
import "./estilos/fuentes.css";
import "./estilos/estilos.css";

const destino = document.getElementById("app");
if (!destino) throw new Error("Falta el elemento #app");

const motor = crearMotor(() => performance.now());
const sesion = crearSesion(motor, BANCO_LOCAL);
conectarReloj(motor);

mount(Aplicacion, { target: destino, props: { sesion } });
