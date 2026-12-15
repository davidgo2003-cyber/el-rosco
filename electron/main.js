// Proceso principal de Electron: crea la ventana del juego.
const { app, BrowserWindow, Menu } = require("electron");
const path = require("node:path");
const { URL_INICIO, atenderProtocolo, declararProtocolo } = require("./protocolo");

declararProtocolo();

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 800,
    minHeight: 640,
    title: "El Rosco",
    backgroundColor: "#030a2a",
    show: false,
    icon: path.join(__dirname, "..", "build", "icon.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.loadURL(URL_INICIO);

  // Se muestra cuando ya está pintada, para evitar el parpadeo en blanco
  win.once("ready-to-show", () => win.show());

  // Atajos: F11 pantalla completa, Esc para salir de ella, F12 herramientas de desarrollo
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;

    if (input.key === "F11") {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    } else if (input.key === "Escape" && win.isFullScreen()) {
      win.setFullScreen(false);
    } else if (input.key === "F12" && !app.isPackaged) {
      win.webContents.toggleDevTools();
      event.preventDefault();
    }
  });
}

// Sin barra de menú: es un juego, no un editor
Menu.setApplicationMenu(null);

app.whenReady().then(() => {
  atenderProtocolo();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
