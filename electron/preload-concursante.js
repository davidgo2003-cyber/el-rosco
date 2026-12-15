// API mínima de la pantalla del concursante: solo recibe
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("concursante", {
  alRecibirVista: (avisar) => {
    ipcRenderer.on("vista:recibir", (_evento, vista) => avisar(vista));
    ipcRenderer.send("vista:pedir");
  }
});
