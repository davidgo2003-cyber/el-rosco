// Servidor para los móviles de los jugadores, en la red de casa. Solo existe mientras la sala está abierta.
// Los móviles no saben nunca una respuesta: solo reciben lo que se les manda aquí.
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { readFile } = require("node:fs/promises");
const { randomBytes, randomInt } = require("node:crypto");

const { MAX_JUGADORES, MAX_RESPUESTA, MIN_JUGADORES, limpiarEnvioMecha, limpiarEnvioPulsadores } = require("./minijuegos");

const PUERTOS = [8765, 8766, 8767, 8768, 8769];
/** Cuántos caben si no se cambia. */
const PLAZAS = 8;
const MAX_NOMBRE = 16;
const MAX_CUERPO = 1024;
const REVISION_MS = 2000;
/** El móvil da señales cada 4 s: con dos perdidas se le da por desconectado. */
const SIN_SENAL_MS = 11_000;
/** Fallos de código seguidos que se le permiten a un aparato, y cuánto espera después. */
const MAX_FALLOS = 8;
const CASTIGO_MS = 60_000;
/** Lo mínimo entre dos respuestas del mismo jugador. */
const ENTRE_RESPUESTAS_MS = 300;
const ENTRE_PULSACIONES_MS = 80;

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2"
};

const CABECERAS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};

// Redes que no llegan a los móviles: máquinas virtuales, VPN y similares
const RED_VIRTUAL = /virtual|vmware|vethernet|hyper-v|wsl|docker|tailscale|zerotier|vpn|tap|tun|bluetooth|loopback/i;
const RED_DE_CASA = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;

/** Direcciones de este ordenador, primero la que más probablemente vean los móviles. */
function buscarDirecciones(redes = os.networkInterfaces()) {
  const puntos = ({ red, ip }) => (RED_VIRTUAL.test(red) ? 2 : 0) + (RED_DE_CASA.test(ip) ? 0 : 1);
  return Object.entries(redes)
    .flatMap(([red, lista]) => lista.filter((a) => a.family === "IPv4" && !a.internal).map((a) => ({ red, ip: a.address })))
    .filter(({ ip }) => !ip.startsWith("169.254."))
    .sort((a, b) => puntos(a) - puntos(b))
    .map(({ ip }) => ip);
}

/** Los archivos que usa la página del móvil. Los demás llevan las preguntas y no se sirven. */
async function leerPagina(raiz) {
  const manifiesto = JSON.parse(await readFile(path.join(raiz, "manifest.json"), "utf8"));
  const nombres = new Set(["movil.html"]);
  const vistos = new Set();
  const anadir = (clave) => {
    const trozo = manifiesto[clave];
    if (!trozo || vistos.has(clave)) return;
    vistos.add(clave);
    for (const nombre of [trozo.file, ...(trozo.css ?? []), ...(trozo.assets ?? [])]) nombres.add(nombre);
    for (const otra of [...(trozo.imports ?? []), ...(trozo.dynamicImports ?? [])]) anadir(otra);
  };
  anadir("movil.html");

  const archivos = new Map();
  for (const nombre of nombres) {
    const tipo = TIPOS[path.extname(nombre)];
    if (tipo) archivos.set(`/${nombre}`, { tipo, cuerpo: await readFile(path.join(raiz, nombre)) });
  }
  archivos.set("/", archivos.get("/movil.html"));
  return archivos;
}

const limpiarNombre = (dato) =>
  typeof dato === "string" ? dato.replace(/[\p{C}<>]/gu, "").replace(/\s+/g, " ").trim().slice(0, MAX_NOMBRE).trim() : "";

const claveDe = (nombre) => nombre.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function leerCuerpo(peticion) {
  return new Promise((resolver, rechazar) => {
    const trozos = [];
    let total = 0;
    peticion.on("data", (trozo) => {
      total += trozo.length;
      if (total > MAX_CUERPO) rechazar(new Error("Demasiado grande"));
      else trozos.push(trozo);
    });
    peticion.on("end", () => {
      try {
        resolver(JSON.parse(Buffer.concat(trozos).toString("utf8") || "{}") ?? {});
      } catch (error) {
        rechazar(error);
      }
    });
    peticion.on("error", rechazar);
  });
}

/**
 * @param raiz carpeta compilada
 * @param avisar recibe el estado de la sala cada vez que cambia
 * @param alResponder recibe lo que escribe quien tiene la bomba. Se corrige en la ventana del presentador.
 * @param anfitrion solo se cambia en los tests, para no salir a la red
 */
function crearMoviles({ raiz, avisar, alResponder = () => undefined, alPulsar = () => undefined, anfitrion = "0.0.0.0", direcciones = buscarDirecciones, ahora = Date.now }) {
  let sala = null;
  /** Se conserva de una sala a otra, hasta cerrar la app. */
  let plazas = PLAZAS;
  /** En la Noche de concurso, cada móvil es un equipo y se elige de esta lista en vez de escribir un nombre. */
  let equipos = null;
  /** Cuenta las veces que se ha pedido abrir o cerrar: solo vale la última. */
  let pedidas = 0;

  const estaConectado = (jugador) => jugador.flujos.size > 0 && ahora() - jugador.visto < SIN_SENAL_MS;

  function estado() {
    const caben = equipos ? equipos.length : plazas;
    if (!sala) return { abierta: false, error: null, direcciones: [], codigo: "", plazas: caben, equipos, jugadores: [] };
    return {
      abierta: true,
      error: null,
      direcciones: sala.ips.map((ip) => `http://${ip}:${sala.puerto}`),
      codigo: sala.codigo,
      plazas: caben,
      equipos,
      jugadores: sala.jugadores.map(({ id, nombre, conectado, saludos }) => ({ id, nombre, conectado, saludos }))
    };
  }

  const mandar = (jugador, dato) => {
    for (const flujo of jugador.flujos) flujo.write(`data: ${JSON.stringify(dato)}\n\n`);
  };

  function difundir() {
    if (!sala) return;
    const jugadores = sala.jugadores.map(({ id, nombre, conectado }) => ({ id, nombre, conectado }));
    // Durante la partida, los móviles ya ven en ella quién está
    if (!sala.partida) for (const jugador of sala.jugadores) mandar(jugador, { tipo: "sala", yo: jugador.id, jugadores });
    avisar(estado());
  }

  /** La definición solo sale hacia quien tiene la bomba. */
  function mandarPartida(jugador) {
    // En Pulsadores, a ningún móvil le llega la pregunta hasta que se resuelve
    if (sala.partida.juego === "pulsadores") {
      const { juego, ids, ...comun } = sala.partida;
      const yo = ids.indexOf(jugador.id);
      if (yo >= 0) mandar(jugador, { tipo: juego, ...comun, yo });
      return;
    }
    const { ids, definicion, ...comun } = sala.partida;
    const yo = ids.indexOf(jugador.id);
    if (yo < 0) return;
    const esSuya = comun.partida.turno === yo;
    const partida = esSuya ? comun.partida : { ...comun.partida, intento: null };
    mandar(jugador, { tipo: "partida", ...comun, partida, yo, definicion: esSuya ? definicion : null });
  }

  /** Recibe la partida en juego, o null para volver a la sala. */
  function publicar(dato) {
    if (!sala) return;
    if (dato === null) {
      if (!sala.partida) return;
      sala.partida = null;
      return difundir();
    }
    const limpio = dato?.juego === "pulsadores" ? limpiarEnvioPulsadores(dato) : limpiarEnvioMecha(dato);
    if (!limpio) return;
    sala.partida = limpio;
    for (const jugador of sala.jugadores) mandarPartida(jugador);
  }

  function responder(jugador, { numero, texto }) {
    const { partida: envio } = sala;
    const leToca = envio && envio.juego !== "pulsadores" && envio.fase === "jugando" && envio.ids[envio.partida.turno] === jugador.id && envio.partida.numero === numero;
    if (!leToca || typeof texto !== "string" || texto.trim() === "") return 409;
    if (ahora() - jugador.respondio < ENTRE_RESPUESTAS_MS) return 429;
    jugador.respondio = ahora();
    const limpio = texto.replace(/\p{C}/gu, "").trim().slice(0, MAX_RESPUESTA);
    alResponder({ id: jugador.id, numero, texto: limpio });
    return 200;
  }

  function pulsar(jugador, { numero }) {
    const { partida: envio } = sala;
    const vale = envio?.juego === "pulsadores" && envio.fase === "jugando" && envio.ids.includes(jugador.id);
    if (!vale || envio.partida.numero !== numero) return 409;
    if (ahora() - jugador.respondio < ENTRE_PULSACIONES_MS) return 429;
    jugador.respondio = ahora();
    alPulsar({ id: jugador.id, numero });
    return 200;
  }

  // Un corte de un momento no se nota: las desconexiones solo se miran aquí
  function revisar() {
    if (!sala) return;
    let cambia = false;
    for (const jugador of sala.jugadores) {
      const conectado = estaConectado(jugador);
      if (conectado !== jugador.conectado) cambia = true;
      jugador.conectado = conectado;
    }
    const ips = direcciones();
    if (ips.join() !== sala.ips.join()) {
      sala.ips = ips;
      cambia = true;
    }
    if (cambia) difundir();
  }

  function despedir(jugador, tipo) {
    mandar(jugador, { tipo });
    for (const flujo of jugador.flujos) flujo.end();
    jugador.flujos.clear();
  }

  function quitar(id) {
    const jugador = sala?.jugadores.find((j) => j.id === id);
    if (!jugador) return;
    sala.jugadores = sala.jugadores.filter((j) => j !== jugador);
    despedir(jugador, "fuera");
    difundir();
  }

  /** Cambia cuántos caben. No echa a nadie: con menos sitios que jugadores, no hace nada. */
  function cambiarPlazas(nuevas) {
    const valido = Number.isInteger(nuevas) && nuevas >= MIN_JUGADORES && nuevas <= MAX_JUGADORES;
    if (!sala || !valido || nuevas < sala.jugadores.length) return;
    plazas = nuevas;
    difundir();
  }

  /** Fija los equipos de la noche, o null para volver a los nombres libres. No echa a nadie. */
  function fijarEquipos(lista) {
    const limpia = Array.isArray(lista) ? lista.map(limpiarNombre).filter((n) => n !== "") : [];
    const valida = limpia.length >= MIN_JUGADORES && limpia.length <= MAX_JUGADORES && new Set(limpia.map(claveDe)).size === limpia.length;
    equipos = lista !== null && valida ? limpia : null;
    if (sala) difundir();
    else avisar(estado());
  }

  /** Los equipos que todavía no tienen un móvil conectado. */
  const libres = () => equipos.filter((e) => !sala.jugadores.some((j) => j.nombre === e && estaConectado(j)));

  /** Lo que ve un móvil antes de entrar: con equipos, cuáles quedan; si no, null. */
  function verPuerta(peticion, dato) {
    const fallo = comprobarCodigo(peticion, dato);
    if (fallo) return fallo;
    return { codigo: 200, equipos: equipos ? libres() : null };
  }

  function comprobarCodigo(peticion, dato) {
    const aparato = peticion.socket.remoteAddress;
    const fallos = sala.fallos.get(aparato) ?? { cuantos: 0, hasta: 0 };
    if (fallos.hasta > ahora()) return { codigo: 429, error: "espera" };
    if (dato.codigo !== sala.codigo) {
      fallos.cuantos++;
      if (fallos.cuantos >= MAX_FALLOS) Object.assign(fallos, { cuantos: 0, hasta: ahora() + CASTIGO_MS });
      sala.fallos.set(aparato, fallos);
      return { codigo: 403, error: "codigo" };
    }
    sala.fallos.delete(aparato);
    return null;
  }

  function entrar(peticion, dato) {
    const fallo = comprobarCodigo(peticion, dato);
    if (fallo) return fallo;
    let nombre = limpiarNombre(dato.nombre);
    if (nombre === "") return { codigo: 400, error: equipos ? "equipo" : "nombre" };
    if (equipos) {
      // Se guarda el nombre del equipo tal cual, para que la noche lo reconozca
      nombre = equipos.find((e) => claveDe(e) === claveDe(nombre)) ?? "";
      if (nombre === "") return { codigo: 400, error: "equipo" };
    }
    let jugador = sala.jugadores.find((j) => claveDe(j.nombre) === claveDe(nombre));
    // Quien se quedó sin conexión recupera su sitio con el mismo nombre
    if (jugador && estaConectado(jugador)) return { codigo: 409, error: "repetido" };
    if (!jugador) {
      if (sala.partida) return { codigo: 409, error: "empezada" };
      if (!equipos && sala.jugadores.length >= plazas) return { codigo: 409, error: "llena" };
      jugador = { id: randomBytes(6).toString("hex"), nombre, flujos: new Set(), conectado: false, saludos: 0, visto: 0, respondio: 0 };
      sala.jugadores.push(jugador);
    }
    jugador.llave = randomBytes(24).toString("hex");
    jugador.visto = ahora();
    difundir();
    return { codigo: 200, llave: jugador.llave };
  }

  function quienEs(peticion) {
    const llave = /(?:^|;\s*)mecha=([0-9a-f]{48})(?:;|$)/.exec(peticion.headers.cookie ?? "")?.[1];
    return llave && sala.jugadores.find((j) => j.llave === llave);
  }

  function abrirFlujo(peticion, respuesta, jugador) {
    respuesta.writeHead(200, { ...CABECERAS, "Content-Type": "text/event-stream; charset=utf-8", Connection: "keep-alive" });
    respuesta.write("retry: 1500\n\n");
    respuesta.on("error", () => undefined);
    // Solo cuenta la última página abierta, por si el móvil dejó otra a medias
    for (const viejo of jugador.flujos) viejo.end();
    jugador.flujos = new Set([respuesta]);
    jugador.visto = ahora();
    jugador.conectado = true;
    respuesta.on("close", () => jugador.flujos.delete(respuesta));
    difundir();
    if (sala.partida) mandarPartida(jugador);
  }

  async function atender(peticion, respuesta) {
    const contestar = (codigo, dato = {}, extra = {}) => {
      respuesta.writeHead(codigo, { ...CABECERAS, "Content-Type": "application/json; charset=utf-8", ...extra });
      respuesta.end(JSON.stringify(dato));
    };
    // Solo se entra por la dirección numérica, para que otra web no pueda hacerse pasar por esta
    const anfitrionPedido = peticion.headers.host ?? "";
    if (!sala || !/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(anfitrionPedido)) return contestar(421);
    const { pathname } = new URL(peticion.url, `http://${anfitrionPedido}`);

    if (peticion.method === "GET") {
      if (pathname === "/eventos") {
        const jugador = quienEs(peticion);
        return jugador ? abrirFlujo(peticion, respuesta, jugador) : contestar(401);
      }
      const archivo = sala.pagina.get(pathname);
      if (!archivo) return contestar(404);
      respuesta.writeHead(200, { ...CABECERAS, "Content-Type": archivo.tipo });
      return respuesta.end(archivo.cuerpo);
    }

    if (peticion.method !== "POST") return contestar(405);
    const propia =
      peticion.headers.origin === `http://${anfitrionPedido}` &&
      (peticion.headers["content-type"] ?? "").startsWith("application/json");
    if (!propia) return contestar(403);
    const dato = await leerCuerpo(peticion).catch(() => null);
    if (dato === null || typeof dato !== "object") return contestar(400, {}, { Connection: "close" });
    // La sala se puede haber cerrado mientras tanto
    if (!sala) return contestar(410);

    if (pathname === "/puerta") {
      const { codigo, error, equipos: quedan } = verPuerta(peticion, dato);
      return contestar(codigo, error ? { error } : { equipos: quedan });
    }

    if (pathname === "/entrar") {
      const { codigo, error, llave } = entrar(peticion, dato);
      if (!llave) return contestar(codigo, { error });
      return contestar(200, {}, { "Set-Cookie": `mecha=${llave}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200` });
    }

    const jugador = quienEs(peticion);
    if (!jugador) return contestar(401);
    jugador.visto = ahora();
    switch (pathname) {
      case "/sigo":
        return contestar(200, { conFlujo: jugador.flujos.size > 0 });
      case "/saludar":
        jugador.saludos++;
        difundir();
        return contestar(200);
      case "/responder":
        return contestar(responder(jugador, dato));
      case "/pulsar":
        return contestar(pulsar(jugador, dato));
      case "/salir":
        contestar(200);
        return quitar(jugador.id);
      default:
        return contestar(404);
    }
  }

  function escuchar(servidor, puertos) {
    const [puerto, ...resto] = puertos;
    return new Promise((resolver, rechazar) => {
      const alFallar = (error) => {
        if (error.code === "EADDRINUSE" && resto.length > 0) resolver(escuchar(servidor, resto));
        else rechazar(error);
      };
      servidor.once("error", alFallar);
      servidor.listen({ port: puerto, host: anfitrion, exclusive: true }, () => {
        servidor.off("error", alFallar);
        resolver(servidor.address().port);
      });
    });
  }

  function cerrar() {
    pedidas++;
    if (!sala) return;
    const { servidor, jugadores, reloj } = sala;
    sala = null;
    clearInterval(reloj);
    for (const jugador of jugadores) despedir(jugador, "cerrada");
    servidor.close();
    // Lo justo para que llegue la despedida
    setTimeout(() => servidor.closeAllConnections(), 300).unref();
    avisar(estado());
  }

  async function abrir(puertos = PUERTOS) {
    cerrar();
    const esta = pedidas;
    const servidor = http.createServer((peticion, respuesta) => {
      atender(peticion, respuesta).catch(() => {
        if (!respuesta.headersSent) respuesta.writeHead(500);
        respuesta.end();
      });
    });
    servidor.maxConnections = 80;
    try {
      const pagina = await leerPagina(raiz);
      const puerto = await escuchar(servidor, puertos);
      servidor.on("error", () => undefined);
      if (esta !== pedidas) return void servidor.close();
      sala = {
        servidor,
        puerto,
        pagina,
        ips: direcciones(),
        codigo: String(randomInt(1000, 10_000)),
        jugadores: [],
        partida: null,
        fallos: new Map(),
        reloj: setInterval(revisar, REVISION_MS)
      };
      avisar(estado());
    } catch {
      servidor.close();
      if (esta === pedidas) avisar({ ...estado(), error: "puerto" });
    }
  }

  return { abrir, cerrar, quitar, cambiarPlazas, fijarEquipos, publicar, estado, revisar };
}

module.exports = { buscarDirecciones, crearMoviles, leerPagina };
