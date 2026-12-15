import { derived, type Readable } from "svelte/store";
import type { PuentePresentador } from "../compartido/puente";
import { COLECCION_VACIA, combinar, listarFichas, type Coleccion, type Ficha } from "../datos/coleccion";
import type { Pregunta } from "../datos/pregunta";
import { problemasDe } from "../datos/validacion";
import { crearArchivo } from "./archivo";

/** Las preguntas del juego más los cambios del usuario, que se guardan en su ordenador. */
export interface Biblioteca {
  /** Preguntas originales del juego, sin cambios. */
  base: readonly Pregunta[];
  /** Preguntas con las que se juega. */
  banco: Readable<readonly Pregunta[]>;
  /** Todas, también las ocultas, para el editor. */
  fichas: Readable<readonly Ficha[]>;
  /** Algo que conviene contar sobre el archivo, o una cadena vacía. */
  aviso: Readable<string>;
  cargar(): Promise<void>;
  /** Aplica un cambio y lo guarda. Si no se puede guardar, devuelve false y todo queda como estaba. */
  cambiar(cambio: (coleccion: Coleccion) => Coleccion): Promise<boolean>;
}

type Puente = Pick<PuentePresentador, "leerPreguntas" | "guardarPreguntas">;

const AVISOS = {
  bien: "",
  recuperado: "El archivo de tus preguntas estaba dañado o no estaba. Se ha recuperado la copia anterior.",
  danado: "El archivo de tus preguntas está dañado. Se ha apartado sin borrarlo y empiezas con la lista vacía.",
  ilegible: "No se puede leer el archivo de tus preguntas. Para no perderlas, ahora no se guardarán cambios."
};

function soloValidas(leida: Coleccion) {
  const validas = (lista: Pregunta[]) => lista.filter((p) => problemasDe(p).length === 0);
  const datos = { ...leida, propias: validas(leida.propias), corregidas: validas(leida.corregidas) };
  const perdidas = leida.propias.length + leida.corregidas.length - datos.propias.length - datos.corregidas.length;
  const aviso = perdidas > 0 ? `Preguntas no válidas en tu archivo, que no se usarán: ${perdidas}.` : "";
  return { datos, aviso };
}

export function crearBiblioteca(base: readonly Pregunta[], puente: Puente | undefined): Biblioteca {
  const { datos, aviso, cargar, cambiar } = crearArchivo<Coleccion>({
    inicial: COLECCION_VACIA,
    puente: puente && { leer: puente.leerPreguntas, guardar: puente.guardarPreguntas },
    avisos: AVISOS,
    revisar: soloValidas
  });

  return {
    base,
    banco: derived(datos, (c) => combinar(base, c)),
    fichas: derived(datos, (c) => listarFichas(base, c)),
    aviso,
    cargar,
    cambiar
  };
}
