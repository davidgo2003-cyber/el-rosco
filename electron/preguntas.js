// Guarda las preguntas propias en un archivo del usuario y revisa todo lo que entra y sale.
// Aquí se comprueban los tipos y tamaños; las reglas del juego (que la respuesta cumpla
// la letra, por ejemplo) están en src/datos/validacion.ts.
const fs = require("node:fs/promises");

const MAX_PREGUNTAS = 5000;
const MAX_BYTES = 5 * 1024 * 1024;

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

async function leerJson(ruta) {
  const { size } = await fs.stat(ruta);
  if (size > MAX_BYTES) throw new Error("El archivo es demasiado grande");
  // Algunos editores de Windows añaden una marca invisible al principio
  return JSON.parse((await fs.readFile(ruta, "utf8")).replace(/^﻿/, ""));
}

const ESPERAS_MS = [20, 50, 100, 200, 400, 800];

/** Windows bloquea a ratos un archivo recién escrito (antivirus, indexador): se reintenta. */
async function conReintentos(operacion) {
  for (const espera of ESPERAS_MS) {
    try {
      return await operacion();
    } catch (error) {
      if (!["EPERM", "EACCES", "EBUSY"].includes(error.code)) throw error;
      await new Promise((seguir) => setTimeout(seguir, espera));
    }
  }
  return operacion();
}

const noExiste = (error) => error.code === "ENOENT";

/** Archivo de preguntas propias, con una copia de la versión anterior. */
function crearAlmacen(ruta) {
  const anterior = `${ruta}.anterior`;
  let cola = Promise.resolve();

  // Devuelve undefined si no existe y null si está dañado
  async function intentar(archivo) {
    try {
      return limpiarColeccion(await conReintentos(() => leerJson(archivo)));
    } catch (error) {
      if (noExiste(error)) return undefined;
      if (error.code) throw error;
      return null;
    }
  }

  async function leer() {
    try {
      const actual = await intentar(ruta);
      if (actual) return { estado: "bien", coleccion: actual };

      // Se aparta el dañado, sin borrarlo, por si se puede recuperar a mano
      if (actual === null) await conReintentos(() => fs.rename(ruta, `${ruta}.danado`));
      const copia = await intentar(anterior);
      if (copia) return { estado: "recuperado", coleccion: copia };
      return { estado: actual === null ? "danado" : "bien", coleccion: null };
    } catch {
      return { estado: "ilegible", coleccion: null };
    }
  }

  async function escribir(coleccion) {
    const temporal = `${ruta}.nuevo`;
    try {
      const texto = JSON.stringify({ version: 1, ...coleccion }, null, 2);
      await conReintentos(() => fs.writeFile(temporal, texto, "utf8"));
      await conReintentos(() => fs.copyFile(ruta, anterior)).catch((error) => {
        if (!noExiste(error)) throw error;
      });
      // Cambiar el nombre al final evita dejar el archivo a medias si se corta la luz
      await conReintentos(() => fs.rename(temporal, ruta));
      return true;
    } catch {
      return false;
    }
  }

  return {
    leer,
    /** Guarda de una en una, en orden. Devuelve false si no se ha podido. */
    guardar(dato) {
      const coleccion = limpiarColeccion(dato);
      if (!coleccion) return Promise.resolve(false);
      const resultado = cola.then(() => escribir(coleccion));
      cola = resultado;
      return resultado;
    }
  };
}

module.exports = { conReintentos, copiarPreguntas, crearAlmacen, leerJson, limpiarColeccion };
