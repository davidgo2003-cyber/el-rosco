import { mount } from "svelte";
import { BANCO_LOCAL } from "../datos/banco";
import { crearMotor } from "../motor/motor";
import Aplicacion from "./Aplicacion.svelte";
import { crearBiblioteca } from "./biblioteca";
import { crearMarcador } from "./marcador";
import { guardarVistas, leerVistas } from "./preferencias";
import { conectarReloj } from "./reloj";
import { crearSesion } from "./sesion";
import { crearVestuario } from "./vestuario";
import "./estilos/fuentes.css";
import "./estilos/decorados.css";
import "./estilos/estilos.css";
import "./estilos/futbol.css";
import "./estilos/campanadas.css";
import "./estilos/mecha.css";
import "./estilos/preguntas.css";
import "./estilos/menu.css";
import "./estilos/estadisticas.css";

const destino = document.getElementById("app");
if (!destino) throw new Error("Falta el elemento #app");

const motor = crearMotor(() => performance.now());
const biblioteca = crearBiblioteca(BANCO_LOCAL, window.presentador);
void biblioteca.cargar();
const vestuario = crearVestuario(window.presentador);
void vestuario.cargar();
const memoria = { leer: leerVistas, guardar: guardarVistas };
const sesion = crearSesion(motor, biblioteca.banco, BANCO_LOCAL, memoria, vestuario.propios);
const marcador = crearMarcador(motor, sesion.ajustes, window.presentador);
void marcador.cargar();
conectarReloj(motor);

mount(Aplicacion, { target: destino, props: { sesion, biblioteca, marcador, vestuario } });
