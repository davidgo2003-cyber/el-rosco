// Revisa las preguntas propias que entran y salen del archivo del usuario.
// Aquí se comprueban los tipos y tamaños; las reglas del juego (que la respuesta cumpla
// la letra, por ejemplo) están en src/datos/validacion.ts.
const MAX_PREGUNTAS = 5000;

const esTexto = (valor, maximo) => typeof valor === "string" && valor.length > 0 && valor.length <= maximo;
const esLista = (valor, maximo) => Array.isArray(valor) && valor.length <= maximo;

/** Copia solo los campos conocidos de una pregunta, o devuelve null si alguno no es válido. */
function copiarPregunta(p) {
  if (p === null || typeof p !== "object") return null;
  const { id, letra, tipo, definicion, respuesta, alternativas, dificultad, tematica } = p;
  const valida =
    esTexto(id, 100) &&
    typeof letra === "string" &&
    /^\p{Lu}$/u.test(letra) &&
    (tipo === "empieza" || tipo === "contiene") &&
    esTexto(definicion, 400) &&
    esTexto(respuesta, 100) &&
    esLista(alternativas, 20) &&
    alternativas.every((a) => esTexto(a, 100)) &&
    [1, 2, 3].includes(dificultad) &&
    esTexto(tematica, 60);
  return valida ? { id, letra, tipo, definicion, respuesta, alternativas: [...alternativas], dificultad, tematica } : null;
}

/** Devuelve una copia limpia de la lista, o null si alguna pregunta no es válida. */
function copiarPreguntas(lista) {
  if (!esLista(lista, MAX_PREGUNTAS)) return null;
  const copias = lista.map(copiarPregunta);
  return copias.includes(null) ? null : copias;
}

/** Devuelve una copia limpia de la colección, o null si no es válida. */
function limpiarColeccion(dato) {
  if (dato === null || typeof dato !== "object") return null;
  const propias = copiarPreguntas(dato.propias);
  const corregidas = copiarPreguntas(dato.corregidas);
  const { ocultas } = dato;
  if (!propias || !corregidas || !esLista(ocultas, MAX_PREGUNTAS) || !ocultas.every((id) => esTexto(id, 100))) {
    return null;
  }
  return { propias, corregidas, ocultas: [...ocultas] };
}

module.exports = { copiarPreguntas, esLista, esTexto, limpiarColeccion };
