import type { Coleccion } from "../datos/coleccion";
import type { ErrorIA, PeticionIA, RespuestaIA } from "../datos/generacion";
import type { PeticionFutbolIA } from "../datos/generacionFutbol";
import type { FutbolistaPropio } from "../datos/plantilla";
import type { JuegoPropio, JuegosPropios } from "../datos/propios";
import type { PeticionJuegoIA } from "../datos/generacionJuegos";
import type { Grupo } from "../datos/grupo";
import type { Pregunta } from "../datos/pregunta";
import type { Puntuacion } from "../datos/puntuaciones";
import type { EnvioMecha, RespuestaMovil } from "./mecha";
import type { VistaPantalla } from "./minijuegos";
import type { SalaMoviles } from "./moviles";
import type { EnvioPulsadores, PulsacionMovil } from "./pulsadores";

/** Contenido de un archivo de datos del usuario. */
export interface Lectura<T> {
  estado: "bien" | "recuperado" | "danado" | "ilegible";
  /** null si todavía no hay nada guardado o no se ha podido leer. */
  datos: T | null;
}

export interface EstadoPantalla {
  abierta: boolean;
  /** Está en un monitor distinto al del presentador. */
  aparte: boolean;
  haySegundoMonitor: boolean;
}

/** Contenidos propios que se pueden importar y exportar (ver CONTENIDOS en electron/dialogos.js). */
export type TipoContenido = "futbolistas" | JuegoPropio;

/** API que ofrece electron/preload-presentador.js. */
export interface PuentePresentador {
  publicar(vista: VistaPantalla): void;
  abrirPantalla(): void;
  cerrarPantalla(): void;
  alCambiarPantalla(avisar: (estado: EstadoPantalla) => void): void;
  leerPreguntas(): Promise<Lectura<Coleccion>>;
  guardarPreguntas(coleccion: Coleccion): Promise<boolean>;
  /** null si se cancela. Los datos llegan sin revisar; son null si el archivo no se puede leer. */
  importarPreguntas(): Promise<{ archivo: string; datos: unknown } | null>;
  exportarPreguntas(nombre: string, preguntas: Pregunta[]): Promise<"guardado" | "cancelado" | "error">;
  /** Lo mismo para los contenidos propios de los demás juegos. */
  importarContenido(tipo: TipoContenido): Promise<{ archivo: string; datos: unknown } | null>;
  exportarContenido(tipo: TipoContenido, nombre: string, datos: unknown): Promise<"guardado" | "cancelado" | "error">;
  leerPuntuaciones(): Promise<Lectura<{ partidas: Puntuacion[] }>>;
  guardarPuntuaciones(datos: { partidas: Puntuacion[] }): Promise<boolean>;
  leerFutbolistas(): Promise<Lectura<{ futbolistas: FutbolistaPropio[] }>>;
  guardarFutbolistas(datos: { futbolistas: FutbolistaPropio[] }): Promise<boolean>;
  leerJuegos(): Promise<Lectura<JuegosPropios>>;
  guardarJuegos(datos: JuegosPropios): Promise<boolean>;
  leerGrupo(): Promise<Lectura<Grupo>>;
  guardarGrupo(grupo: Grupo): Promise<boolean>;
  /** La clave se puede guardar y borrar, pero no leer. */
  estadoIA(): Promise<{ hayClave: boolean; sePuedeGuardar: boolean }>;
  /** Comprueba la clave y la guarda cifrada. Devuelve null si todo va bien. */
  guardarClaveIA(clave: string): Promise<ErrorIA | null>;
  borrarClaveIA(): Promise<void>;
  pedirPreguntasIA(peticion: PeticionIA): Promise<RespuestaIA>;
  pedirFutbolistasIA(peticion: PeticionFutbolIA): Promise<RespuestaIA>;
  pedirJuegoIA(peticion: PeticionJuegoIA): Promise<RespuestaIA>;
  cancelarIA(): void;
  abrirConsolaIA(): void;
  /** Abre la sala para los móviles. El resultado llega por alCambiarSala. */
  abrirSala(): void;
  cerrarSala(): void;
  quitarJugador(id: string): void;
  /** Cuántos jugadores caben en la sala. */
  cambiarPlazas(plazas: number): void;
  /** En la Noche de concurso, los móviles eligen uno de estos equipos en vez de escribir su nombre; null lo quita. */
  fijarEquiposSala(lista: readonly string[] | null): void;
  alCambiarSala(avisar: (sala: SalaMoviles) => void): () => void;
  /** Lo que ven los móviles durante la partida, o null para volver a la sala. */
  publicarPartida(envio: EnvioMecha | EnvioPulsadores | null): void;
  alResponderMovil(avisar: (respuesta: RespuestaMovil) => void): () => void;
  alPulsarMovil(avisar: (pulsacion: PulsacionMovil) => void): () => void;
  /** Avisa de las letras, o los puestos, que van llegando. Devuelve una función para dejar de escuchar. */
  alAvanzarIA(avisar: (letras: string[]) => void): () => void;
}

/** API que ofrece electron/preload-concursante.js: solo recibe. */
export interface PuenteConcursante {
  alRecibirVista(avisar: (vista: VistaPantalla) => void): void;
}

declare global {
  interface Window {
    presentador?: PuentePresentador;
    concursante?: PuenteConcursante;
  }
}
