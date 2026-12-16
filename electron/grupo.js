// Revisa los jugadores y equipos que entran y salen del archivo del usuario, y cómo se dibujan.
const { esLista, esTexto } = require("./preguntas");

const COLORES = ["celeste", "azul", "violeta", "rosa", "naranja", "turquesa", "marron", "gris"];
const AVATARES = [
  "zorro", "buho", "gato", "oso", "pinguino", "reno", "conejo", "panda", "koala", "pulpo", "leon", "robot"
];
const MAX_GRUPO = 40;

/** Color y avatar, o null si no tiene. */
const esCara = (c) => c === null || (typeof c === "object" && COLORES.includes(c.color) && AVATARES.includes(c.avatar));
const copiarCara = (c) => c && { color: c.color, avatar: c.avatar };

function copiarJugador(j) {
  const valido = j !== null && typeof j === "object" && esTexto(j.id, 100) && esTexto(j.nombre, 16) && esCara(j);
  return valido ? { id: j.id, nombre: j.nombre, color: j.color, avatar: j.avatar } : null;
}

function copiarEquipo(e) {
  const copia = copiarJugador(e);
  const valido = copia && esLista(e.miembros, MAX_GRUPO) && e.miembros.every((id) => esTexto(id, 100));
  return valido ? { ...copia, miembros: [...e.miembros] } : null;
}

/** Devuelve una copia limpia de los jugadores y equipos, o null si algo no es válido. */
function limpiarGrupo(dato) {
  if (dato === null || typeof dato !== "object") return null;
  if (!esLista(dato.jugadores, MAX_GRUPO) || !esLista(dato.equipos, MAX_GRUPO)) return null;
  const jugadores = dato.jugadores.map(copiarJugador);
  const equipos = dato.equipos.map(copiarEquipo);
  return jugadores.includes(null) || equipos.includes(null) ? null : { jugadores, equipos };
}

module.exports = { AVATARES, COLORES, copiarCara, esCara, limpiarGrupo };
