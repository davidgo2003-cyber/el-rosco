/* Lo que enseña una partida de Enigma en la pantalla grande. No importa el banco de preguntas. */
import { patronDe, type Enigma, type TipoEnigma } from "../datos/enigma";
import type { Cara } from "../datos/grupo";
import { equipoDelEnigma, turnosDelEnigma, valorEnigma, type EstadoEnigma, type PasoEnigma } from "../motor/enigma";
import type { Fase } from "../motor/tipos";
import type { Decorado } from "./vista";

/**
 * El mensaje cifrado lo ve todo el mundo; la solución, solo al acabar el enigma.
 * La definición sale con la primera pista y la primera y la última letra, con la segunda.
 * Al añadir un campo, hay que añadirlo también en electron/minijuegos.js.
 */
export interface VistaEnigma {
  minijuego: "enigma";
  decorado: Decorado;
  fase: Exclude<Fase, "configuracion">;
  equipos: { nombre: string; cara: Cara; puntos: number }[];
  turno: number;
  turnos: number;
  /** El equipo del turno, por su sitio. */
  enJuego: number;
  paso: PasoEnigma;
  tipo: TipoEnigma;
  /** Vacío hasta que arranca el reloj. */
  cifrado: string[][];
  clave: string;
  leyenda: { simbolo: string; letra: string }[] | null;
  /** Letras de cada palabra. */
  largos: number[];
  pistas: number;
  definicion: string | null;
  patron: string[][] | null;
  solucion: string | null;
  /** Lo que vale ahora. */
  valor: number;
  segundos: number;
  duracion: number;
  ultima: { equipo: number; puntos: number } | null;
  ganadores: number[] | null;
}

export function crearVistaEnigma(
  estado: EstadoEnigma,
  equipos: readonly { nombre: string; cara: Cara }[],
  enigma: (Enigma & { definicion: string }) | null,
  decorado: Decorado
): VistaEnigma | null {
  const { fase, paso, pistas, ultima, ganadores } = estado;
  if (fase === "configuracion" || !enigma) return null;
  const ids = estado.equipos.map((e) => e.id);
  const sitio = (id: string) => ids.indexOf(id);
  const acabado = paso === "resuelto" || paso === "fallado";
  const visto = paso !== "preparado";
  return {
    minijuego: "enigma",
    decorado,
    fase,
    equipos: estado.equipos.map(({ puntos }, i) => ({
      nombre: equipos[i]?.nombre ?? "",
      cara: equipos[i]?.cara ?? { color: "gris", avatar: "robot" },
      puntos
    })),
    turno: estado.turno,
    turnos: turnosDelEnigma(estado),
    enJuego: sitio(equipoDelEnigma(estado)),
    paso,
    tipo: enigma.tipo,
    cifrado: visto ? enigma.cifrado.map((p) => [...p]) : [],
    clave: enigma.clave,
    leyenda: visto && enigma.leyenda ? enigma.leyenda.map((l) => ({ ...l })) : null,
    largos: enigma.solucion.split(" ").map((p) => [...p].length),
    pistas,
    definicion: acabado || (visto && pistas >= 1) ? enigma.definicion : null,
    patron: !acabado && visto && pistas >= 2 ? patronDe(enigma.solucion) : null,
    solucion: acabado ? enigma.solucion : null,
    valor: valorEnigma(estado),
    segundos: Math.ceil(estado.restanteMs / 1000),
    duracion: Math.ceil(estado.duracionMs / 1000),
    ultima: paso === "resuelto" && ultima ? { equipo: sitio(ultima.equipo), puntos: ultima.puntos } : null,
    ganadores: fase === "fin" && ganadores ? ganadores.map(sitio) : null
  };
}
