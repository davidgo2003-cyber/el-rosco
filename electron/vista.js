// Revisa lo que el presentador manda a la pantalla del concursante.
// Copia solo los campos conocidos: cualquier otro dato (una definición o una
// respuesta en plena partida, por ejemplo) se queda aquí.
const FASES = ["configuracion", "listo", "jugando", "pausa", "fin"];
const ESTADOS = ["pendiente", "acierto", "fallo"];
const TIPOS = ["empieza", "contiene"];
const JUGADAS = ["acierto", "fallo", "pasar"];
const MOTIVOS = ["completado", "tiempo"];
const CAMARAS = ["fija", "inclina", "cerca"];
const MAX_LETRAS = 25;

const esUnoDe = (valor, lista) => typeof valor === "string" && lista.includes(valor);
const esTexto = (valor, maximo) => typeof valor === "string" && valor.length <= maximo;
const esEntero = (valor, maximo) => Number.isInteger(valor) && valor >= 0 && valor <= maximo;
const esLista = (valor) => Array.isArray(valor) && valor.length <= MAX_LETRAS;
const esLetra = (valor) => typeof valor === "string" && /^\p{Lu}$/u.test(valor);

const esCasilla = (c) => c !== null && typeof c === "object" && esLetra(c.letra) && esUnoDe(c.estado, ESTADOS);
const esRepaso = (r) => esCasilla(r) && esTexto(r.respuesta, 100) && esTexto(r.definicion, 400);

const esJugada = (j, letras) =>
  typeof j === "object" && esUnoDe(j.tipo, JUGADAS) && esEntero(j.indice, letras - 1);

/** Devuelve una copia limpia de la vista, o null si no es válida. */
function limpiarVista(dato) {
  if (dato === null || typeof dato !== "object") return null;
  const { fase, motivoFin, nombre, tematica, camara, segundos, rosco, actual } = dato;
  const { tipoPista, jugadas, ultimaJugada, repaso, record } = dato;

  const valida =
    esUnoDe(fase, FASES) &&
    (motivoFin === null || esUnoDe(motivoFin, MOTIVOS)) &&
    esTexto(nombre, 40) &&
    esTexto(tematica, 100) &&
    esUnoDe(camara, CAMARAS) &&
    esEntero(segundos, 3600) &&
    esLista(rosco) &&
    rosco.every(esCasilla) &&
    (actual === null || esEntero(actual, rosco.length - 1)) &&
    (tipoPista === null || esUnoDe(tipoPista, TIPOS)) &&
    esEntero(jugadas, 100000) &&
    (ultimaJugada === null || esJugada(ultimaJugada, rosco.length)) &&
    (repaso === null || (esLista(repaso) && repaso.every(esRepaso))) &&
    typeof record === "boolean";
  if (!valida) return null;

  return {
    fase,
    motivoFin,
    nombre,
    tematica,
    camara,
    segundos,
    rosco: rosco.map(({ letra, estado }) => ({ letra, estado })),
    actual,
    tipoPista: fase === "jugando" ? tipoPista : null,
    jugadas,
    ultimaJugada: ultimaJugada && { tipo: ultimaJugada.tipo, indice: ultimaJugada.indice },
    repaso:
      fase === "fin" && repaso
        ? repaso.map(({ letra, estado, respuesta, definicion }) => ({ letra, estado, respuesta, definicion }))
        : null,
    record: fase === "fin" && record
  };
}

module.exports = { limpiarVista };
