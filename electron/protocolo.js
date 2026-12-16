// Protocolo propio app:// para servir el juego compilado.
// Permite módulos ES y una CSP estricta, cosa que file:// no hace bien.
const { net, protocol } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const RAIZ = path.join(__dirname, "..", "compilado");
const ANFITRION = "rosco";
const URL_PRESENTADOR = `app://${ANFITRION}/index.html`;
const URL_CONCURSANTE = `app://${ANFITRION}/concursante.html`;

// Hay que llamarlo antes de que la app esté lista
function declararProtocolo() {
  protocol.registerSchemesAsPrivileged([
    { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } }
  ]);
}

// Devuelve la ruta del archivo pedido, o null si la petición no es válida
function resolverArchivo(direccion) {
  try {
    const url = new URL(direccion);
    if (url.host !== ANFITRION) return null;

    const archivo = path.resolve(RAIZ, "." + decodeURIComponent(url.pathname));
    // Nunca se sirve nada de fuera de la carpeta compilada
    return archivo.startsWith(RAIZ + path.sep) ? archivo : null;
  } catch {
    return null;
  }
}

function atenderProtocolo() {
  protocol.handle("app", async (peticion) => {
    const archivo = resolverArchivo(peticion.url);
    if (!archivo) return new Response("No encontrado", { status: 404 });

    try {
      return await net.fetch(pathToFileURL(archivo).toString());
    } catch {
      return new Response("No encontrado", { status: 404 });
    }
  });
}

module.exports = { RAIZ, URL_CONCURSANTE, URL_PRESENTADOR, atenderProtocolo, declararProtocolo };
