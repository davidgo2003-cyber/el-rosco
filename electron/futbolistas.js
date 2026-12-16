// Revisa los futbolistas propios que entran y salen del archivo del usuario.
// Aquí se comprueban los tipos y tamaños; las reglas del juego están en src/datos/futbol.ts.
const { esLista, esTexto } = require("./preguntas");

const MAX_FUTBOLISTAS = 5000;
const PUESTOS = [
  "portero",
  "lateral derecho",
  "lateral izquierdo",
  "central",
  "medio",
  "extremo derecho",
  "extremo izquierdo",
  "delantero"
];

/** Copia solo los campos conocidos de un futbolista, o devuelve null si alguno no es válido. */
function copiarFutbolista(f) {
  if (f === null || typeof f !== "object") return null;
  const { id, puesto, nombre, alternativas, pista, dificultad, tema } = f;
  const valido =
    esTexto(id, 100) &&
    PUESTOS.includes(puesto) &&
    esTexto(nombre, 100) &&
    esLista(alternativas, 20) &&
    alternativas.every((a) => esTexto(a, 100)) &&
    esTexto(pista, 400) &&
    [1, 2, 3].includes(dificultad) &&
    esTexto(tema, 60);
  return valido ? { id, puesto, nombre, alternativas: [...alternativas], pista, dificultad, tema } : null;
}

/** Devuelve una copia limpia de los futbolistas, o null si no son válidos. */
function limpiarFutbolistas(dato) {
  if (dato === null || typeof dato !== "object" || !esLista(dato.futbolistas, MAX_FUTBOLISTAS)) return null;
  const futbolistas = dato.futbolistas.map(copiarFutbolista);
  return futbolistas.includes(null) ? null : { futbolistas };
}

module.exports = { limpiarFutbolistas, PUESTOS };
