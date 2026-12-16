// Revisa lo que el presentador manda a la pantalla del concursante.
// Copia solo los campos conocidos: cualquier otro dato (una definición o una
// respuesta en plena partida, por ejemplo) se queda aquí.
const { copiarCara, esCara } = require("./grupo");
const { limpiarMinijuego } = require("./minijuegos");

const FASES = ["configuracion", "listo", "jugando", "pausa", "fin"];
const ESTADOS = ["pendiente", "acierto", "fallo"];
const TIPOS = ["empieza", "contiene"];
const JUGADAS = ["acierto", "fallo", "pasar"];
const MOTIVOS = ["completado", "tiempo"];
const CAMARAS = ["fija", "inclina", "cerca"];
const DECORADOS = ["plato", "teatro", "espacio", "retro", "dia", "navidad"];
const FORMACIONES = ["4-3-3", "4-4-2", "3-5-2"];
const MAX_LETRAS = 25;

const esUnoDe = (valor, lista) => typeof valor === "string" && lista.includes(valor);
const esTexto = (valor, maximo) => typeof valor === "string" && valor.length <= maximo;
const esEntero = (valor, maximo) => Number.isInteger(valor) && valor >= 0 && valor <= maximo;
const esLista = (valor) => Array.isArray(valor) && valor.length <= MAX_LETRAS;
// Una letra del rosco o las siglas de una posición de fútbol
const esLetra = (valor) => typeof valor === "string" && /^\p{Lu}{1,3}$/u.test(valor);

const esCasilla = (c) => c !== null && typeof c === "object" && esLetra(c.letra) && esUnoDe(c.estado, ESTADOS);
const esRepaso = (r) => esCasilla(r) && esTexto(r.respuesta, 100) && esTexto(r.definicion, 400);

const esJugada = (j, letras) =>
  typeof j === "object" && esUnoDe(j.tipo, JUGADAS) && esEntero(j.indice, letras - 1);

const esLado = (l) =>
  l !== null &&
  typeof l === "object" &&
  esTexto(l.nombre, 40) &&
  esCara(l.cara) &&
  esEntero(l.segundos, 3600) &&
  esLista(l.rosco) &&
  l.rosco.every(esCasilla) &&
  (l.actual === null || esEntero(l.actual, l.rosco.length - 1)) &&
  (l.repaso === null || (esLista(l.repaso) && l.repaso.every(esRepaso)));

const esDuelo = (d) =>
  typeof d === "object" &&
  (d.turno === 0 || d.turno === 1) &&
  typeof d.cambio === "boolean" &&
  [null, 0, 1, "empate"].includes(d.ganador) &&
  Array.isArray(d.jugadores) &&
  d.jugadores.length === 2 &&
  d.jugadores.every(esLado);

/** Lo que se ve de un jugador. El repaso lleva respuestas: solo pasa con la partida acabada. */
const copiarLado = ({ nombre, cara, segundos, rosco, actual, repaso }, fase) => ({
  nombre,
  cara: copiarCara(cara),
  segundos,
  rosco: rosco.map(({ letra, estado }) => ({ letra, estado })),
  actual,
  repaso:
    fase === "fin" && repaso
      ? repaso.map(({ letra, estado, respuesta, definicion }) => ({ letra, estado, respuesta, definicion }))
      : null
});

/** Devuelve una copia limpia de la vista, o null si no es válida. */
function limpiarVista(dato) {
  if (dato !== null && typeof dato === "object" && "minijuego" in dato) {
    return esUnoDe(dato.decorado, DECORADOS) ? limpiarMinijuego(dato, dato.decorado) : null;
  }
  if (!esLado(dato)) return null;
  const { fase, motivoFin, tematica, camara, decorado, formacion } = dato;
  const { tipoPista, jugadas, ultimaJugada, record, duelo } = dato;

  const valida =
    esUnoDe(fase, FASES) &&
    (motivoFin === null || esUnoDe(motivoFin, MOTIVOS)) &&
    esTexto(tematica, 100) &&
    esUnoDe(camara, CAMARAS) &&
    esUnoDe(decorado, DECORADOS) &&
    (formacion === null || esUnoDe(formacion, FORMACIONES)) &&
    (tipoPista === null || esUnoDe(tipoPista, TIPOS)) &&
    esEntero(jugadas, 100000) &&
    (ultimaJugada === null || esJugada(ultimaJugada, dato.rosco.length)) &&
    typeof record === "boolean" &&
    (duelo === null || esDuelo(duelo));
  if (!valida) return null;

  return {
    ...copiarLado(dato, fase),
    fase,
    motivoFin,
    tematica,
    camara,
    decorado,
    formacion,
    tipoPista: fase === "jugando" ? tipoPista : null,
    jugadas,
    ultimaJugada: ultimaJugada && { tipo: ultimaJugada.tipo, indice: ultimaJugada.indice },
    record: fase === "fin" && record,
    duelo: duelo && {
      turno: duelo.turno,
      cambio: duelo.cambio,
      ganador: fase === "fin" ? duelo.ganador : null,
      jugadores: duelo.jugadores.map((jugador) => copiarLado(jugador, fase))
    }
  };
}

module.exports = { limpiarVista };
