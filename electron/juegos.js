// Revisa los contenidos propios de La Subasta, Mímica y Cinco alturas (archivo juegos.json).
// Aquí se comprueban los tipos y tamaños; las reglas del juego están en src/datos/propios.ts.
const { esLista, esTexto } = require("./preguntas");

const MAX = 500;
const esObjeto = (dato) => dato !== null && typeof dato === "object" && !Array.isArray(dato);
const textos = (lista, max, largo) => esLista(lista, max) && lista.every((t) => esTexto(t, largo));

function copiarTema(t) {
  if (!esObjeto(t) || !esTexto(t.id, 100) || !esTexto(t.tema, 120) || !esTexto(t.tematica, 60)) return null;
  if (!esLista(t.respuestas, 300)) return null;
  const respuestas = t.respuestas.map((r) => (esTexto(r, 100) ? r : textos(r, 10, 100) && r.length > 0 ? [...r] : null));
  return respuestas.includes(null) ? null : { id: t.id, tema: t.tema, tematica: t.tematica, respuestas };
}

function copiarGrupo(g) {
  if (!esObjeto(g) || !esTexto(g.categoria, 60) || !esTexto(g.tematica, 60) || !esObjeto(g.palabras)) return null;
  const palabras = {};
  for (const [nivel, lista] of Object.entries(g.palabras)) {
    if (!["1", "2", "3"].includes(nivel) || !textos(lista, 300, 80)) return null;
    palabras[nivel] = [...lista];
  }
  return { categoria: g.categoria, tematica: g.tematica, palabras };
}

function copiarCategoria(c) {
  if (!esObjeto(c) || !esTexto(c.categoria, 60) || !esTexto(c.tematica, 60) || !esObjeto(c.alturas)) return null;
  const alturas = {};
  for (const nivel of ["1", "2", "3", "4", "5"]) {
    const cartas = c.alturas[nivel];
    if (!esLista(cartas, 50) || !cartas.every((x) => Array.isArray(x) && x.length === 2 && esTexto(x[0], 400) && esTexto(x[1], 100))) {
      return null;
    }
    alturas[nivel] = cartas.map(([p, r]) => [p, r]);
  }
  return { categoria: c.categoria, tematica: c.tematica, alturas };
}

const COPIAR = { subasta: copiarTema, mimica: copiarGrupo, alturas: copiarCategoria };

/** Copia limpia de los tres juegos, o null si algo no es válido. Lo que falte, vacío. */
function limpiarJuegos(dato) {
  if (!esObjeto(dato)) return null;
  const limpio = {};
  for (const [juego, copiar] of Object.entries(COPIAR)) {
    const lista = dato[juego] ?? [];
    if (!esLista(lista, MAX)) return null;
    limpio[juego] = lista.map(copiar);
    if (limpio[juego].includes(null)) return null;
  }
  return limpio;
}

/** Para exportar un solo juego: devuelve { [juego]: [...] } o null. */
const limpiarUno = (juego) => (dato) => {
  const limpio = limpiarJuegos({ [juego]: dato?.[juego] });
  return limpio && { [juego]: limpio[juego] };
};

module.exports = { limpiarJuegos, limpiarUno };
