/* Sonidos propios creados con Web Audio: no hay archivos ni licencias. */
import type { Suceso } from "../compartido/sucesos";

interface Nota {
  /** Frecuencia en hercios; con dos valores, se desliza de uno a otro. */
  hz: number | [number, number];
  /** Segundos desde el comienzo del sonido. */
  en?: number;
  dura: number;
  volumen: number;
  onda?: OscillatorType;
}

const ATAQUE = 0.008;

/** Campana: la nota y un armónico agudo más corto. */
const campana = (hz: number, en: number, dura: number, volumen = 0.26): Nota[] => [
  { hz, en, dura, volumen },
  { hz: hz * 3, en, dura: dura * 0.35, volumen: volumen * 0.22 }
];

const DO = 523.25;
const MI = 659.25;
const SOL = 783.99;
const DO_AGUDO = 1046.5;
const MI_AGUDO = 1318.5;
const SOL_AGUDO = 1568;

/** La melodía final espera a que acabe el sonido de la última letra. */
const ESPERA = 0.4;

function notasDe(suceso: Suceso): Nota[] {
  switch (suceso.tipo) {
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

/** Programa un sonido en el contexto y devuelve cuándo termina. */
export function tocar(contexto: BaseAudioContext, salida: AudioNode, suceso: Suceso): number {
  let fin = contexto.currentTime;

  for (const { hz, en = 0, dura, volumen, onda = "sine" } of notasDe(suceso)) {
    const inicio = contexto.currentTime + en;
    const [desde, hasta] = typeof hz === "number" ? [hz, hz] : hz;

    const oscilador = contexto.createOscillator();
    oscilador.type = onda;
    oscilador.frequency.setValueAtTime(desde, inicio);
    if (hasta !== desde) oscilador.frequency.exponentialRampToValueAtTime(hasta, inicio + dura);

    const nivel = contexto.createGain();
    nivel.gain.setValueAtTime(0, inicio);
    nivel.gain.linearRampToValueAtTime(volumen, inicio + ATAQUE);
    nivel.gain.exponentialRampToValueAtTime(0.0001, inicio + dura);

    oscilador.connect(nivel).connect(salida);
    oscilador.start(inicio);
    oscilador.stop(inicio + dura);
    fin = Math.max(fin, inicio + dura);
  }
  return fin;
}

export interface Sonidos {
  tocar(suceso: Suceso): void;
  silenciar(silencio: boolean): void;
}

export function crearSonidos(): Sonidos {
  let contexto: AudioContext | undefined;
  let salida: GainNode | undefined;
  let callado = false;

  return {
    tocar(suceso) {
      if (callado) return;
      // Se crea con el primer sonido: antes el navegador no deja sonar nada
      if (!contexto || !salida) {
        contexto = new AudioContext();
        salida = contexto.createGain();
        salida.connect(contexto.destination);
      }
      if (contexto.state === "suspended") void contexto.resume();
      tocar(contexto, salida, suceso);
    },

    silenciar(silencio) {
      callado = silencio;
      // Corta también lo que esté sonando
      if (contexto && salida) salida.gain.setTargetAtTime(silencio ? 0 : 1, contexto.currentTime, 0.01);
    }
  };
}
