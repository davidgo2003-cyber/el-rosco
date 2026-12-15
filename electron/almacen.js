// Guarda datos del usuario en archivos JSON, a prueba de cortes de luz y de archivos dañados.
const fs = require("node:fs/promises");

const MAX_BYTES = 5 * 1024 * 1024;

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

/**
 * Archivo de datos del usuario, con una copia de la versión anterior.
 * @param limpiar Devuelve una copia limpia de los datos, o null si no son válidos.
 */
function crearAlmacen(ruta, limpiar) {
  const anterior = `${ruta}.anterior`;
  let cola = Promise.resolve();

  // Devuelve undefined si no existe y null si está dañado
  async function intentar(archivo) {
    try {
      return limpiar(await conReintentos(() => leerJson(archivo)));
    } catch (error) {
      if (noExiste(error)) return undefined;
      if (error.code) throw error;
      return null;
    }
  }

  async function leer() {
    try {
      const actual = await intentar(ruta);
      if (actual) return { estado: "bien", datos: actual };

      // Se aparta el dañado, sin borrarlo, por si se puede recuperar a mano
      if (actual === null) await conReintentos(() => fs.rename(ruta, `${ruta}.danado`));
      const copia = await intentar(anterior);
      if (copia) return { estado: "recuperado", datos: copia };
      return { estado: actual === null ? "danado" : "bien", datos: null };
    } catch {
      return { estado: "ilegible", datos: null };
    }
  }

  async function escribir(datos) {
    const temporal = `${ruta}.nuevo`;
    try {
      const texto = JSON.stringify({ version: 1, ...datos }, null, 2);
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
      const datos = limpiar(dato);
      if (!datos) return Promise.resolve(false);
      const resultado = cola.then(() => escribir(datos));
      cola = resultado;
      return resultado;
    }
  };
}

module.exports = { conReintentos, crearAlmacen, leerJson };
