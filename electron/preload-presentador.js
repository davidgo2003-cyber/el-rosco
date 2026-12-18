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
  importarContenido: (tipo) => ipcRenderer.invoke("contenido:importar", tipo),
  exportarContenido: (tipo, nombre, datos) => ipcRenderer.invoke("contenido:exportar", { tipo, nombre, datos }),
  leerJuegos: () => ipcRenderer.invoke("juegos:leer"),
  guardarJuegos: (datos) => ipcRenderer.invoke("juegos:guardar", datos),
  leerFutbolistas: () => ipcRenderer.invoke("futbolistas:leer"),
  guardarFutbolistas: (datos) => ipcRenderer.invoke("futbolistas:guardar", datos),
  leerGrupo: () => ipcRenderer.invoke("grupo:leer"),
  guardarGrupo: (grupo) => ipcRenderer.invoke("grupo:guardar", grupo),
  estadoIA: () => ipcRenderer.invoke("ia:estado"),
  guardarClaveIA: (clave) => ipcRenderer.invoke("ia:guardar-clave", clave),
  borrarClaveIA: () => ipcRenderer.invoke("ia:borrar-clave"),
  pedirPreguntasIA: (peticion) => ipcRenderer.invoke("ia:pedir", peticion),
  pedirFutbolistasIA: (peticion) => ipcRenderer.invoke("ia:pedir-futbolistas", peticion),
  pedirJuegoIA: (peticion) => ipcRenderer.invoke("ia:pedir-juego", peticion),
  cancelarIA: () => ipcRenderer.send("ia:cancelar"),
  abrirConsolaIA: () => ipcRenderer.send("ia:consola"),
  abrirSala: () => ipcRenderer.send("sala:abrir"),
  cerrarSala: () => ipcRenderer.send("sala:cerrar"),
  quitarJugador: (id) => ipcRenderer.send("sala:quitar", id),
  alCambiarSala: (avisar) => {
    const recibir = (_evento, sala) => avisar(sala);
    ipcRenderer.on("sala:estado", recibir);
    return () => ipcRenderer.off("sala:estado", recibir);
  },
  cambiarPlazas: (plazas) => ipcRenderer.send("sala:plazas", plazas),
  fijarEquiposSala: (lista) => ipcRenderer.send("sala:equipos", lista),
  publicarPartida: (envio) => ipcRenderer.send("sala:partida", envio),
  alResponderMovil: (avisar) => {
    const recibir = (_evento, respuesta) => avisar(respuesta);
    ipcRenderer.on("sala:respuesta", recibir);
    return () => ipcRenderer.off("sala:respuesta", recibir);
  },
  alPulsarMovil: (avisar) => {
    const recibir = (_evento, pulsacion) => avisar(pulsacion);
    ipcRenderer.on("sala:pulsacion", recibir);
    return () => ipcRenderer.off("sala:pulsacion", recibir);
  },
  alAvanzarIA: (avisar) => {
    const recibir = (_evento, letras) => avisar(letras);
    ipcRenderer.on("ia:avance", recibir);
    return () => ipcRenderer.off("ia:avance", recibir);
  }
});
