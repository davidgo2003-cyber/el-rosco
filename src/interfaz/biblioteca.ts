import { derived, get, readonly, writable, type Readable } from "svelte/store";
import type { PuentePresentador } from "../compartido/puente";
import { COLECCION_VACIA, combinar, listarFichas, type Coleccion, type Ficha } from "../datos/coleccion";
import type { Pregunta } from "../datos/pregunta";
import { problemasDe } from "../datos/validacion";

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

export function crearBiblioteca(base: readonly Pregunta[], puente: Puente | undefined): Biblioteca {
  const coleccion = writable<Coleccion>(COLECCION_VACIA);
  const aviso = writable("");
  let bloqueada = false;
  // Los cambios esperan a que termine la carga y van de uno en uno
  let cola: Promise<unknown> = Promise.resolve();

  async function leer() {
    if (!puente) return;
    const { estado, coleccion: leida } = await puente.leerPreguntas();
    bloqueada = estado === "ilegible";
    let texto = AVISOS[estado];
    if (leida) {
      const validas = (lista: Pregunta[]) => lista.filter((p) => problemasDe(p).length === 0);
      const limpia = { ...leida, propias: validas(leida.propias), corregidas: validas(leida.corregidas) };
      const perdidas =
        leida.propias.length + leida.corregidas.length - limpia.propias.length - limpia.corregidas.length;
      if (perdidas > 0) texto = `${texto} Preguntas no válidas en tu archivo, que no se usarán: ${perdidas}.`.trim();
      coleccion.set(limpia);
    }
    aviso.set(texto);
  }

  return {
    base,
    banco: derived(coleccion, (c) => combinar(base, c)),
    fichas: derived(coleccion, (c) => listarFichas(base, c)),
    aviso: readonly(aviso),

    cargar() {
      const resultado = cola.then(leer);
      cola = resultado.catch(() => undefined);
      return resultado;
    },

    cambiar(cambio) {
      const resultado = cola.then(async () => {
        if (bloqueada) return false;
        const nueva = cambio(get(coleccion));
        if (puente && !(await puente.guardarPreguntas(nueva))) return false;
        coleccion.set(nueva);
        return true;
      });
      cola = resultado.catch(() => undefined);
      return resultado;
    }
  };
}
