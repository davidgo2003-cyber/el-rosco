/** Temporada de Navidad, del 1 de diciembre al 6 de enero: el año en que empieza, o null fuera de ella. */
export function temporadaDe(fecha: Date): number | null {
  const mes = fecha.getMonth();
  if (mes === 11) return fecha.getFullYear();
  return mes === 0 && fecha.getDate() <= 6 ? fecha.getFullYear() - 1 : null;
}
