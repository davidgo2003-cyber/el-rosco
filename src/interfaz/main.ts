import { mount } from "svelte";
import { LETRAS } from "../datos/letras";
import { crearMotor } from "../motor/motor";
import Aplicacion from "./Aplicacion.svelte";
import "./estilos/fuentes.css";
import "./estilos/estilos.css";

const destino = document.getElementById("app");
if (!destino) throw new Error("Falta el elemento #app");

const motor = crearMotor(() => performance.now());

// Hasta que llegue la pantalla de inicio (Fase 1), la partida se prepara al abrir
motor.enviar({ tipo: "configurar", letras: LETRAS });

mount(Aplicacion, { target: destino, props: { motor } });
