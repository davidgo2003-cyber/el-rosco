// Las dos ventanas del juego y la comunicación entre ellas.
// La partida vive en la del presentador; la del concursante solo recibe la vista pública.
const { app, BrowserWindow, ipcMain, screen } = require("electron");
const path = require("node:path");
const { crearAlmacen } = require("./almacen");
const { exportarContenido, exportarPreguntas, importarContenido, importarPreguntas } = require("./dialogos");
const { limpiarFutbolistas } = require("./futbolistas");
const { limpiarJuegos } = require("./juegos");
const { limpiarGrupo } = require("./grupo");
const { crearIA } = require("./ia");
const { crearMoviles } = require("./moviles");
const { limpiarColeccion } = require("./preguntas");
const { RAIZ, URL_CONCURSANTE, URL_PRESENTADOR } = require("./protocolo");
const { limpiarPuntuaciones } = require("./puntuaciones");
const { limpiarVista } = require("./vista");

let presentador = null;
let concursante = null;
let ultimaVista = null;
let ia = null;
let moviles = null;

function crearVentana({ url, preload, ...opciones }) {
  const ventana = new BrowserWindow({
    backgroundColor: "#030a2a",
    show: false,
    icon: path.join(__dirname, "..", "build", "icon.png"),
    ...opciones,
    webPreferences: {
      preload: path.join(__dirname, preload),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // El tiempo y las animaciones siguen aunque otra ventana la tape
      backgroundThrottling: false
    }
  });

  // El juego nunca sale de sus propias páginas
  ventana.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  ventana.webContents.on("will-navigate", (evento) => evento.preventDefault());
  ventana.webContents.on("before-input-event", (evento, tecla) => atenderAtajo(ventana, evento, tecla));
  ventana.loadURL(url);
  return ventana;
}

// F11 pantalla completa, Esc para salir de ella, F12 herramientas de desarrollo
function atenderAtajo(ventana, evento, tecla) {
  if (tecla.type !== "keyDown") return;

  if (tecla.key === "F11") {
    ventana.setFullScreen(!ventana.isFullScreen());
    evento.preventDefault();
  } else if (tecla.key === "Escape" && ventana.isFullScreen()) {
    ventana.setFullScreen(false);
    // Que no sirva además para volver atrás en el menú
    evento.preventDefault();
  } else if (tecla.key === "F12" && !app.isPackaged) {
    ventana.webContents.toggleDevTools();
    evento.preventDefault();
  }
}

function abrirPresentador() {
  const ventana = crearVentana({
    url: URL_PRESENTADOR,
    preload: "preload-presentador.js",
    title: "Sabelotodo",
    width: 1280,
    height: 860,
    minWidth: 800,
    minHeight: 640
  });
  presentador = ventana;

  // Se muestra cuando ya está pintada, para evitar el parpadeo en blanco
  ventana.once("ready-to-show", () => ventana.show());
  ventana.on("moved", avisarEstado);
  ventana.on("closed", () => {
    presentador = null;
    ultimaVista = null;
    ia?.cancelar();
    moviles?.cerrar();
    concursante?.close();
  });
}

const monitorDe = (ventana) => screen.getDisplayMatching(ventana.getBounds());

function buscarSegundoMonitor() {
  if (!presentador) return undefined;
  const propio = monitorDe(presentador).id;
  return screen.getAllDisplays().find((monitor) => monitor.id !== propio);
}

function abrirConcursante() {
  if (!presentador) return;
  if (concursante) {
    concursante.show();
    return;
  }

  const monitor = buscarSegundoMonitor();
  const ventana = crearVentana({
    url: URL_CONCURSANTE,
    preload: "preload-concursante.js",
    title: "Sabelotodo - Concursante",
    width: 1000,
    height: 720,
    minWidth: 480,
    minHeight: 400,
    ...(monitor && { x: monitor.bounds.x + 40, y: monitor.bounds.y + 40 })
  });
  concursante = ventana;

  ventana.once("ready-to-show", () => {
    ventana.showInactive();
    if (monitor) ventana.setFullScreen(true);
    // El teclado se queda con quien presenta
    presentador?.focus();
    avisarEstado();
  });
  ventana.on("moved", avisarEstado);
  ventana.on("closed", () => {
    concursante = null;
    avisarEstado();
  });
}

function avisarEstado() {
  if (!presentador) return;
  presentador.webContents.send("pantalla:estado", {
    abierta: concursante !== null,
    aparte: concursante !== null && monitorDe(concursante).id !== monitorDe(presentador).id,
    haySegundoMonitor: buscarSegundoMonitor() !== undefined
  });
}

function atenderMensajes() {
  // Cada canal solo acepta mensajes de la ventana que le corresponde
  const alPresentador = (canal, atender) =>
    ipcMain.on(canal, (evento, dato) => {
      if (presentador && evento.sender === presentador.webContents) atender(dato);
    });

  alPresentador("pantalla:abrir", abrirConcursante);
  alPresentador("pantalla:cerrar", () => concursante?.close());
  alPresentador("pantalla:consultar", avisarEstado);
  alPresentador("vista:publicar", (dato) => {
    const vista = limpiarVista(dato);
    if (!vista) return;
    ultimaVista = vista;
    concursante?.webContents.send("vista:recibir", vista);
  });

  // Igual que alPresentador, pero con respuesta
  const responderPresentador = (canal, atender) =>
    ipcMain.handle(canal, (evento, dato) => {
      if (!presentador || evento.sender !== presentador.webContents) throw new Error("No permitido");
      return atender(dato);
    });

  const enDatos = (archivo) => path.join(app.getPath("userData"), archivo);
  const almacen = crearAlmacen(enDatos("preguntas.json"), limpiarColeccion);
  responderPresentador("preguntas:leer", () => almacen.leer());
  responderPresentador("preguntas:guardar", (dato) => almacen.guardar(dato));
  responderPresentador("preguntas:importar", () => importarPreguntas(presentador));
  responderPresentador("preguntas:exportar", (dato) => exportarPreguntas(presentador, dato));
  responderPresentador("contenido:importar", (tipo) => importarContenido(presentador, tipo));
  responderPresentador("contenido:exportar", (dato) => exportarContenido(presentador, dato));

  const puntuaciones = crearAlmacen(enDatos("puntuaciones.json"), limpiarPuntuaciones);
  responderPresentador("puntuaciones:leer", () => puntuaciones.leer());
  responderPresentador("puntuaciones:guardar", (dato) => puntuaciones.guardar(dato));

  const futbolistas = crearAlmacen(enDatos("futbolistas.json"), limpiarFutbolistas);
  responderPresentador("futbolistas:leer", () => futbolistas.leer());
  responderPresentador("futbolistas:guardar", (dato) => futbolistas.guardar(dato));

  const juegos = crearAlmacen(enDatos("juegos.json"), limpiarJuegos);
  responderPresentador("juegos:leer", () => juegos.leer());
  responderPresentador("juegos:guardar", (dato) => juegos.guardar(dato));

  const grupo = crearAlmacen(enDatos("jugadores.json"), limpiarGrupo);
  responderPresentador("grupo:leer", () => grupo.leer());
  responderPresentador("grupo:guardar", (dato) => grupo.guardar(dato));

  ia = crearIA((letras) => presentador?.webContents.send("ia:avance", letras));
  responderPresentador("ia:estado", () => ia.estado());
  responderPresentador("ia:guardar-clave", (clave) => ia.guardarClave(clave));
  responderPresentador("ia:borrar-clave", () => ia.borrarClave());
  responderPresentador("ia:pedir", (peticion) => ia.pedirPreguntas(peticion));
  responderPresentador("ia:pedir-futbolistas", (peticion) => ia.pedirFutbolistas(peticion));
  responderPresentador("ia:pedir-juego", (peticion) => ia.pedirJuego(peticion));
  alPresentador("ia:cancelar", () => ia.cancelar());
  alPresentador("ia:consola", () => ia.abrirConsola());

  moviles = crearMoviles({
    raiz: RAIZ,
    avisar: (sala) => presentador?.webContents.send("sala:estado", sala),
    alResponder: (respuesta) => presentador?.webContents.send("sala:respuesta", respuesta),
    alPulsar: (pulsacion) => presentador?.webContents.send("sala:pulsacion", pulsacion)
  });
  alPresentador("sala:abrir", () => void moviles.abrir());
  alPresentador("sala:cerrar", () => moviles.cerrar());
  alPresentador("sala:quitar", (id) => moviles.quitar(id));
  alPresentador("sala:plazas", (plazas) => moviles.cambiarPlazas(plazas));
  alPresentador("sala:equipos", (lista) => moviles.fijarEquipos(lista));
  alPresentador("sala:partida", (envio) => moviles.publicar(envio));

  ipcMain.on("vista:pedir", (evento) => {
    if (concursante && evento.sender === concursante.webContents && ultimaVista) {
      evento.sender.send("vista:recibir", ultimaVista);
    }
  });
}

function vigilarMonitores() {
  screen.on("display-added", avisarEstado);
  screen.on("display-removed", () => {
    // Sin su monitor, la pantalla completa del concursante taparía la del presentador
    const tapa =
      presentador && concursante?.isFullScreen() && monitorDe(concursante).id === monitorDe(presentador).id;
    if (tapa) concursante.close();
    avisarEstado();
  });
}

module.exports = { abrirPresentador, atenderMensajes, vigilarMonitores };
