/* Entrada de la página del móvil. No debe importar el banco de preguntas ni la sesión: se sirve por la red. */
import { mount } from "svelte";
import Movil from "./Movil.svelte";
import "./estilos/fuentes.css";
import "./estilos/decorados.css";
import "./estilos/estilos.css";
import "./estilos/movil.css";
import "./estilos/grupo.css";
import "./estilos/pulsadores.css";

const destino = document.getElementById("app");
if (!destino) throw new Error("Falta el elemento #app");

mount(Movil, { target: destino });
