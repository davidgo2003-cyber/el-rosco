import { derived, get, readonly, writable, type Readable } from "svelte/store";
import type { PuentePresentador } from "../compartido/puente";
import { anotar, logroDe, quitar, type Logro, type Puntuacion } from "../datos/puntuaciones";
import type { Motor } from "../motor/motor";
import { contarLetras, ganadorDe, ladosDe } from "../motor/partida";
import type { EstadoLetra, EstadoPartida, Lado } from "../motor/tipos";
import { crearArchivo } from "./archivo";
import { nombresDe, type Ajustes } from "./sesion";

/** Qué ha pasado con la partida que acaba de terminar. */
export type Anotacion = Logro | { tipo: "sin-nombre" } | { tipo: "error" };

/** Apunta las partidas terminadas y guarda las puntuaciones en el ordenador. */
export interface Marcador {
  /** Todas las partidas, primero las más recientes. */
  partidas: Readable<readonly Puntuacion[]>;
  /** Una por jugador, en su orden. Vacía mientras no haya una partida terminada y apuntada. */
  anotaciones: Readable<readonly Anotacion[]>;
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
  const anotaciones = writable<readonly Anotacion[]>([]);
  const borrar = (id: string) => archivo.cambiar(({ partidas }) => ({ partidas: quitar(partidas, id) }));

  let fase = motor.obtenerEstado().fase;
  /** La misma mientras no se prepare otra partida, aunque el final se deshaga. */
  let id = "";
  /** Sube en cada cambio, para descartar el aviso de un guardado que llega tarde. */
  let vez = 0;

  /** Las partidas que hay que guardar: una, o una por jugador en un duelo. null si falta el nombre. */
  function partidasDe(estado: EstadoPartida): (Puntuacion | null)[] {
    const elegidos = get(ajustes);
    const { modo, nivel, segundos } = elegidos;
    const futbol = elegidos.juego === "futbol";
    const tematica = futbol ? elegidos.formacion : elegidos.tematica;
    const fecha = new Date().toISOString();
    const crear = (lado: Lado, jugador: string, n: number, duelo?: Puntuacion["duelo"]): Puntuacion | null => {
      if (jugador === "") return null;
      const { acierto, fallo } = contarLetras(lado.rosco);
      const restanteMs = Math.round(lado.restanteMs);
      const comun = { id: `${id}-${n}`, jugador, fecha, modo, tematica, nivel, segundos, restanteMs };
      const con = (estado: EstadoLetra) => lado.rosco.filter((c) => c.estado === estado).map((c) => c.letra);
      const casillas = { bien: con("acierto"), mal: con("fallo") };
      return {
        ...comun,
        ...(futbol && { juego: "futbol" }),
        aciertos: acierto,
        fallos: fallo,
        casillas,
        ...(duelo && { duelo })
      };
    };

    const lados = ladosDe(estado);
    if (!lados) return [crear(estado, elegidos.nombre, 0)];
    const ganador = ganadorDe(estado);
    const nombres = nombresDe(elegidos);
    return lados.map((lado, n) =>
      crear(lado, n === 0 ? elegidos.nombre : elegidos.rival, n, {
        rival: nombres[1 - n]!,
        resultado: ganador === "empate" ? "empata" : ganador === n ? "gana" : "pierde"
      })
    );
  }

  async function apuntar(estado: EstadoPartida) {
    const nuevas = partidasDe(estado);
    const mia = vez;
    let resultado: Anotacion[] = [];
    const bien =
      nuevas.every((nueva) => nueva === null) ||
      (await archivo
        .cambiar(({ partidas }) => {
          resultado = nuevas.map((nueva) => (nueva ? logroDe(partidas, nueva) : { tipo: "sin-nombre" }));
          return { partidas: nuevas.reduce<Puntuacion[]>((lista, p) => (p ? anotar(lista, p) : lista), partidas) };
        })
        .catch(() => false));
    if (mia !== vez) return;
    if (resultado.length === 0 || !bien) {
      resultado = nuevas.map((nueva) => ({ tipo: nueva ? "error" : "sin-nombre" }));
    }
    anotaciones.set(resultado);
  }

  motor.suscribir((estado) => {
    const antes = fase;
    fase = estado.fase;
    if (fase === antes) return;
    vez++;
    anotaciones.set([]);
    if (fase === "listo") id = crypto.randomUUID();
    if (fase === "fin") void apuntar(estado);
    // Se ha deshecho la última jugada: la partida ya no está terminada
    else if (antes === "fin" && fase === "pausa") {
      void archivo
        .cambiar(({ partidas }) => ({ partidas: partidas.filter((p) => !p.id.startsWith(`${id}-`)) }))
        .catch(() => false);
    }
  });

  return {
    partidas: derived(archivo.datos, ({ partidas }) => partidas),
    anotaciones: readonly(anotaciones),
    aviso: archivo.aviso,
    cargar: archivo.cargar,
    borrar
  };
}
