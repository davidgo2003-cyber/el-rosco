/* Lo que enseña la Noche de concurso en la pantalla grande entre prueba y prueba. */
import type { Cara } from "../datos/grupo";
import { clasificacionNoche, esDoble, ganadoresNoche, type EstadoNoche, type JuegoNoche } from "../motor/noche";
import type { Decorado } from "./vista";

/** Al añadir un campo, hay que añadirlo también en electron/minijuegos.js. */
export interface VistaNoche {
  minijuego: "noche";
  decorado: Decorado;
  fase: "presentacion" | "recuento" | "fin";
  /** La prueba que toca (o la última jugada, en el recuento y al final), de 0 en adelante. */
  numero: number;
  pruebas: JuegoNoche[];
  doble: boolean;
  /** En el orden de la noche. */
  equipos: {
    nombre: string;
    cara: Cara;
    puntos: number;
    /** Puesto en la noche. */
    puesto: number;
    eliminado: boolean;
    /** Lo de la última prueba, solo en el recuento: su puesto y los puntos que ha ganado. */
    puestoPrueba: number | null;
    ganados: number | null;
  }[];
  eliminadoAhora: number | null;
  ganadores: number[];
}

export function crearVistaNoche(e: EstadoNoche, caras: readonly Cara[], decorado: Decorado): VistaNoche | null {
  if (e.fase === "configuracion" || e.fase === "prueba") return null;
  const tabla = clasificacionNoche(e);
  const ultima = e.resultados.at(-1);
  const enRecuento = e.fase === "recuento" && ultima !== undefined;
  const numero = e.fase === "presentacion" ? e.actual : Math.max(0, e.resultados.length - 1);
  return {
    minijuego: "noche",
    decorado,
    fase: e.fase,
    numero,
    pruebas: [...e.pruebas],
    doble: esDoble(e, numero),
    equipos: e.equipos.map((nombre, i) => ({
      nombre,
      cara: caras[i]!,
      puntos: e.puntos[i]!,
      puesto: tabla.find((t) => t.equipo === i)!.puesto,
      eliminado: e.eliminados.includes(i),
      puestoPrueba: enRecuento ? ultima.puestos[i]! : null,
      ganados: enRecuento ? ultima.ganados[i]! : null
    })),
    eliminadoAhora: e.fase === "recuento" ? e.eliminadoAhora : null,
    ganadores: ganadoresNoche(e)
  };
}
