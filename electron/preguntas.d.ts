import type { LecturaColeccion } from "../src/compartido/puente";
import type { Coleccion } from "../src/datos/coleccion";
import type { Pregunta } from "../src/datos/pregunta";

export function copiarPreguntas(lista: unknown): Pregunta[] | null;
export function limpiarColeccion(dato: unknown): Coleccion | null;
export function leerJson(ruta: string): Promise<unknown>;
export function crearAlmacen(ruta: string): {
  leer(): Promise<LecturaColeccion>;
  guardar(dato: unknown): Promise<boolean>;
};
