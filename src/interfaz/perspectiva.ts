/* Pasa un punto del campo a su sitio en el dibujo, visto desde detrás de la portería propia. */

export const ANCHO = 200;
export const ALTO = 150;

const FONDO = 0.8;
const BANDA = 92;
const CERCA = 141;
const LEJOS = 20;

/** 1 en la línea de la portería propia y menos cuanto más lejos. */
const profundidad = (y: number) => 1 / (1 + FONDO * y);

export interface Punto {
  x: number;
  y: number;
  /** Tamaño de una camiseta en ese sitio. */
  escala: number;
}

/** @param x de -1 a 1 entre las bandas @param y de 0 a 1 entre las porterías */
export function proyectar(x: number, y: number): Punto {
  const p = profundidad(y);
  const lejos = profundidad(1);
  return {
    x: ANCHO / 2 + x * BANDA * p,
    y: LEJOS + ((CERCA - LEJOS) * (p - lejos)) / (1 - lejos),
    // Las del fondo no encogen tanto como deberían: los números se tienen que leer
    escala: 0.6 + 0.55 * p
  };
}

/** Línea del dibujo que une varios puntos del campo. */
export const trazar = (puntos: readonly (readonly [number, number])[], cerrada = false) =>
  puntos
    .map(([x, y], i) => {
      const p = proyectar(x, y);
      return `${i === 0 ? "M" : "L"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    })
    .join("") + (cerrada ? "Z" : "");

/** Puntos de un arco, con los ángulos en grados. */
export const arco = (cx: number, cy: number, rx: number, ry: number, desde = 0, hasta = 360) =>
  Array.from({ length: 41 }, (_, i) => {
    const a = ((desde + ((hasta - desde) * i) / 40) * Math.PI) / 180;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as const;
  });

export const FRANJAS = [0, 2, 4, 6, 8].map((n) =>
  trazar([[-1, n / 10], [1, n / 10], [1, (n + 1) / 10], [-1, (n + 1) / 10]], true)
);
/** La primera es el contorno del campo. */
export const LINEAS = [
  trazar([[-1, 0], [1, 0], [1, 1], [-1, 1]], true),
  trazar([[-1, 0.5], [1, 0.5]]),
  trazar(arco(0, 0.5, 0.27, 0.09), true),
  ...[0, 1].flatMap((fondo) => {
    const y = (d: number) => Math.abs(fondo - d);
    return [
      trazar([[-0.59, y(0)], [-0.59, y(0.157)], [0.59, y(0.157)], [0.59, y(0)]]),
      trazar([[-0.27, y(0)], [-0.27, y(0.052)], [0.27, y(0.052)], [0.27, y(0)]]),
      trazar(arco(0, 0.157, 0.21, 0.045, 0, 180).map(([x, d]) => [x, y(d)] as const))
    ];
  })
];
