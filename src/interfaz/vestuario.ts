import { derived, type Readable } from "svelte/store";
import type { PuentePresentador } from "../compartido/puente";
import { problemasDeFutbolista } from "../datos/futbol";
import { guardarTema, type FutbolistaPropio } from "../datos/plantilla";
import { crearArchivo } from "./archivo";

/** Los futbolistas propios, que se guardan en el ordenador aparte de los del juego. */
export interface Vestuario {
  propios: Readable<readonly FutbolistaPropio[]>;
  aviso: Readable<string>;
  cargar(): Promise<void>;
  /** Cambia todos los de un tema. Si no se puede guardar, devuelve false y todo queda como estaba. */
  guardar(tema: string, futbolistas: readonly FutbolistaPropio[]): Promise<boolean>;
}

type Puente = Pick<PuentePresentador, "leerFutbolistas" | "guardarFutbolistas">;

const AVISOS = {
  bien: "",
  recuperado: "El archivo de tus futbolistas estaba dañado o no estaba. Se ha recuperado la copia anterior.",
  danado: "El archivo de tus futbolistas está dañado. Se ha apartado sin borrarlo y empiezas con la lista vacía.",
  ilegible: "No se puede leer el archivo de tus futbolistas. Para no perderlos, ahora no se guardarán cambios."
};

export function crearVestuario(puente: Puente | undefined): Vestuario {
  const archivo = crearArchivo<{ futbolistas: FutbolistaPropio[] }>({
    inicial: { futbolistas: [] },
    puente: puente && { leer: puente.leerFutbolistas, guardar: puente.guardarFutbolistas },
    avisos: AVISOS,
    revisar: ({ futbolistas }) => {
      const validos = futbolistas.filter((f) => problemasDeFutbolista(f).length === 0);
      const perdidos = futbolistas.length - validos.length;
      const aviso = perdidos > 0 ? `Futbolistas no válidos en tu archivo, que no se usarán: ${perdidos}.` : "";
      return { datos: { futbolistas: validos }, aviso };
    }
  });
  return {
    propios: derived(archivo.datos, ({ futbolistas }) => futbolistas),
    aviso: archivo.aviso,
    cargar: archivo.cargar,
    guardar: (tema, suyos) =>
      archivo.cambiar(({ futbolistas }) => ({ futbolistas: guardarTema(futbolistas, tema, suyos) })).catch(() => false)
  };
}
