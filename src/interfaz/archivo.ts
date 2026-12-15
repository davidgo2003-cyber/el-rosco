import { get, readonly, writable, type Readable } from "svelte/store";
import type { Lectura } from "../compartido/puente";

/** Datos del usuario que se guardan en un archivo de su ordenador. */
export interface Archivo<T> {
  datos: Readable<T>;
  /** Algo que conviene contar sobre el archivo, o una cadena vacía. */
  aviso: Readable<string>;
  cargar(): Promise<void>;
  /** Aplica un cambio y lo guarda. Si no se puede guardar, devuelve false y todo queda como estaba. */
  cambiar(cambio: (datos: T) => T): Promise<boolean>;
}

interface Opciones<T> {
  /** Lo que hay mientras no se haya guardado nada. */
  inicial: T;
  /** Sin él, los cambios solo duran mientras la app está abierta. */
  puente: { leer(): Promise<Lectura<T>>; guardar(datos: T): Promise<boolean> } | undefined;
  avisos: Record<Lectura<T>["estado"], string>;
  /** Última revisión de lo leído. Puede añadir un aviso. */
  revisar?: (leidos: T) => { datos: T; aviso: string };
}

export function crearArchivo<T>({ inicial, puente, avisos, revisar }: Opciones<T>): Archivo<T> {
  const datos = writable(inicial);
  const aviso = writable("");
  let bloqueado = false;
  // Los cambios esperan a que termine la carga y van de uno en uno
  let cola: Promise<unknown> = Promise.resolve();

  async function leer() {
    if (!puente) return;
    const lectura = await puente.leer();
    bloqueado = lectura.estado === "ilegible";
    let texto = avisos[lectura.estado];
    if (lectura.datos) {
      const revisados = revisar?.(lectura.datos) ?? { datos: lectura.datos, aviso: "" };
      texto = `${texto} ${revisados.aviso}`.trim();
      datos.set(revisados.datos);
    }
    aviso.set(texto);
  }

  return {
    datos: readonly(datos),
    aviso: readonly(aviso),

    cargar() {
      const resultado = cola.then(leer);
      cola = resultado.catch(() => undefined);
      return resultado;
    },

    cambiar(cambio) {
      const resultado = cola.then(async () => {
        if (bloqueado) return false;
        const nuevos = cambio(get(datos));
        if (puente && !(await puente.guardar(nuevos))) return false;
        datos.set(nuevos);
        return true;
      });
      cola = resultado.catch(() => undefined);
      return resultado;
    }
  };
}
