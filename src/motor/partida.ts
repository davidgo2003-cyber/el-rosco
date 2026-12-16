/* Reglas de la partida. Lógica pura: sin DOM, sin Electron y sin leer el reloj. */
import type {
  Accion,
  CasillaRosco,
  Configuracion,
  EstadoPartida,
  Ganador,
  Lado,
  MotivoFin,
  TipoJugada,
  Turno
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
    duelo: null,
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
      return configurar(estado, accion.letras, accion.configuracion, accion.duelo);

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
  if (restanteMs === 0) {
    const agotado = { ...estado, restanteMs, actual: null };
    return rivalPuedeJugar(estado) ? cederTurno(agotado) : terminar(agotado, "tiempo");
  }
  return { ...estado, restanteMs, marcaMs: ahoraMs };
}

function configurar(
  estado: EstadoPartida,
  letras: readonly CasillaRosco["letra"][],
  cambios: Partial<Configuracion> = {},
  duelo?: { empieza: Turno }
): EstadoPartida {
  if (estado.fase === "jugando" || estado.fase === "pausa") return estado;

  const configuracion = { ...CONFIGURACION_INICIAL, ...cambios };
  if (letras.length === 0) throw new RangeError("El rosco necesita al menos una letra");
  if (!Number.isFinite(configuracion.duracionMs) || configuracion.duracionMs <= 0) {
    throw new RangeError("La duración tiene que ser mayor que cero");
  }

  const lado: Lado = {
    rosco: letras.map((letra) => ({ letra, estado: "pendiente" })),
    actual: 0,
    restanteMs: configuracion.duracionMs
  };
  return {
    ...estadoInicial(),
    ...lado,
    fase: "listo",
    configuracion,
    duelo: duelo ? { turno: duelo.empieza, rival: lado } : null
  };
}

function correr(estado: EstadoPartida, ahoraMs: number): EstadoPartida {
  return { ...estado, fase: "jugando", marcaMs: ahoraMs, motivoPausa: null };
}

function terminar(estado: EstadoPartida, motivoFin: MotivoFin): EstadoPartida {
  return { ...estado, fase: "fin", actual: null, marcaMs: null, motivoPausa: null, motivoFin };
}

const rivalPuedeJugar = ({ duelo }: EstadoPartida) => duelo !== null && duelo.rival.actual !== null;

/** Pone al rival en juego y guarda lo de quien tenía el turno. No cambia la fase. */
function cambiarLado(estado: EstadoPartida): EstadoPartida {
  if (!estado.duelo) return estado;
  const { rosco, actual, restanteMs, duelo } = estado;
  return {
    ...estado,
    ...duelo.rival,
    duelo: { turno: duelo.turno === 0 ? 1 : 0, rival: { rosco, actual, restanteMs } }
  };
}

/** El reloj del otro no arranca hasta que se continúe, para que le dé tiempo a prepararse. */
function cederTurno(estado: EstadoPartida): EstadoPartida {
  return { ...cambiarLado(estado), fase: "pausa", marcaMs: null, motivoPausa: "turno" };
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
    historial: [...estado.historial, { tipo, indice, restanteMs: estado.restanteMs, turno: turnoDe(estado) }]
  };

  // En un duelo solo se sigue con un acierto, salvo que el rival ya haya acabado
  if ((tipo !== "acierto" || siguiente.actual === null) && rivalPuedeJugar(estado)) return cederTurno(siguiente);
  if (siguiente.actual === null) return terminar(siguiente, "completado");
  if (tipo === "pasar" && estado.configuracion.pasarDetieneTiempo) {
    return { ...siguiente, fase: "pausa", marcaMs: null, motivoPausa: "pasar" };
  }
  return siguiente;
}

/** A quien se le ha agotado el tiempo ya no se le puede devolver el turno. */
export function sePuedeDeshacer(estado: EstadoPartida): boolean {
  const ultima = estado.historial.at(-1);
  if (!ultima) return false;
  if (estado.fase === "fin") return estado.motivoFin === "completado";
  const suyo = estado.duelo && ultima.turno !== estado.duelo.turno ? estado.duelo.rival : estado;
  return suyo.restanteMs > 0;
}

/** Recupera la letra y el turno de la última jugada, pero no el tiempo gastado. */
function deshacer(estado: EstadoPartida): EstadoPartida {
  const ultima = estado.historial.at(-1);
  if (!ultima || !sePuedeDeshacer(estado)) return estado;

  const cambiaTurno = ultima.turno !== turnoDe(estado);
  const suyo = cambiaTurno ? cambiarLado(estado) : estado;
  const recuperado: EstadoPartida = {
    ...suyo,
    rosco: suyo.rosco.map((casilla, i) =>
      i === ultima.indice ? { ...casilla, estado: "pendiente" } : casilla
    ),
    actual: ultima.indice,
    historial: estado.historial.slice(0, -1)
  };

  // Desde el final o al cambiar de jugador, vuelve en pausa para que nadie pierda tiempo
  return estado.fase === "fin" || cambiaTurno
    ? { ...recuperado, fase: "pausa", marcaMs: null, motivoPausa: "deshacer", motivoFin: null }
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

export const turnoDe = (estado: EstadoPartida): Turno => estado.duelo?.turno ?? 0;

/** Los dos jugadores de un duelo en su orden, tenga quien tenga el turno. */
export function ladosDe(estado: EstadoPartida): readonly [Lado, Lado] | null {
  if (!estado.duelo) return null;
  const { turno, rival } = estado.duelo;
  return turno === 0 ? [estado, rival] : [rival, estado];
}

/** Gana quien tenga más aciertos; con empate, menos fallos, y después más tiempo. */
export function ganadorDe(estado: EstadoPartida): Ganador | null {
  const lados = ladosDe(estado);
  if (!lados || estado.fase !== "fin") return null;
  const [a, b] = lados.map((lado) => ({ ...contarLetras(lado.rosco), restanteMs: lado.restanteMs })) as [Cuenta, Cuenta];
  const ventaja = a.acierto - b.acierto || b.fallo - a.fallo || a.restanteMs - b.restanteMs;
  return ventaja === 0 ? "empate" : ventaja > 0 ? 0 : 1;
}

type Cuenta = ReturnType<typeof contarLetras> & { restanteMs: number };

/** Segundos que se enseñan en el marcador: el 0 solo aparece cuando se acaba el tiempo. */
export function segundosRestantes(estado: Pick<Lado, "restanteMs">): number {
  return Math.ceil(estado.restanteMs / 1000);
}

export function contarLetras(rosco: readonly CasillaRosco[]) {
  const total = { pendiente: 0, acierto: 0, fallo: 0 };
  for (const casilla of rosco) total[casilla.estado]++;
  return total;
}
