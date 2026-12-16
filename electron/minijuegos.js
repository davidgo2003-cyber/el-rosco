// Revisa la vista de cada minijuego antes de mandarla a la pantalla del concursante.
// Igual que en vista.js, solo pasan los campos conocidos.
const FASES = ["configuracion", "listo", "jugando", "pausa", "fin"];
const UVAS = ["pendiente", "comida", "perdida"];
const TIPOS = ["empieza", "contiene"];
const CAMPANADAS = 12;
const MIN_JUGADORES = 2;
const MAX_JUGADORES = 12;
const MAX_RESPUESTA = 60;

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

const esJugador = (j) =>
  j !== null &&
  typeof j === "object" &&
  esTexto(j.nombre, 16) &&
  typeof j.conectado === "boolean" &&
  esEntero(j.saludos, 0, Number.MAX_SAFE_INTEGER);

const esSala = (sala) =>
  typeof sala === "object" &&
  /^http:\/\/[\d.]{7,15}:\d{1,5}$/.test(sala.direccion) &&
  /^\d{4}$/.test(sala.codigo) &&
  Array.isArray(sala.jugadores) &&
  esEntero(sala.plazas, MIN_JUGADORES, MAX_JUGADORES) &&
  sala.jugadores.length <= sala.plazas &&
  sala.jugadores.every(esJugador);

const esParticipante = (j) =>
  j !== null && typeof j === "object" && esTexto(j.nombre, 16) && esEntero(j.vidas, 0, 9) && typeof j.conectado === "boolean";

/** Copia lo que se puede ver de una partida de «Mecha corta», o devuelve null. */
function limpiarPartidaMecha(partida, fase) {
  if (partida === null || typeof partida !== "object" || !Array.isArray(partida.jugadores)) return null;
  const { jugadores, vidas, turno, numero, espera, segundos, duracion, pista, ultima, intento, ganador } = partida;
  const esSitio = (sitio) => esEntero(sitio, 0, jugadores.length - 1);
  const valida =
    jugadores.length >= MIN_JUGADORES &&
    jugadores.length <= MAX_JUGADORES &&
    jugadores.every(esParticipante) &&
    esEntero(vidas, 1, 9) &&
    (turno === null || esSitio(turno)) &&
    esEntero(numero, 0, 100_000) &&
    esEntero(espera, 0, 60) &&
    esEntero(segundos, 0, 120) &&
    esEntero(duracion, 1, 120) &&
    (pista === null || esPista(pista)) &&
    (ultima === null ||
      (typeof ultima === "object" &&
        ["acierto", "explosion"].includes(ultima.tipo) &&
        esSitio(ultima.jugador) &&
        esTexto(ultima.definicion, 400) &&
        esTexto(ultima.respuesta, 100))) &&
    (intento === null ||
      (typeof intento === "object" && esEntero(intento.numero, 0, 100_000) && esTexto(intento.texto, MAX_RESPUESTA))) &&
    (ganador === null || esSitio(ganador));
  if (!valida) return null;

  // Con la mecha encendida no puede salir ninguna respuesta
  const cerrada = fase === "fin" || espera > 0;
  return {
    jugadores: jugadores.map(({ nombre, vidas, conectado }) => ({ nombre, vidas, conectado })),
    vidas,
    turno,
    numero,
    espera,
    segundos,
    duracion,
    pista: pista && { letra: pista.letra, tipo: pista.tipo },
    ultima:
      cerrada && ultima
        ? { tipo: ultima.tipo, jugador: ultima.jugador, definicion: ultima.definicion, respuesta: ultima.respuesta }
        : null,
    intento: intento && { numero: intento.numero, texto: intento.texto },
    ganador: fase === "fin" ? ganador : null
  };
}

const FASES_MECHA = FASES.filter((fase) => fase !== "configuracion");

function limpiarMecha({ fase, sala, partida }) {
  if (!FASES_MECHA.includes(fase)) return null;
  if (partida) {
    const limpia = limpiarPartidaMecha(partida, fase);
    return limpia && { fase, sala: null, partida: limpia };
  }
  if (fase !== "listo" || !sala || !esSala(sala)) return null;
  const jugadores = sala.jugadores.map(({ nombre, conectado, saludos }) => ({ nombre, conectado, saludos }));
  return { fase, sala: { direccion: sala.direccion, codigo: sala.codigo, plazas: sala.plazas, jugadores }, partida: null };
}

/** Lo que se reparte a los móviles. La definición va aparte, porque solo es para quien tiene la bomba. */
function limpiarEnvioMecha(dato) {
  if (dato === null || typeof dato !== "object" || !FASES_MECHA.includes(dato.fase)) return null;
  const { fase, ids, decorado, definicion } = dato;
  const partida = limpiarPartidaMecha(dato.partida, fase);
  const valido =
    partida &&
    Array.isArray(ids) &&
    ids.length === partida.jugadores.length &&
    ids.every((id) => esTexto(id, 20)) &&
    typeof decorado === "string" &&
    /^[a-z]{1,20}$/.test(decorado) &&
    (definicion === null || esTexto(definicion, 400));
  return valido ? { fase, ids: [...ids], decorado, partida, definicion } : null;
}

const LIMPIAR = new Map([
  ["campanadas", limpiarCampanadas],
  ["mecha", limpiarMecha]
]);

/** Devuelve una copia limpia, o null si no es válida. El decorado ya llega comprobado. */
function limpiarMinijuego(dato, decorado) {
  const limpia = LIMPIAR.get(dato.minijuego)?.(dato);
  return limpia ? { minijuego: dato.minijuego, decorado, ...limpia } : null;
}

module.exports = { MAX_JUGADORES, MAX_RESPUESTA, MIN_JUGADORES, limpiarEnvioMecha, limpiarMinijuego };
