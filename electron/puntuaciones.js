// Revisa las puntuaciones que entran y salen del archivo del usuario.
const { esLista, esTexto } = require("./preguntas");

const MAX_PUNTUACIONES = 5000;
const LETRAS = 25;

const esEntero = (valor, minimo, maximo) => Number.isInteger(valor) && valor >= minimo && valor <= maximo;

const esDuelo = (d) =>
  d !== null && typeof d === "object" && esTexto(d.rival, 40) && ["gana", "pierde", "empata"].includes(d.resultado);

/** Letras o posiciones acertadas y falladas: tantas como aciertos y fallos, y sin repetir. */
const sonCasillas = (c, aciertos, fallos) =>
  c !== null &&
  typeof c === "object" &&
  esLista(c.bien, LETRAS) &&
  esLista(c.mal, LETRAS) &&
  c.bien.length === aciertos &&
  c.mal.length === fallos &&
  [...c.bien, ...c.mal].every((letra) => typeof letra === "string" && /^[A-ZÑ]{1,3}$/.test(letra)) &&
  new Set([...c.bien, ...c.mal]).size === aciertos + fallos;

/** Copia solo los campos conocidos de una partida, o devuelve null si alguno no es válido. */
function copiarPuntuacion(p) {
  if (p === null || typeof p !== "object") return null;
  const { id, jugador, fecha, juego, modo, tematica, nivel, segundos, aciertos, fallos, restanteMs, casillas, duelo } = p;
  const valida =
    esTexto(id, 100) &&
    esTexto(jugador, 40) &&
    esTexto(fecha, 30) &&
    !Number.isNaN(Date.parse(fecha)) &&
    (juego === undefined || juego === "futbol") &&
    ["familiar", "individual", "duelo"].includes(modo) &&
    esTexto(tematica, 60) &&
    ["facil", "mezclado", "dificil"].includes(nivel) &&
    esEntero(segundos, 1, 3600) &&
    esEntero(aciertos, 0, LETRAS) &&
    esEntero(fallos, 0, LETRAS - aciertos) &&
    esEntero(restanteMs, 0, segundos * 1000) &&
    (casillas === undefined || sonCasillas(casillas, aciertos, fallos)) &&
    (duelo === undefined || esDuelo(duelo));
  if (!valida) return null;

  const copia = { id, jugador, fecha, modo, tematica, nivel, segundos, aciertos, fallos, restanteMs };
  if (juego) copia.juego = juego;
  if (casillas) copia.casillas = { bien: [...casillas.bien], mal: [...casillas.mal] };
  return duelo ? { ...copia, duelo: { rival: duelo.rival, resultado: duelo.resultado } } : copia;
}

/** Devuelve una copia limpia de las puntuaciones, o null si no son válidas. */
function limpiarPuntuaciones(dato) {
  if (dato === null || typeof dato !== "object" || !esLista(dato.partidas, MAX_PUNTUACIONES)) return null;
  const partidas = dato.partidas.map(copiarPuntuacion);
  return partidas.includes(null) ? null : { partidas };
}

module.exports = { limpiarPuntuaciones };
