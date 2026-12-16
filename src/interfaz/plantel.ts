import type { Readable } from "svelte/store";
import type { PuentePresentador } from "../compartido/puente";
import { GRUPO_VACIO, type Grupo } from "../datos/grupo";
import { crearArchivo } from "./archivo";

/** Los jugadores y equipos guardados en el ordenador. */
export interface Plantel {
  grupo: Readable<Grupo>;
  aviso: Readable<string>;
  cargar(): Promise<void>;
  /** Si no se puede guardar, devuelve false y todo queda como estaba. */
  cambiar(cambio: (grupo: Grupo) => Grupo): Promise<boolean>;
}

type Puente = Pick<PuentePresentador, "leerGrupo" | "guardarGrupo">;

const AVISOS = {
  bien: "",
  recuperado: "El archivo de jugadores estaba dañado o no estaba. Se ha recuperado la copia anterior.",
  danado: "El archivo de jugadores está dañado. Se ha apartado sin borrarlo y empiezas con la lista vacía.",
  ilegible: "No se puede leer el archivo de jugadores. Para no perderlos, ahora no se guardarán cambios."
};

export function crearPlantel(puente: Puente | undefined): Plantel {
  const archivo = crearArchivo<Grupo>({
    inicial: GRUPO_VACIO,
    puente: puente && { leer: puente.leerGrupo, guardar: puente.guardarGrupo },
    avisos: AVISOS
  });
  return {
    grupo: archivo.datos,
    aviso: archivo.aviso,
    cargar: archivo.cargar,
    cambiar: (cambio) => archivo.cambiar(cambio).catch(() => false)
  };
}
