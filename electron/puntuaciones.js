// Revisa las puntuaciones que entran y salen del archivo del usuario.
const { esLista, esTexto } = require("./preguntas");

const MAX_PUNTUACIONES = 5000;
const LETRAS = 25;

const esEntero = (valor, minimo, maximo) => Number.isInteger(valor) && valor >= minimo && valor <= maximo;

/** Copia solo los campos conocidos de una partida, o devuelve null si alguno no es válido. */
function copiarPuntuacion(p) {
  if (p === null || typeof p !== "object") return null;
  const { id, jugador, fecha, modo, tematica, nivel, segundos, aciertos, fallos, restanteMs } = p;
  const valida =
    esTexto(id, 100) &&
    esTexto(jugador, 40) &&
    esTexto(fecha, 30) &&
    !Number.isNaN(Date.parse(fecha)) &&
    ["familiar", "individual"].includes(modo) &&
    esTexto(tematica, 60) &&
    ["facil", "mezclado", "dificil"].includes(nivel) &&
    esEntero(segundos, 1, 3600) &&
    esEntero(aciertos, 0, LETRAS) &&
    esEntero(fallos, 0, LETRAS - aciertos) &&
    esEntero(restanteMs, 0, segundos * 1000);
  return valida ? { id, jugador, fecha, modo, tematica, nivel, segundos, aciertos, fallos, restanteMs } : null;
}

/** Devuelve una copia limpia de las puntuaciones, o null si no son válidas. */
function limpiarPuntuaciones(dato) {
  if (dato === null || typeof dato !== "object" || !esLista(dato.partidas, MAX_PUNTUACIONES)) return null;
  const partidas = dato.partidas.map(copiarPuntuacion);
  return partidas.includes(null) ? null : { partidas };
}

module.exports = { limpiarPuntuaciones };
