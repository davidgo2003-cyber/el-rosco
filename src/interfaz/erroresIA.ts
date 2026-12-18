import type { ErrorIA } from "../datos/generacion";

/** Lo que se le cuenta al usuario de cada error de la IA. */
export const ERRORES: Record<ErrorIA, string> = {
  formato: "Eso no parece una clave. Empieza por sk-ant- y se copia entera.",
  cifrado: "No se ha podido guardar la clave cifrada en este ordenador.",
  clave: "La clave no es válida o se ha borrado en la consola. Pon otra.",
  saldo: "No queda saldo o has llegado a tu límite de gasto. Revísalo en la consola de Claude.",
  permiso: "Tu clave no tiene acceso a este modelo. Revísala en la consola de Claude.",
  limite: "Demasiadas peticiones seguidas. Espera un minuto y prueba otra vez.",
  conexion: "No hay conexión con la IA. Comprueba internet. Puedes jugar con lo que ya tienes.",
  servicio: "El servicio de IA no responde ahora mismo. Prueba dentro de un rato.",
  peticion: "La IA no ha aceptado la petición. Comprueba en la consola que tienes saldo y prueba con otra temática.",
  rechazo: "La IA no ha querido escribir sobre esa temática. Prueba con otra.",
  respuesta: "La respuesta ha llegado incompleta. Prueba otra vez.",
  ocupado: "La IA ya está con otro encargo.",
  cancelado: ""
};
