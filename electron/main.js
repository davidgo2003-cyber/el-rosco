// Proceso principal de Electron: arranca la app.
const { app, BrowserWindow, Menu } = require("electron");
const { atenderProtocolo, declararProtocolo } = require("./protocolo");
const { abrirPresentador, atenderMensajes, vigilarMonitores } = require("./ventanas");

declararProtocolo();

// Sin barra de menú: es un juego, no un editor
Menu.setApplicationMenu(null);

app.whenReady().then(() => {
  atenderProtocolo();
  atenderMensajes();
  vigilarMonitores();
  abrirPresentador();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) abrirPresentador();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
