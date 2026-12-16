// Revisa la vista de cada minijuego antes de mandarla a la pantalla del concursante.
// Igual que en vista.js, solo pasan los campos conocidos.
const FASES = ["configuracion", "listo", "jugando", "pausa", "fin"];
const UVAS = ["pendiente", "comida", "perdida"];
const TIPOS = ["empieza", "contiene"];
const CAMPANADAS = 12;

const esTexto = (valor, maximo) => typeof valor === "string" && valor.length <= maximo;
const esEntero = (valor, minimo, maximo) => Number.isInteger(valor) && valor >= minimo && valor <= maximo;
const esPista = (p) => typeof p === "object" && /^\p{Lu}$/u.test(p.letra) && TIPOS.includes(p.tipo);
const esPerdida = (r) =>
  r !== null &&
  typeof r === "object" &&
  esEntero(r.campanada, 1, CAMPANADAS) &&
  esTexto(r.respuesta, 100) &&
  esTexto(r.definicion, 400);

function limpiarCampanadas({ fase, uvas, actual, espera, segundos, duracion, pista, repaso }) {
  const valida =
    FASES.includes(fase) &&
    Array.isArray(uvas) &&
    uvas.length === CAMPANADAS &&
    uvas.every((uva) => UVAS.includes(uva)) &&
    (actual === null || esEntero(actual, 0, CAMPANADAS - 1)) &&
    typeof espera === "boolean" &&
    esEntero(segundos, 0, 60) &&
    esEntero(duracion, 1, 60) &&
    (pista === null || esPista(pista)) &&
    (repaso === null || (Array.isArray(repaso) && repaso.length <= CAMPANADAS && repaso.every(esPerdida)));
  if (!valida) return null;

  return {
    fase,
    uvas: [...uvas],
    actual,
    espera,
    segundos,
    duracion,
    pista: pista && { letra: pista.letra, tipo: pista.tipo },
    // Lleva respuestas: solo pasa con la partida acabada
    repaso:
      fase === "fin" && repaso
        ? repaso.map(({ campanada, respuesta, definicion }) => ({ campanada, respuesta, definicion }))
        : null
  };
}

const LIMPIAR = new Map([["campanadas", limpiarCampanadas]]);

/** Devuelve una copia limpia, o null si no es válida. El decorado ya llega comprobado. */
function limpiarMinijuego(dato, decorado) {
  const limpia = LIMPIAR.get(dato.minijuego)?.(dato);
  return limpia ? { minijuego: dato.minijuego, decorado, ...limpia } : null;
}

module.exports = { limpiarMinijuego };
