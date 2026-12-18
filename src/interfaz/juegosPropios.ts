import { derived, type Readable } from "svelte/store";
import type { PuentePresentador } from "../compartido/puente";
import { revisarPropios, SIN_PROPIOS, type JuegoPropio, type JuegosPropios } from "../datos/propios";
import { contar } from "./texto";
import { crearArchivo } from "./archivo";

/** Lo propio de La Subasta, Mímica y Cinco alturas, guardado en juegos.json. */
export interface Taller {
  propios: Readable<JuegosPropios>;
  aviso: Readable<string>;
  cargar(): Promise<void>;
  /** Cambia la lista de un juego. Si no se puede guardar, devuelve false y todo queda como estaba. */
  guardar<J extends JuegoPropio>(juego: J, lista: JuegosPropios[J]): Promise<boolean>;
}

type Puente = Pick<PuentePresentador, "leerJuegos" | "guardarJuegos">;

const AVISOS = {
  bien: "",
  recuperado: "El archivo de tus temas y palabras estaba dañado o no estaba. Se ha recuperado la copia anterior.",
  danado: "El archivo de tus temas y palabras está dañado. Se ha apartado sin borrarlo y empiezas sin ellos.",
  ilegible: "No se puede leer el archivo de tus temas y palabras. Para no perderlos, ahora no se guardarán cambios."
};

export function crearTaller(puente: Puente | undefined): Taller {
  const archivo = crearArchivo<JuegosPropios>({
    inicial: SIN_PROPIOS,
    puente: puente && { leer: puente.leerJuegos, guardar: puente.guardarJuegos },
    avisos: AVISOS,
    revisar: (datos) => {
      const { propios, descartados } = revisarPropios(datos);
      const aviso = descartados > 0 ? `En tu archivo hay ${contar(descartados, "elemento")} no válido que no se usará.` : "";
      return { datos: propios, aviso };
    }
  });
  return {
    propios: derived(archivo.datos, (d) => d),
    aviso: archivo.aviso,
    cargar: archivo.cargar,
    guardar: (juego, lista) => archivo.cambiar((d) => ({ ...d, [juego]: lista })).catch(() => false)
  };
}
