/* Entrada de la pantalla del concursante. No debe importar el banco de preguntas ni la sesión. */
import { mount } from "svelte";
import Concursante from "./Concursante.svelte";
import "./estilos/fuentes.css";
import "./estilos/decorados.css";
import "./estilos/estilos.css";
import "./estilos/futbol.css";
import "./estilos/campanadas.css";
import "./estilos/mecha.css";
import "./estilos/pulsadores.css";
import "./estilos/subasta.css";
import "./estilos/mimica.css";
import "./estilos/desactiva.css";
import "./estilos/enigma.css";
import "./estilos/alturas.css";
import "./estilos/precio.css";
import "./estilos/grupo.css";
import "./estilos/arbol.css";

const destino = document.getElementById("app");
if (!destino) throw new Error("Falta el elemento #app");

mount(Concursante, { target: destino });
