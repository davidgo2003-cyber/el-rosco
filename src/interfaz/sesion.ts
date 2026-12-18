import { derived, get, readable, readonly, writable, type Readable } from "svelte/store";
import { gruposPara, listarTematicas, sortearRapidas, sortearRosco, TEMATICA_GENERAL, type Filtro } from "../datos/banco";
import { opcionesPara, sortearReto } from "../datos/retos";
import { sortearTema, type TemaSubasta } from "../datos/subasta";
import { barajarPalabras, type PalabraMimica } from "../datos/mimica";
import { sortearTablero, type CategoriaAltura, type Tablero } from "../datos/alturas";
import {
  juntarAlturas,
  juntarMimica,
  juntarPrecios,
  juntarSubasta,
  juntarVetadas,
  SIN_PROPIOS,
  type JuegosPropios
} from "../datos/propios";
import { barajarPrecios, type ObjetoPrecio } from "../datos/precios";
import { barajarVetadas, type TarjetaVetada } from "../datos/vetadas";
import { esCorrecta } from "../datos/correccion";
import type { Casilla, Formacion } from "../datos/formaciones";
import { FUTBOLISTAS, sortearOnce } from "../datos/futbol";
import { delJuegoCorregidos, delTema, type FutbolistaPropio } from "../datos/plantilla";
import type { Ficha, Pregunta } from "../datos/pregunta";
import type { Juego, Modo } from "../datos/puntuaciones";
import type { Tarjeta } from "../compartido/arbol";
import type { Reto } from "../motor/arbol";
import type { Motor } from "../motor/motor";
import { turnoDe } from "../motor/partida";
import type { TipoJugada, Turno } from "../motor/tipos";

export type { Juego, Modo };

/** Tiempo con el que se abre cada juego la primera vez. */
export const SEGUNDOS: Record<Juego, number> = { rosco: 150, futbol: 90 };

/** Lo que se elige en la pantalla de inicio. */
export interface Ajustes extends Filtro {
  juego: Juego;
  modo: Modo;
  nombre: string;
  /** Nombre del segundo jugador. Solo cuenta en el 1 contra 1. */
  rival: string;
  segundos: number;
  /** Solo cuenta en el fútbol, que no usa la temática. */
  formacion: Formacion;
  /** Tema de los futbolistas propios, o una cadena vacía para jugar con los del juego. */
  tema: string;
}

/** Cómo se llama a cada jugador de un duelo, aunque no haya escrito su nombre. */
export const nombresDe = ({ nombre, rival }: Pick<Ajustes, "nombre" | "rival">): [string, string] => [
  nombre || "Jugador 1",
  rival || "Jugador 2"
];

/** Qué ha pasado con una respuesta escrita. */
export interface Resultado {
  tipo: TipoJugada;
  letra: Casilla;
  respuesta: string;
}

export interface Sesion {
  motor: Motor;
  tematicas: Readable<readonly string[]>;
  /** Lo del juego más lo propio de La Subasta, Mímica y Cinco alturas. */
  contenidos: Readable<{
    subasta: TemaSubasta[];
    mimica: PalabraMimica[];
    alturas: CategoriaAltura[];
    vetadas: TarjetaVetada[];
    precios: ObjetoPrecio[];
  }>;
  /** Últimos ajustes usados. Se conservan al volver al inicio. */
  ajustes: Readable<Ajustes>;
  /**
   * Preguntas de quien tiene el turno, en el orden del rosco.
   * Incluyen la respuesta: solo para el presentador.
   */
  preguntas: Readable<readonly Ficha[]>;
  /** Las del otro jugador de un duelo. Vacía con un solo concursante. */
  preguntasRival: Readable<readonly Ficha[]>;
  /**
   * Sortea un rosco o un once, o dos en un duelo, y lo deja listo.
   * Sin ajustes, repite los de la última partida. En un duelo, empieza entonces el otro jugador.
   * No hace nada si hay una partida en marcha.
   */
  prepararPartida(nuevos?: Ajustes): void;
  /**
   * Corrige una respuesta escrita y hace la jugada. Sin texto, pasa palabra.
   * Devuelve null si no se estaba jugando o si el tiempo ya se había acabado.
   */
  responder(texto: string): Resultado | null;
  /** Preguntas cortas para un minijuego, cada una de una letra. No toca la partida. */
  sortearRapidas(cuantas: number, filtro: Filtro): Pregunta[];
  /** Una pregunta del árbol que no sea ninguna de las usadas, y la apunta como vista. */
  sacarTarjeta(reto: Reto, filtro: Filtro, usadas: readonly string[]): Tarjeta;
  /** Recuerda que estas preguntas ya han salido. */
  apuntarVistas(ids: readonly string[]): void;
  /** Un tema de La Subasta que no sea ninguno de los usados, y lo apunta como visto. */
  sacarTema(tematica: string, usados: readonly string[]): TemaSubasta;
  /** Las palabras de Mímica en el orden en que saldrán. No apunta ninguna como vista. */
  barajarMimica(filtro: Filtro): PalabraMimica[];
  /** Un tablero de Cinco alturas. Las cartas se apuntan como vistas al elegirlas. */
  sortearAlturas(tematica: string): Tablero;
  /** Las tarjetas de Palabras vetadas en el orden en que saldrán. No apunta ninguna como vista. */
  barajarVetadas(filtro: Filtro): TarjetaVetada[];
  /** Los objetos de Sin pasarse en el orden en que saldrán. No apunta ninguno como visto. */
  barajarPrecios(tematica: string): ObjetoPrecio[];
}

/** Recuerdo de las preguntas que ya han salido, aunque se cierre la app. */
export interface Memoria {
  leer(): readonly string[];
  guardar(vistas: readonly string[]): void;
}

const SIN_MEMORIA: Memoria = { leer: () => [], guardar: () => undefined };

/** Las mismas listas sin las preguntas que ya tiene el otro jugador. */
function sinRepetir(grupos: readonly (readonly Pregunta[])[], suyas: readonly Ficha[]) {
  const usadas = new Set(suyas.map((p) => p.id));
  return grupos.map((grupo) => grupo.filter((p) => !usadas.has(p.id)));
}

/** Une el motor, que solo conoce letras, con las preguntas de la partida. */
export function crearSesion(
  motor: Motor,
  banco: Readable<readonly Pregunta[]>,
  /** Preguntas del juego, por si el usuario ha ocultado todas las de una letra. */
  reserva: readonly Pregunta[],
  memoria: Memoria = SIN_MEMORIA,
  futbolistas: Readable<readonly FutbolistaPropio[]> = readable([]),
  juegos: Readable<JuegosPropios> = readable(SIN_PROPIOS)
): Sesion {
  const tematicas = derived(banco, listarTematicas);
  const contenidos = derived(juegos, (j) => ({
    subasta: juntarSubasta(j.subasta),
    mimica: juntarMimica(j.mimica),
    alturas: juntarAlturas(j.alturas),
    vetadas: juntarVetadas(j.vetadas),
    precios: juntarPrecios(j.precios)
  }));
  const ajustes = writable<Ajustes>({
    juego: "rosco",
    modo: "familiar",
    nombre: "",
    rival: "",
    segundos: SEGUNDOS.rosco,
    tematica: TEMATICA_GENERAL,
    nivel: "mezclado",
    formacion: "4-3-3",
    tema: ""
  });
  /** Un rosco de preguntas por jugador. */
  const roscos = writable<readonly (readonly Ficha[])[]>([]);
  const turno = readable<Turno>(0, (avisar) => motor.suscribir((estado) => avisar(turnoDe(estado))));
  const preguntas = derived([roscos, turno], ([r, t]) => r[t] ?? []);
  const preguntasRival = derived([roscos, turno], ([r, t]) => (r.length > 1 ? r[1 - t]! : []));
  let empieza: Turno = 0;
  let vistas = memoria.leer();

  function apuntarVistas(ids: readonly string[]) {
    const nuevas = new Set(ids);
    vistas = [...vistas.filter((id) => !nuevas.has(id)), ...ids];
    memoria.guardar(vistas);
  }

  // Cuentan como vistas al empezar, no al prepararlas: si se vuelve atrás no se gastan
  let sinApuntar = false;
  motor.suscribir(({ fase }) => {
    if (fase !== "jugando" || !sinApuntar) return;
    sinApuntar = false;
    apuntarVistas(get(roscos).flat().map((pregunta) => pregunta.id));
  });

  return {
    motor,
    tematicas,
    ajustes: readonly(ajustes),
    preguntas,
    preguntasRival,
    apuntarVistas,
    sortearRapidas: (cuantas, filtro) => sortearRapidas([...gruposPara(get(banco), filtro), reserva], cuantas, vistas),

    sacarTarjeta(reto, filtro, usadas) {
      // Con la reserva al final: solo hace falta si el usuario ha ocultado casi todo
      const todas = [...new Map([...reserva, ...get(banco)].map((p) => [p.id, p])).values()];
      const pregunta = sortearReto(get(banco).length > 60 ? get(banco) : todas, reto, filtro, usadas, vistas);
      apuntarVistas([pregunta.id]);
      return { pregunta, opciones: reto === "opciones" ? opcionesPara(pregunta, todas) : null };
    },

    contenidos,
    barajarMimica: (filtro) => barajarPalabras(get(contenidos).mimica, filtro, vistas),
    sortearAlturas: (tematica) => sortearTablero(get(contenidos).alturas, tematica, vistas),
    barajarVetadas: (filtro) => barajarVetadas(get(contenidos).vetadas, filtro, vistas),
    barajarPrecios: (tematica) => barajarPrecios(get(contenidos).precios, tematica, vistas),

    sacarTema(tematica, usados) {
      const tema = sortearTema(get(contenidos).subasta, tematica, usados, vistas);
      apuntarVistas([tema.id]);
      return tema;
    },

    prepararPartida(nuevos) {
      const { fase } = motor.obtenerEstado();
      if (fase === "jugando" || fase === "pausa") return;

      const elegidos = nuevos ?? get(ajustes);
      const duelo = elegidos.modo === "duelo";
      const sorteados: (readonly Ficha[])[] = [];
      if (elegidos.juego === "futbol") {
        const { formacion, nivel } = elegidos;
        const propios = delTema(get(futbolistas), elegidos.tema);
        const juego = delJuegoCorregidos(FUTBOLISTAS, get(futbolistas));
        const once = sortearOnce(formacion, nivel, { vistas, propios, juego });
        sorteados.push(once);
        if (duelo) sorteados.push(sortearOnce(formacion, nivel, { vistas, propios, juego, rival: once }));
      } else {
        const grupos = [...gruposPara(get(banco), elegidos), reserva];
        const rosco = sortearRosco(grupos, vistas);
        sorteados.push(rosco);
        if (duelo) sorteados.push(sortearRosco(sinRepetir(grupos, rosco), vistas));
      }
      empieza = nuevos || empieza === 1 ? 0 : 1;
      sinApuntar = true;
      ajustes.set({ ...elegidos, nombre: elegidos.nombre.trim(), rival: elegidos.rival.trim() });
      roscos.set(sorteados);
      motor.enviar({
        tipo: "configurar",
        letras: sorteados[0]!.map((pregunta) => pregunta.letra),
        configuracion: { duracionMs: elegidos.segundos * 1000 },
        ...(sorteados.length > 1 && { duelo: { empieza } })
      });
    },

    responder(texto) {
      const antes = motor.obtenerEstado();
      const pregunta = antes.actual === null ? undefined : get(preguntas)[antes.actual];
      if (antes.fase !== "jugando" || !pregunta) return null;

      const tipo = texto.trim() === "" ? "pasar" : esCorrecta(texto, pregunta) ? "acierto" : "fallo";
      motor.enviar({ tipo });
      const aceptada = motor.obtenerEstado().historial.length > antes.historial.length;
      return aceptada ? { tipo, letra: pregunta.letra, respuesta: pregunta.respuesta } : null;
    }
  };
}
