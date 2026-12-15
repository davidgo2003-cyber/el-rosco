// API mínima de la ventana del presentador
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("presentador", {
  publicar: (vista) => ipcRenderer.send("vista:publicar", vista),
  abrirPantalla: () => ipcRenderer.send("pantalla:abrir"),
  cerrarPantalla: () => ipcRenderer.send("pantalla:cerrar"),
  alCambiarPantalla: (avisar) => {
    ipcRenderer.on("pantalla:estado", (_evento, estado) => avisar(estado));
    ipcRenderer.send("pantalla:consultar");
  }
});
