import type { Lectura } from "../src/compartido/puente";

export function leerJson(ruta: string): Promise<unknown>;
export function crearAlmacen<T>(
  ruta: string,
  limpiar: (dato: unknown) => T | null
): {
  leer(): Promise<Lectura<T>>;
  guardar(dato: unknown): Promise<boolean>;
};
