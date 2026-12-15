export const movimientoReducido = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Ángulo equivalente a `hasta` al que se llega desde `desde` por el camino más corto, en grados. */
export function caminoCorto(desde: number, hasta: number): number {
  const resto = (((hasta - desde) % 360) + 360) % 360;
  return desde + (resto > 180 ? resto - 360 : resto);
}
