/* Sonidos propios creados con Web Audio: no hay archivos ni licencias. */
import type { Suceso } from "../compartido/sucesos";
import type { Decorado } from "../compartido/vista";

/** Sonidos de los menús y de los minijuegos, que no vienen de una jugada del rosco. */
export type Efecto =
  | { tipo: "ficha"; indice: number }
  | { tipo: "ola" }
  | { tipo: "mover" }
  | { tipo: "entrar" }
  // Doce campanadas
  | { tipo: "cuartos" }
  | { tipo: "campanada" }
  | { tipo: "tictac"; segundos: number }
  | { tipo: "final"; pleno: boolean }
  // Mecha corta
  | { tipo: "casi" }
  | { tipo: "explosion" }
  // Pulsadores
  | { tipo: "pulso"; jugador: number }
  // El árbol
  | { tipo: "adornos"; cuantos: number }
  | { tipo: "caida" }
  // La Subasta
  | { tipo: "puja"; cantidad: number }
  | { tipo: "martillo" };

interface Nota {
  /** Frecuencia en hercios; con dos valores, se desliza de uno a otro. */
  hz: number | [number, number];
  /** Segundos desde el comienzo del sonido. */
  en?: number;
  dura: number;
  volumen: number;
  /** "ruido" es aire filtrado: los hercios dicen por dónde corta. */
  onda?: OscillatorType | "ruido";
}

const ATAQUE = 0.008;

/** Campana: la nota y un armónico agudo más corto. */
const campana = (hz: number, en: number, dura: number, volumen = 0.26): Nota[] => [
  { hz, en, dura, volumen },
  { hz: hz * 3, en, dura: dura * 0.35, volumen: volumen * 0.22 }
];

/** Cascabel: varios agudos que no casan entre sí y se apagan enseguida. */
const cascabel = (en: number, volumen = 0.05): Nota[] =>
  [3950, 5230, 6410, 7870].map((hz, i) => ({ hz, en, dura: 0.16 - i * 0.02, volumen: volumen * (1 - i * 0.15) }));

/** Campana grande, con los parciales de una de verdad. */
const campanada = (hz: number, en: number, volumen = 0.2): Nota[] =>
  (
    [
      [0.5, 2.4, 0.5],
      [1, 2, 1],
      [1.2, 1.4, 0.45],
      [2, 1.1, 0.5],
      [2.67, 0.7, 0.25]
    ] as const
  ).map(([parcial, dura, parte]) => ({ hz: hz * parcial, en, dura, volumen: volumen * parte }));

/** Lo que se añade a cada sonido con el decorado de Navidad. */
function notasDeNavidad(suceso: Suceso | Efecto): Nota[] {
  if (suceso.tipo === "empezar") return [0, 0.14, 0.28, 0.35, 0.42, 0.56].flatMap((en, i) => cascabel(en, i % 2 ? 0.035 : 0.055));
  if (suceso.tipo !== "completado") return [];
  const repique = suceso.pleno ? [392, 329.63, 440, 293.66, 392, 329.63] : [392, 329.63, 392];
  return [
    ...repique.flatMap((hz, i) => campanada(hz, ESPERA + 1.1 + i * 0.45, 0.16)),
    ...Array.from({ length: suceso.pleno ? 24 : 12 }, (_, i) => cascabel(ESPERA + i * 0.16, i % 2 ? 0.03 : 0.05)).flat()
  ];
}

const DO = 523.25;
const MI = 659.25;
const SOL = 783.99;
const DO_AGUDO = 1046.5;
const MI_AGUDO = 1318.5;
const SOL_AGUDO = 1568;

/** La melodía final espera a que acabe el sonido de la última letra. */
const ESPERA = 0.4;

/** Al acabar las doce campanadas, la melodía deja sonar la última. */
const TRAS_CAMPANADA = 1.3;

/** Escala de cinco notas: en cualquier orden suena bien. */
const ESCALA = [392, 440, DO, 587.33, MI, SOL, DO_AGUDO];

function notasDe(suceso: Suceso | Efecto): Nota[] {
  switch (suceso.tipo) {
    case "ficha":
      return [
        ...campana(ESCALA[suceso.indice % ESCALA.length]!, 0, 0.45, 0.2),
        { hz: [150, 70], dura: 0.12, volumen: 0.2 }
      ];
    case "ola":
      return [DO, MI, SOL, DO_AGUDO].flatMap((hz, i) => campana(hz, i * 0.07, 0.9, 0.13));
    case "mover":
      return [{ hz: MI, dura: 0.06, volumen: 0.1 }];
    case "entrar":
      return [{ hz: [330, 880], dura: 0.28, volumen: 0.14 }];
    case "cuartos":
      // Cuatro veces dos campanas, la segunda más grave
      return [0, 1, 2, 3].flatMap((i) => [...campanada(DO, i * 0.95, 0.12), ...campanada(392, i * 0.95 + 0.32, 0.12)]);
    case "campanada":
      return campanada(261.63, 0.25, 0.3);
    case "tictac": {
      const volumen = suceso.segundos <= 3 ? 0.3 : 0.16;
      return [{ hz: suceso.segundos % 2 ? 1250 : 1650, dura: 0.045, volumen, onda: "triangle" }];
    }
    case "pulso": {
      // Cada jugador tiene su nota
      const hz = ESCALA[suceso.jugador % ESCALA.length]! / 2;
      return [
        { hz, dura: 0.32, volumen: 0.4, onda: "triangle" },
        { hz: hz * 2, dura: 0.4, volumen: 0.2 },
        { hz: [180, 60], dura: 0.1, volumen: 0.3 }
      ];
    }
    case "casi":
      return [{ hz: [330, 247], dura: 0.14, volumen: 0.22, onda: "triangle" }];
    case "explosion":
      return [
        { hz: [2400, 90], dura: 1.5, volumen: 0.55, onda: "ruido" },
        { hz: [150, 32], dura: 1, volumen: 0.45 },
        { hz: [70, 40], en: 0.12, dura: 1.3, volumen: 0.2, onda: "triangle" }
      ];
    case "adornos":
      // Un cristal por adorno, a la vez que cae en el árbol
      return Array.from({ length: suceso.cuantos }, (_, i) =>
        campana([DO_AGUDO, MI_AGUDO, SOL_AGUDO][i % 3]!, 0.55 + i * 0.26, 0.5, 0.16)
      ).flat();
    case "caida":
      return [SOL_AGUDO, MI_AGUDO, DO_AGUDO].flatMap((hz, i) => campana(hz * 1.5, 0.75 + i * 0.12, 0.25, 0.1));
    case "puja": {
      // Cuanto más se puja, más aguda
      const hz = ESCALA[Math.max(0, Math.min(suceso.cantidad - 1, ESCALA.length - 1))]!;
      return [{ hz, dura: 0.09, volumen: 0.18, onda: "triangle" }, ...campana(hz, 0.06, 0.35, 0.14)];
    }
    case "martillo":
      // Dos golpes de mazo sobre madera
      return [0, 0.22].flatMap((en) => [
        { hz: [220, 90], en, dura: 0.12, volumen: 0.45, onda: "triangle" as const },
        { hz: 1800, en, dura: 0.05, volumen: 0.2, onda: "ruido" as const }
      ]);
    case "final":
      return notasDe({ tipo: "completado", pleno: suceso.pleno }).map((nota) => ({
        ...nota,
        en: (nota.en ?? 0) + TRAS_CAMPANADA
      }));
    case "empezar":
      return [...campana(392, 0, 0.25), ...campana(587.33, 0.14, 0.45)];
    case "acierto":
      return [...campana(MI, 0, 0.18), ...campana(987.77, 0.09, 0.5)];
    case "fallo":
      return [
        { hz: [208, 185], dura: 0.2, volumen: 0.34, onda: "triangle" },
        { hz: [165, 139], en: 0.16, dura: 0.4, volumen: 0.34, onda: "triangle" }
      ];
    case "pasar":
      return [{ hz: [480, 960], dura: 0.17, volumen: 0.2 }];
    case "tic":
      return suceso.segundos <= 3
        ? [{ hz: 1174.7, dura: 0.12, volumen: 0.3 }]
        : [{ hz: 783.99, dura: 0.07, volumen: 0.22 }];
    case "tiempo":
      // Parciales que no son múltiplos exactos: suena a metal
      return [
        { hz: 110, dura: 2.6, volumen: 0.34 },
        { hz: 164, dura: 2.1, volumen: 0.2 },
        { hz: 233, dura: 1.6, volumen: 0.14 },
        { hz: 391, dura: 0.9, volumen: 0.08 }
      ];
    case "completado": {
      const subida = [DO, MI, SOL].flatMap((hz, i) => campana(hz, ESPERA + i * 0.12, 0.3, 0.2));
      if (!suceso.pleno) return [...subida, ...campana(DO_AGUDO, ESPERA + 0.36, 0.9, 0.22)];
      return [
        ...subida,
        ...[DO_AGUDO, SOL, DO_AGUDO, MI_AGUDO].flatMap((hz, i) => campana(hz, ESPERA + 0.36 + i * 0.14, 0.3, 0.2)),
        ...[DO_AGUDO, MI_AGUDO, SOL_AGUDO].flatMap((hz) => campana(hz, ESPERA + 0.98, 1.6, 0.15))
      ];
    }
  }
}

interface Fuente {
  fuente: AudioScheduledSourceNode;
  frecuencia: AudioParam;
  sale: AudioNode;
}

function crearTono(contexto: BaseAudioContext, onda: OscillatorType): Fuente {
  const fuente = contexto.createOscillator();
  fuente.type = onda;
  return { fuente, frecuencia: fuente.frequency, sale: fuente };
}

function crearRuido(contexto: BaseAudioContext, dura: number): Fuente {
  const fuente = contexto.createBufferSource();
  fuente.buffer = contexto.createBuffer(1, Math.ceil(contexto.sampleRate * dura), contexto.sampleRate);
  const muestras = fuente.buffer.getChannelData(0);
  for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1;
  const filtro = contexto.createBiquadFilter();
  filtro.type = "lowpass";
  fuente.connect(filtro);
  return { fuente, frecuencia: filtro.frequency, sale: filtro };
}

/** Programa un sonido en el contexto y devuelve cuándo termina. */
export function tocar(contexto: BaseAudioContext, salida: AudioNode, suceso: Suceso | Efecto, decorado?: Decorado): number {
  let fin = contexto.currentTime;
  const notas = [...notasDe(suceso), ...(decorado === "navidad" ? notasDeNavidad(suceso) : [])];

  for (const { hz, en = 0, dura, volumen, onda = "sine" } of notas) {
    const inicio = contexto.currentTime + en;
    const [desde, hasta] = typeof hz === "number" ? [hz, hz] : hz;

    const { fuente, frecuencia, sale } = onda === "ruido" ? crearRuido(contexto, dura) : crearTono(contexto, onda);
    frecuencia.setValueAtTime(desde, inicio);
    if (hasta !== desde) frecuencia.exponentialRampToValueAtTime(hasta, inicio + dura);

    const nivel = contexto.createGain();
    nivel.gain.setValueAtTime(0, inicio);
    nivel.gain.linearRampToValueAtTime(volumen, inicio + ATAQUE);
    nivel.gain.exponentialRampToValueAtTime(0.0001, inicio + dura);

    sale.connect(nivel).connect(salida);
    fuente.start(inicio);
    fuente.stop(inicio + dura);
    fin = Math.max(fin, inicio + dura);
  }
  return fin;
}

export interface Sonidos {
  /**
   * Abre la salida de audio. Deja la página parada alrededor de un segundo:
   * conviene hacerlo cuando no se mueva nada, y no con el primer sonido.
   */
  preparar(): void;
  tocar(suceso: Suceso | Efecto): void;
  silenciar(silencio: boolean): void;
  /** Cada decorado puede añadir los suyos. */
  vestir(decorado: Decorado): void;
}

export function crearSonidos(): Sonidos {
  let contexto: AudioContext | undefined;
  let salida: GainNode | undefined;
  let callado = false;
  let puesto: Decorado = "plato";

  function abrir(): { contexto: AudioContext; salida: GainNode } {
    if (!contexto || !salida) {
      contexto = new AudioContext();
      salida = contexto.createGain();
      salida.connect(contexto.destination);
    }
    return { contexto, salida };
  }

  return {
    preparar() {
      if (!callado) abrir();
    },

    tocar(suceso) {
      if (callado) return;
      const { contexto, salida } = abrir();
      if (contexto.state === "suspended") void contexto.resume();
      tocar(contexto, salida, suceso, puesto);
    },

    vestir(decorado) {
      puesto = decorado;
    },

    silenciar(silencio) {
      callado = silencio;
      // Corta también lo que esté sonando
      if (contexto && salida) salida.gain.setTargetAtTime(silencio ? 0 : 1, contexto.currentTime, 0.01);
    }
  };
}
