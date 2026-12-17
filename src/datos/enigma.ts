/* Enigma: convierte una respuesta del banco en un mensaje cifrado. Funciones puras, sin la interfaz. */
import type { Nivel } from "./banco";

/** El abecedario español, con la Ñ. */
export const ABECEDARIO = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";

export type TipoEnigma = "reves" | "numeros" | "desordenada" | "cesar" | "simbolos";

export const TIPOS_POR_NIVEL: Record<Nivel, readonly TipoEnigma[]> = {
  facil: ["reves", "numeros", "desordenada"],
  mezclado: ["reves", "numeros", "desordenada", "cesar", "simbolos"],
  dificil: ["desordenada", "cesar", "simbolos"]
};

/** Símbolos para el cifrado por dibujos. */
const SIMBOLOS = [..."★●▲■◆♣♠♥☀☂☾✿✚⬟⬢◐✦☘♪⚑✂☎⌛✈♞☁❄"];

export interface Enigma {
  tipo: TipoEnigma;
  /** La respuesta como se enseña al resolverlo: en mayúsculas, sin tildes. */
  solucion: string;
  /** Cada palabra, como una lista de piezas: letras, números o símbolos. */
  cifrado: string[][];
  /** La regla del cifrado, para que se pueda descifrar. */
  clave: string;
  /** En el de símbolos, los que ya se saben. */
  leyenda: { simbolo: string; letra: string }[] | null;
}

/** En mayúsculas, sin tildes ni signos; la Ñ se queda. null si tiene algo que no sea letras. */
export function limpiar(texto: string): string | null {
  const sinTildes = texto
    .toUpperCase()
    .replace(/Ñ/g, "\u0000")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\u0000/g, "Ñ")
    .trim()
    .replace(/\s+/g, " ");
  return /^[A-ZÑ]+( [A-ZÑ]+)*$/.test(sinTildes) ? sinTildes : null;
}

/** Cabe en la pantalla y da juego: de 4 a 14 letras, en una o dos palabras. */
export function sirveParaEnigma(respuesta: string): boolean {
  const limpia = limpiar(respuesta);
  if (!limpia) return false;
  const letras = limpia.replace(/ /g, "").length;
  return letras >= 4 && letras <= 14 && limpia.split(" ").length <= 2;
}

function barajar<T>(lista: readonly T[], azar: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j]!, copia[i]!];
  }
  return copia;
}

const desplazar = (letra: string, n: number) => ABECEDARIO[(ABECEDARIO.indexOf(letra) + n) % ABECEDARIO.length]!;

/** Cifra una respuesta. Lanza un error si no sirve (ver sirveParaEnigma). */
export function cifrar(respuesta: string, tipo: TipoEnigma, azar: () => number = Math.random): Enigma {
  const solucion = limpiar(respuesta);
  if (!solucion) throw new Error(`«${respuesta}» no se puede cifrar`);
  const palabras = solucion.split(" ").map((p) => [...p]);
  const base = { tipo, solucion, leyenda: null };
  switch (tipo) {
    case "reves":
      return { ...base, cifrado: palabras.reverse().map((p) => p.reverse()), clave: "Se lee al revés." };
    case "numeros":
      return {
        ...base,
        cifrado: palabras.map((p) => p.map((l) => String(ABECEDARIO.indexOf(l) + 1))),
        clave: "Cada número es una letra: A = 1, B = 2, C = 3… (la Ñ es el 15)."
      };
    case "desordenada":
      return {
        ...base,
        cifrado: palabras.map((p) => {
          // Si sale igual, se vuelve a barajar (con letras repetidas puede no haber otra forma)
          for (let intento = 0; intento < 10; intento++) {
            const mezcla = barajar(p, azar);
            if (mezcla.join("") !== p.join("")) return mezcla;
          }
          return [...p].reverse();
        }),
        clave: "Las letras de cada palabra están desordenadas."
      };
    case "cesar": {
      const salto = 1 + Math.floor(azar() * 4);
      return {
        ...base,
        cifrado: palabras.map((p) => p.map((l) => desplazar(l, salto))),
        clave: `Cada letra está ${salto} ${salto === 1 ? "puesto" : "puestos"} más adelante en el abecedario (con la Ñ): ${salto === 1 ? "la B es la A" : `la ${desplazar("A", salto)} es la A`}.`
      };
    }
    case "simbolos": {
      const letras = [...new Set(palabras.flat())];
      const dibujos = barajar(SIMBOLOS, azar);
      const simboloDe = new Map(letras.map((l, i) => [l, dibujos[i]!]));
      // Se sabe la mitad de las letras, redondeando hacia arriba; las demás hay que deducirlas
      const sabidas = barajar(letras, azar).slice(0, Math.ceil(letras.length / 2));
      return {
        ...base,
        cifrado: palabras.map((p) => p.map((l) => simboloDe.get(l)!)),
        clave: "Cada dibujo es una letra. Algunas ya las sabéis.",
        leyenda: sabidas.sort().map((letra) => ({ simbolo: simboloDe.get(letra)!, letra }))
      };
    }
  }
}

/** La solución con solo la primera y la última letra de cada palabra a la vista. */
export const patronDe = (solucion: string): string[][] =>
  solucion.split(" ").map((p) => [...p].map((l, i, todas) => (i === 0 || i === todas.length - 1 ? l : "")));

/** Un tipo de cifrado al azar para el nivel. */
export const tipoAlAzar = (nivel: Nivel, azar: () => number = Math.random): TipoEnigma => {
  const tipos = TIPOS_POR_NIVEL[nivel];
  return tipos[Math.floor(azar() * tipos.length)]!;
};
