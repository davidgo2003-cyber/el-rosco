// Importar y exportar preguntas. El juego solo toca el archivo que se elige en la ventana de Windows.
const { app, dialog } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const { leerJson } = require("./almacen");
const { copiarPreguntas } = require("./preguntas");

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

module.exports = { exportarPreguntas, importarPreguntas };
