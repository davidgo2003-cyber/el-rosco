/*
 * Reglas de la Noche de concurso: varias pruebas seguidas con los mismos equipos y un marcador de la noche.
 * Cada prueba es uno de los juegos, que se juega con sus propias reglas; aquí solo se apunta su resultado.
 * Función pura, como el resto de motores: sin DOM ni tiempo.
 */

import type { EstadoAlturas } from "./alturas";
import type { EstadoArbol } from "./arbol";
import type { EstadoDesactiva } from "./desactiva";
import type { EstadoEnigma } from "./enigma";
import type { EstadoMimica } from "./mimica";
import type { EstadoPrecio } from "./precio";
import type { EstadoPulsadores } from "./pulsadores";
import type { EstadoSubasta } from "./subasta";

/** Juegos que se pueden jugar por equipos dentro de la noche. */
export const JUEGOS_NOCHE = ["pulsadores", "subasta", "mimica", "desactiva", "enigma", "alturas", "arbol", "vetadas", "precio"] as const;
export type JuegoNoche = (typeof JUEGOS_NOCHE)[number];

export const MIN_EQUIPOS = 2;
export const MAX_EQUIPOS = 4;
export const MIN_PRUEBAS = 2;
export const MAX_PRUEBAS = 9;
/** Puntos de la noche por puesto en cada prueba: 1.º, 2.º, 3.º y 4.º. */
export const PUNTOS_PUESTO = [5, 3, 2, 1] as const;

export type FaseNoche = "configuracion" | "presentacion" | "prueba" | "recuento" | "fin";

export interface ResultadoPrueba {
  juego: JuegoNoche;
  /** Puesto de cada equipo de la noche en esta prueba (1 es el primero), o null si no la jugó. */
  puestos: readonly (number | null)[];
  /** Puntos de la noche que ganó cada equipo en esta prueba. */
  ganados: readonly number[];
  /** Si valía doble. */
  doble: boolean;
}

export interface EstadoNoche {
  fase: FaseNoche;
  equipos: readonly string[];
  pruebas: readonly JuegoNoche[];
  /** Prueba en juego, o la siguiente si se está entre pruebas. */
  actual: number;
  /** Puntos de la noche de cada equipo. */
  puntos: readonly number[];
  resultados: readonly ResultadoPrueba[];
  /** Equipos fuera de la noche, en el orden en que salieron. */
  eliminados: readonly number[];
  /** El último equipo se va antes de la última prueba (con 3 o más). */
  eliminacion: boolean;
  /** La última prueba vale el doble. */
  finalDoble: boolean;
  /** Quién salió al acabar la última prueba apuntada (para el recuento). */
  eliminadoAhora: number | null;
  /** Para deshacer el último resultado. */
  antes: EstadoNoche | null;
}

export type AccionNoche =
  | { tipo: "configurar"; equipos: readonly string[]; pruebas: readonly JuegoNoche[]; eliminacion: boolean; finalDoble: boolean }
  | { tipo: "empezar" }
  | { tipo: "jugar" }
  /** Lo que ha dado la prueba, en el orden de los equipos que la han jugado (los que siguen en la noche). */
  | { tipo: "terminar"; marcas: readonly number[]; ganadores: readonly number[] }
  | { tipo: "siguiente" }
  | { tipo: "corregir" }
  | { tipo: "volver" };

export function nocheInicial(): EstadoNoche {
  return {
    fase: "configuracion",
    equipos: [],
    pruebas: [],
    actual: 0,
    puntos: [],
    resultados: [],
    eliminados: [],
    eliminacion: false,
    finalDoble: true,
    eliminadoAhora: null,
    antes: null
  };
}

/** Los equipos que siguen en la noche, por su número. */
export const enJuego = (e: Pick<EstadoNoche, "equipos" | "eliminados">) =>
  e.equipos.map((_, i) => i).filter((i) => !e.eliminados.includes(i));

export const esDoble = (e: Pick<EstadoNoche, "pruebas" | "finalDoble">, prueba: number) =>
  e.finalDoble && prueba === e.pruebas.length - 1;

/**
 * Puesto de cada uno según sus marcas (más es mejor). Los ganadores que da el juego van siempre delante,
 * porque algunos juegos desempatan con una ronda extra. Empatados comparten puesto y el siguiente se salta.
 */
export function puestosDe(marcas: readonly number[], ganadores: readonly number[] = []): number[] {
  const clave = (i: number) => [ganadores.includes(i) ? 1 : 0, marcas[i]!] as const;
  const mejor = (a: number, b: number) => {
    const [ga, ma] = clave(a);
    const [gb, mb] = clave(b);
    return ga !== gb ? ga > gb : ma > mb;
  };
  const igual = (a: number, b: number) => clave(a)[0] === clave(b)[0] && clave(a)[1] === clave(b)[1];
  return marcas.map((_, i) => 1 + marcas.filter((__, j) => j !== i && mejor(j, i) && !igual(j, i)).length);
}

export const puntosDelPuesto = (puesto: number, doble: boolean) => (PUNTOS_PUESTO[puesto - 1] ?? 0) * (doble ? 2 : 1);

/**
 * Clasificación de la noche: más puntos; si empatan, más primeros puestos; después, quien quedó mejor
 * en la última prueba que jugaron los dos. Si aún empatan, comparten puesto. Los eliminados, detrás.
 */
export function clasificacionNoche(e: EstadoNoche): { equipo: number; puntos: number; puesto: number }[] {
  const primeros = (i: number) => e.resultados.filter((r) => r.puestos[i] === 1).length;
  const ultimo = (i: number, j: number) => {
    for (const r of [...e.resultados].reverse()) {
      const [a, b] = [r.puestos[i], r.puestos[j]];
      if (a != null && b != null && a !== b) return b - a;
    }
    return 0;
  };
  const fuera = (i: number) => {
    const k = e.eliminados.indexOf(i);
    return k < 0 ? Infinity : k;
  };
  const comparar = (i: number, j: number) =>
    fuera(j) - fuera(i) || e.puntos[j]! - e.puntos[i]! || primeros(j) - primeros(i) || -ultimo(i, j);
  const orden = e.equipos.map((_, i) => i).sort((a, b) => (comparar(a, b) > 0 ? 1 : comparar(a, b) < 0 ? -1 : a - b));
  return orden.map((equipo) => ({
    equipo,
    puntos: e.puntos[equipo]!,
    puesto: 1 + orden.filter((otro) => comparar(otro, equipo) < 0).length
  }));
}

/** Los ganadores de la noche (más de uno si empatan en todo). */
export const ganadoresNoche = (e: EstadoNoche) =>
  e.fase === "fin" ? clasificacionNoche(e).filter((c) => c.puesto === 1).map((c) => c.equipo) : [];

function configurar(e: EstadoNoche, a: Extract<AccionNoche, { tipo: "configurar" }>): EstadoNoche {
  const equipos = a.equipos.map((n) => n.trim()).filter((n) => n !== "");
  const pruebas = a.pruebas.filter((p) => JUEGOS_NOCHE.includes(p));
  if (equipos.length < MIN_EQUIPOS || equipos.length > MAX_EQUIPOS || new Set(equipos).size !== equipos.length) return e;
  if (pruebas.length < MIN_PRUEBAS || pruebas.length > MAX_PRUEBAS) return e;
  return {
    ...nocheInicial(),
    equipos,
    pruebas,
    puntos: equipos.map(() => 0),
    eliminacion: a.eliminacion,
    finalDoble: a.finalDoble
  };
}

function terminar(e: EstadoNoche, a: Extract<AccionNoche, { tipo: "terminar" }>): EstadoNoche {
  const activos = enJuego(e);
  if (a.marcas.length !== activos.length || !a.marcas.every(Number.isFinite)) return e;
  const doble = esDoble(e, e.actual);
  const propios = puestosDe(a.marcas, a.ganadores);
  const puestos = e.equipos.map((_, i) => (activos.includes(i) ? propios[activos.indexOf(i)]! : null));
  const ganados = puestos.map((p) => (p === null ? 0 : puntosDelPuesto(p, doble)));
  const puntos = e.puntos.map((p, i) => p + ganados[i]!);
  const resultados = [...e.resultados, { juego: e.pruebas[e.actual]!, puestos, ganados, doble }];

  // Eliminación: tras la penúltima prueba se va el último, si quedan 3 o más y no hay empate en el último puesto
  let eliminadoAhora: number | null = null;
  if (e.eliminacion && e.actual === e.pruebas.length - 2 && activos.length >= 3) {
    const provisional: EstadoNoche = { ...e, puntos, resultados };
    const tabla = clasificacionNoche(provisional).filter((c) => activos.includes(c.equipo));
    const peor = tabla.at(-1)!;
    if (tabla.filter((c) => c.puesto === peor.puesto).length === 1) eliminadoAhora = peor.equipo;
  }
  return {
    ...e,
    fase: "recuento",
    puntos,
    resultados,
    eliminados: eliminadoAhora === null ? e.eliminados : [...e.eliminados, eliminadoAhora],
    eliminadoAhora,
    antes: e
  };
}

export function reducirNoche(e: EstadoNoche, a: AccionNoche): EstadoNoche {
  switch (a.tipo) {
    case "configurar":
      return e.fase === "configuracion" ? configurar(e, a) : e;
    case "empezar":
      return e.fase === "configuracion" && e.equipos.length >= MIN_EQUIPOS && e.pruebas.length >= MIN_PRUEBAS
        ? { ...e, fase: "presentacion" }
        : e;
    case "jugar":
      return e.fase === "presentacion" ? { ...e, fase: "prueba" } : e;
    case "terminar":
      return e.fase === "prueba" ? terminar(e, a) : e;
    case "siguiente":
      if (e.fase !== "recuento") return e;
      return e.actual + 1 >= e.pruebas.length
        ? { ...e, fase: "fin", antes: e }
        : { ...e, fase: "presentacion", actual: e.actual + 1, eliminadoAhora: null, antes: null };
    case "corregir":
      // Vuelve a la prueba recién apuntada (o al recuento desde el final), para repetir lo que falló
      if (e.fase === "fin" && e.antes) return e.antes;
      return e.fase === "recuento" && e.antes ? e.antes : e;
    case "volver":
      return { ...nocheInicial(), equipos: e.equipos, eliminacion: e.eliminacion, finalDoble: e.finalDoble };
  }
}

/* ---- Lo que da cada juego al acabar ---- */
export type EstadoDeJuego = EstadoPrecio | EstadoAlturas | EstadoArbol | EstadoDesactiva | EstadoEnigma | EstadoMimica | EstadoPulsadores | EstadoSubasta;

/**
 * Marcas y ganadores de un juego terminado, en el orden de los equipos de la noche.
 * @param ids el id que tiene en el juego cada equipo de la noche, en orden (en el árbol, su número de turno)
 */
export function resultadoDeJuego(estado: EstadoDeJuego, ids: readonly string[] = []): { marcas: number[]; ganadores: number[] } | null {
  if (estado.fase !== "fin") return null;
  if ("adornos" in estado) {
    // El árbol numera a los equipos en su orden de turnos: los ids son esos números
    const orden = ids.length > 0 ? ids.map(Number) : estado.adornos.map((_, i) => i);
    if (!orden.every((i) => i >= 0 && i < estado.adornos.length)) return null;
    return {
      marcas: orden.map((i) => estado.adornos[i]!),
      ganadores: (estado.ganadores ?? []).map((g) => orden.indexOf(g)).filter((i) => i >= 0)
    };
  }
  const lista = "equipos" in estado ? estado.equipos : estado.jugadores;
  if (!ids.every((id) => lista.some((x) => x.id === id))) return null;
  return {
    marcas: ids.map((id) => lista.find((x) => x.id === id)!.puntos),
    ganadores: (estado.ganadores ?? []).map((id) => ids.indexOf(id)).filter((i) => i >= 0)
  };
}
