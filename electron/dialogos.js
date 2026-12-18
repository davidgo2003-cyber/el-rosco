// Importar y exportar preguntas. El juego solo toca el archivo que se elige en la ventana de Windows.
const { app, dialog } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const { leerJson } = require("./almacen");
const { copiarPreguntas } = require("./preguntas");
const { limpiarFutbolistas } = require("./futbolistas");
const { limpiarUno } = require("./juegos");

const FILTROS = [{ name: "Preguntas de Sabelotodo", extensions: ["json"] }];

/** Devuelve null si se cancela. El contenido se revisa pregunta a pregunta en la interfaz. */
async function importarPreguntas(ventana) {
  const { canceled, filePaths } = await dialog.showOpenDialog(ventana, {
    title: "Importar preguntas",
    filters: FILTROS,
    properties: ["openFile"]
  });
  if (canceled || !filePaths[0]) return null;

  const archivo = path.basename(filePaths[0]);
  try {
    return { archivo, datos: await leerJson(filePaths[0]) };
  } catch {
    return { archivo, datos: null };
  }
}

/** Devuelve "cancelado", "guardado" o "error". */
async function exportarPreguntas(ventana, dato) {
  const preguntas = copiarPreguntas(dato?.preguntas);
  if (!preguntas || typeof dato.nombre !== "string") return "error";

  // Windows no admite estos caracteres en el nombre de un archivo
  const nombre = dato.nombre.replace(/[<>:"/\\|?*\p{Cc}]/gu, "").trim().slice(0, 60) || "preguntas";
  const { canceled, filePath } = await dialog.showSaveDialog(ventana, {
    title: "Exportar preguntas",
    defaultPath: path.join(app.getPath("documents"), `Rosco - ${nombre}.json`),
    filters: FILTROS
  });
  if (canceled || !filePath) return "cancelado";

  try {
    await fs.writeFile(filePath, JSON.stringify({ formato: "el-rosco", version: 1, preguntas }, null, 2), "utf8");
    return "guardado";
  } catch {
    return "error";
  }
}

/** Contenidos propios de cada juego que se pueden compartir. Cada uno, con su revisión. */
const CONTENIDOS = {
  futbolistas: { titulo: "futbolistas", limpiar: limpiarFutbolistas },
  subasta: { titulo: "temas de La Subasta", limpiar: limpiarUno("subasta") },
  mimica: { titulo: "palabras de Mímica", limpiar: limpiarUno("mimica") },
  alturas: { titulo: "categorías de Cinco alturas", limpiar: limpiarUno("alturas") },
  vetadas: { titulo: "tarjetas de Palabras vetadas", limpiar: limpiarUno("vetadas") },
  precios: { titulo: "objetos de Sin pasarse", limpiar: limpiarUno("precios") }
};

/** Como importarPreguntas, para cualquier contenido. Lo revisa la interfaz. */
async function importarContenido(ventana, tipo) {
  const contenido = CONTENIDOS[tipo];
  if (!contenido) return null;
  const { canceled, filePaths } = await dialog.showOpenDialog(ventana, {
    title: `Importar ${contenido.titulo}`,
    filters: [{ name: `${contenido.titulo} de Sabelotodo`, extensions: ["json"] }],
    properties: ["openFile"]
  });
  if (canceled || !filePaths[0]) return null;
  const archivo = path.basename(filePaths[0]);
  try {
    return { archivo, datos: await leerJson(filePaths[0]) };
  } catch {
    return { archivo, datos: null };
  }
}

/** Devuelve "cancelado", "guardado" o "error". Solo escribe lo que pasa la revisión. */
async function exportarContenido(ventana, dato) {
  const contenido = CONTENIDOS[dato?.tipo];
  const limpio = contenido?.limpiar(dato.datos);
  if (!limpio || typeof dato.nombre !== "string") return "error";
  const nombre = dato.nombre.replace(/[<>:"/\\|?*\p{Cc}]/gu, "").trim().slice(0, 60) || contenido.titulo;
  const { canceled, filePath } = await dialog.showSaveDialog(ventana, {
    title: `Exportar ${contenido.titulo}`,
    defaultPath: path.join(app.getPath("documents"), `Sabelotodo - ${nombre}.json`),
    filters: [{ name: `${contenido.titulo} de Sabelotodo`, extensions: ["json"] }]
  });
  if (canceled || !filePath) return "cancelado";
  try {
    await fs.writeFile(filePath, JSON.stringify({ formato: "el-rosco", tipo: dato.tipo, version: 1, ...limpio }, null, 2), "utf8");
    return "guardado";
  } catch {
    return "error";
  }
}

module.exports = { exportarContenido, exportarPreguntas, importarContenido, importarPreguntas, CONTENIDOS };
