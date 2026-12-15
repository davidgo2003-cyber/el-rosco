import { derived, get, readonly, writable, type Readable } from "svelte/store";
import type { PuentePresentador } from "../compartido/puente";
import { anotar, logroDe, quitar, type Logro, type Puntuacion } from "../datos/puntuaciones";
import type { Motor } from "../motor/motor";
import { contarLetras } from "../motor/partida";
import type { EstadoPartida } from "../motor/tipos";
import { crearArchivo } from "./archivo";
import type { Ajustes } from "./sesion";

/** Qué ha pasado con la partida que acaba de terminar. */
export type Anotacion = Logro | { tipo: "sin-nombre" } | { tipo: "error" };

/** Apunta las partidas terminadas y guarda las puntuaciones en el ordenador. */
export interface Marcador {
  /** Todas las partidas, primero las más recientes. */
  partidas: Readable<readonly Puntuacion[]>;
  /** null mientras no haya una partida terminada y apuntada. */
  anotacion: Readable<Anotacion | null>;
  aviso: Readable<string>;
  cargar(): Promise<void>;
  /** Devuelve false si no se ha podido guardar el cambio. */
  borrar(id: string): Promise<boolean>;
}

type Puente = Pick<PuentePresentador, "leerPuntuaciones" | "guardarPuntuaciones">;

const AVISOS = {
  bien: "",
  recuperado: "El archivo de puntuaciones estaba dañado o no estaba. Se ha recuperado la copia anterior.",
  danado: "El archivo de puntuaciones está dañado. Se ha apartado sin borrarlo y empiezas de cero.",
  ilegible: "No se puede leer el archivo de puntuaciones. Para no perderlas, ahora no se guardarán partidas."
};

export function crearMarcador(motor: Motor, ajustes: Readable<Ajustes>, puente: Puente | undefined): Marcador {
  const archivo = crearArchivo<{ partidas: Puntuacion[] }>({
    inicial: { partidas: [] },
    puente: puente && { leer: puente.leerPuntuaciones, guardar: puente.guardarPuntuaciones },
    avisos: AVISOS
  });
  const anotacion = writable<Anotacion | null>(null);
  const borrar = (id: string) => archivo.cambiar(({ partidas }) => ({ partidas: quitar(partidas, id) }));

  let fase = motor.obtenerEstado().fase;
  /** La misma mientras no se prepare otra partida, aunque el final se deshaga. */
  let id = "";
  /** Sube en cada cambio, para descartar el aviso de un guardado que llega tarde. */
  let vez = 0;

  async function apuntar(estado: EstadoPartida) {
    const { nombre, modo, tematica, nivel, segundos } = get(ajustes);
    if (nombre === "") return anotacion.set({ tipo: "sin-nombre" });

    const { acierto, fallo } = contarLetras(estado.rosco);
    const nueva: Puntuacion = {
      id,
      jugador: nombre,
      fecha: new Date().toISOString(),
      modo,
      tematica,
      nivel,
      segundos,
      aciertos: acierto,
      fallos: fallo,
      restanteMs: Math.round(estado.restanteMs)
    };
    const mia = vez;
    let logro: Logro | undefined;
    const bien = await archivo
      .cambiar(({ partidas }) => {
        logro = logroDe(partidas, nueva);
        return { partidas: anotar(partidas, nueva) };
      })
      .catch(() => false);
    if (mia === vez) anotacion.set(bien && logro ? logro : { tipo: "error" });
  }

  motor.suscribir((estado) => {
    const antes = fase;
    fase = estado.fase;
    if (fase === antes) return;
    vez++;
    anotacion.set(null);
    if (fase === "listo") id = crypto.randomUUID();
    if (fase === "fin") void apuntar(estado);
    // Se ha deshecho la última jugada: la partida ya no está terminada
    else if (antes === "fin" && fase === "pausa") void borrar(id).catch(() => false);
  });

  return {
    partidas: derived(archivo.datos, ({ partidas }) => partidas),
    anotacion: readonly(anotacion),
    aviso: archivo.aviso,
    cargar: archivo.cargar,
    borrar
  };
}
