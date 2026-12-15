// API mínima de la ventana del presentador
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("presentador", {
  publicar: (vista) => ipcRenderer.send("vista:publicar", vista),
  abrirPantalla: () => ipcRenderer.send("pantalla:abrir"),
  cerrarPantalla: () => ipcRenderer.send("pantalla:cerrar"),
  alCambiarPantalla: (avisar) => {
    ipcRenderer.on("pantalla:estado", (_evento, estado) => avisar(estado));
    ipcRenderer.send("pantalla:consultar");
  },
  leerPreguntas: () => ipcRenderer.invoke("preguntas:leer"),
  guardarPreguntas: (coleccion) => ipcRenderer.invoke("preguntas:guardar", coleccion),
  importarPreguntas: () => ipcRenderer.invoke("preguntas:importar"),
  exportarPreguntas: (nombre, preguntas) => ipcRenderer.invoke("preguntas:exportar", { nombre, preguntas })
});
