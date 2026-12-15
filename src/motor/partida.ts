/* Reglas de la partida. Lógica pura: sin DOM, sin Electron y sin leer el reloj. */
import type {
  Accion,
  CasillaRosco,
  Configuracion,
  EstadoPartida,
  MotivoFin,
  TipoJugada
} from "./tipos";

export const CONFIGURACION_INICIAL: Readonly<Configuracion> = {
  duracionMs: 150_000,
  pasarDetieneTiempo: false
};

export function estadoInicial(): EstadoPartida {
  return {
    fase: "configuracion",
    configuracion: CONFIGURACION_INICIAL,
    rosco: [],
    actual: null,
    restanteMs: CONFIGURACION_INICIAL.duracionMs,
    marcaMs: null,
    historial: [],
    motivoPausa: null,
    motivoFin: null
  };
}

/**
 * Aplica una acción y devuelve el estado nuevo.
 * Si la acción no es válida en la fase actual, devuelve el mismo estado.
 */
export function reducir(anterior: EstadoPartida, accion: Accion, ahoraMs: number): EstadoPartida {
  // Primero se descuenta el tiempo: una jugada que llega tarde ya no cuenta
  const estado = descontarTiempo(anterior, ahoraMs);

  switch (accion.tipo) {
    case "configurar":
      return configurar(estado, accion.letras, accion.configuracion);

    case "empezar":
      return estado.fase === "listo" ? correr(estado, ahoraMs) : estado;

    case "acierto":
    case "fallo":
    case "pasar":
      return jugar(estado, accion.tipo);

    case "deshacer":
      return deshacer(estado);

    case "pausar":
      return estado.fase === "jugando"
        ? { ...estado, fase: "pausa", marcaMs: null, motivoPausa: "manual" }
        : estado;

    case "reanudar":
      return estado.fase === "pausa" ? correr(estado, ahoraMs) : estado;

    case "tick":
      return estado;

    case "volver":
      return estado.fase === "configuracion" ? estado : estadoInicial();
  }
}

function descontarTiempo(estado: EstadoPartida, ahoraMs: number): EstadoPartida {
  if (estado.fase !== "jugando" || estado.marcaMs === null) return estado;

  const pasado = ahoraMs - estado.marcaMs;
  if (pasado <= 0) return estado;

  const restanteMs = Math.max(0, estado.restanteMs - pasado);
  if (restanteMs === 0) return terminar({ ...estado, restanteMs }, "tiempo");
  return { ...estado, restanteMs, marcaMs: ahoraMs };
}

function configurar(
  estado: EstadoPartida,
  letras: readonly CasillaRosco["letra"][],
  cambios: Partial<Configuracion> = {}
): EstadoPartida {
  if (estado.fase === "jugando" || estado.fase === "pausa") return estado;

  const configuracion = { ...CONFIGURACION_INICIAL, ...cambios };
  if (letras.length === 0) throw new RangeError("El rosco necesita al menos una letra");
  if (!Number.isFinite(configuracion.duracionMs) || configuracion.duracionMs <= 0) {
    throw new RangeError("La duración tiene que ser mayor que cero");
  }

  return {
    ...estadoInicial(),
    fase: "listo",
    configuracion,
    rosco: letras.map((letra) => ({ letra, estado: "pendiente" })),
    actual: 0,
    restanteMs: configuracion.duracionMs
  };
}

function correr(estado: EstadoPartida, ahoraMs: number): EstadoPartida {
  return { ...estado, fase: "jugando", marcaMs: ahoraMs, motivoPausa: null };
}

function terminar(estado: EstadoPartida, motivoFin: MotivoFin): EstadoPartida {
  return { ...estado, fase: "fin", actual: null, marcaMs: null, motivoPausa: null, motivoFin };
}

function jugar(estado: EstadoPartida, tipo: TipoJugada): EstadoPartida {
  const indice = estado.actual;
  if (estado.fase !== "jugando" || indice === null) return estado;

  const rosco =
    tipo === "pasar"
      ? estado.rosco
      : estado.rosco.map((casilla, i) => (i === indice ? { ...casilla, estado: tipo } : casilla));

  const siguiente: EstadoPartida = {
    ...estado,
    rosco,
    actual: siguientePendiente(rosco, indice),
    historial: [...estado.historial, { tipo, indice, restanteMs: estado.restanteMs }]
  };

  if (siguiente.actual === null) return terminar(siguiente, "completado");
  if (tipo === "pasar" && estado.configuracion.pasarDetieneTiempo) {
    return { ...siguiente, fase: "pausa", marcaMs: null, motivoPausa: "pasar" };
  }
  return siguiente;
}

/** Recupera la letra y el turno de la última jugada, pero no el tiempo gastado. */
function deshacer(estado: EstadoPartida): EstadoPartida {
  const ultima = estado.historial.at(-1);
  const rectificable =
    estado.fase === "jugando" ||
    estado.fase === "pausa" ||
    (estado.fase === "fin" && estado.motivoFin === "completado");
  if (!ultima || !rectificable) return estado;

  const recuperado: EstadoPartida = {
    ...estado,
    rosco: estado.rosco.map((casilla, i) =>
      i === ultima.indice ? { ...casilla, estado: "pendiente" } : casilla
    ),
    actual: ultima.indice,
    historial: estado.historial.slice(0, -1)
  };

  // Desde el final, la partida vuelve en pausa para que nadie pierda tiempo
  return estado.fase === "fin"
    ? { ...recuperado, fase: "pausa", motivoPausa: "deshacer", motivoFin: null }
    : recuperado;
}

/** Busca la siguiente letra pendiente dando la vuelta; la de partida es la última opción. */
function siguientePendiente(rosco: readonly CasillaRosco[], desde: number): number | null {
  for (let paso = 1; paso <= rosco.length; paso++) {
    const indice = (desde + paso) % rosco.length;
    if (rosco[indice]?.estado === "pendiente") return indice;
  }
  return null;
}

/** Segundos que se enseñan en el marcador: el 0 solo aparece cuando se acaba el tiempo. */
export function segundosRestantes(estado: EstadoPartida): number {
  return Math.ceil(estado.restanteMs / 1000);
}

export function contarLetras(rosco: readonly CasillaRosco[]) {
  const total = { pendiente: 0, acierto: 0, fallo: 0 };
  for (const casilla of rosco) total[casilla.estado]++;
  return total;
}
