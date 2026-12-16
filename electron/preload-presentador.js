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
  exportarPreguntas: (nombre, preguntas) => ipcRenderer.invoke("preguntas:exportar", { nombre, preguntas }),
  leerPuntuaciones: () => ipcRenderer.invoke("puntuaciones:leer"),
  guardarPuntuaciones: (datos) => ipcRenderer.invoke("puntuaciones:guardar", datos),
  leerFutbolistas: () => ipcRenderer.invoke("futbolistas:leer"),
  guardarFutbolistas: (datos) => ipcRenderer.invoke("futbolistas:guardar", datos),
  estadoIA: () => ipcRenderer.invoke("ia:estado"),
  guardarClaveIA: (clave) => ipcRenderer.invoke("ia:guardar-clave", clave),
  borrarClaveIA: () => ipcRenderer.invoke("ia:borrar-clave"),
  pedirPreguntasIA: (peticion) => ipcRenderer.invoke("ia:pedir", peticion),
  pedirFutbolistasIA: (peticion) => ipcRenderer.invoke("ia:pedir-futbolistas", peticion),
  cancelarIA: () => ipcRenderer.send("ia:cancelar"),
  abrirConsolaIA: () => ipcRenderer.send("ia:consola"),
  alAvanzarIA: (avisar) => {
    const recibir = (_evento, letras) => avisar(letras);
    ipcRenderer.on("ia:avance", recibir);
    return () => ipcRenderer.off("ia:avance", recibir);
  }
});
