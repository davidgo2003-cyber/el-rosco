// Revisa la vista de cada minijuego antes de mandarla a la pantalla del concursante.
// Igual que en vista.js, solo pasan los campos conocidos.
const FASES = ["configuracion", "listo", "jugando", "pausa", "fin"];
const UVAS = ["pendiente", "comida", "perdida"];
const TIPOS = ["empieza", "contiene"];
const CAMPANADAS = 12;
const MIN_JUGADORES = 2;
const MAX_JUGADORES = 12;
const MAX_RESPUESTA = 60;

const { copiarCara, esCara } = require("./grupo");

const esTexto = (valor, maximo) => typeof valor === "string" && valor.length <= maximo;
const esEntero = (valor, minimo, maximo) => Number.isInteger(valor) && valor >= minimo && valor <= maximo;
const esPista = (p) => typeof p === "object" && /^\p{Lu}$/u.test(p.letra) && TIPOS.includes(p.tipo);
const esPerdida = (r) =>
  r !== null &&
  typeof r === "object" &&
  esEntero(r.campanada, 1, CAMPANADAS) &&
  esTexto(r.respuesta, 100) &&
  esTexto(r.definicion, 400);

function limpiarCampanadas({ fase, uvas, actual, espera, segundos, duracion, pista, repaso }) {
  const valida =
    FASES.includes(fase) &&
    Array.isArray(uvas) &&
    uvas.length === CAMPANADAS &&
    uvas.every((uva) => UVAS.includes(uva)) &&
    (actual === null || esEntero(actual, 0, CAMPANADAS - 1)) &&
    typeof espera === "boolean" &&
    esEntero(segundos, 0, 60) &&
    esEntero(duracion, 1, 60) &&
    (pista === null || esPista(pista)) &&
    (repaso === null || (Array.isArray(repaso) && repaso.length <= CAMPANADAS && repaso.every(esPerdida)));
  if (!valida) return null;

  return {
    fase,
    uvas: [...uvas],
    actual,
    espera,
    segundos,
    duracion,
    pista: pista && { letra: pista.letra, tipo: pista.tipo },
    // Lleva respuestas: solo pasa con la partida acabada
    repaso:
      fase === "fin" && repaso
        ? repaso.map(({ campanada, respuesta, definicion }) => ({ campanada, respuesta, definicion }))
        : null
  };
}

const esJugador = (j) =>
  j !== null &&
  typeof j === "object" &&
  esTexto(j.nombre, 16) &&
  esCara(j.cara) &&
  typeof j.conectado === "boolean" &&
  esEntero(j.saludos, 0, Number.MAX_SAFE_INTEGER);

const esSala = (sala) =>
  typeof sala === "object" &&
  /^http:\/\/[\d.]{7,15}:\d{1,5}$/.test(sala.direccion) &&
  /^\d{4}$/.test(sala.codigo) &&
  Array.isArray(sala.jugadores) &&
  esEntero(sala.plazas, MIN_JUGADORES, MAX_JUGADORES) &&
  sala.jugadores.length <= sala.plazas &&
  sala.jugadores.every(esJugador);

const esParticipante = (j) =>
  j !== null && typeof j === "object" && esTexto(j.nombre, 16) && esCara(j.cara) && esEntero(j.vidas, 0, 9) && typeof j.conectado === "boolean";

/** Copia lo que se puede ver de una partida de «Mecha corta», o devuelve null. */
function limpiarPartidaMecha(partida, fase) {
  if (partida === null || typeof partida !== "object" || !Array.isArray(partida.jugadores)) return null;
  const { jugadores, vidas, turno, numero, espera, segundos, duracion, pista, ultima, intento, ganador } = partida;
  const esSitio = (sitio) => esEntero(sitio, 0, jugadores.length - 1);
  const valida =
    jugadores.length >= MIN_JUGADORES &&
    jugadores.length <= MAX_JUGADORES &&
    jugadores.every(esParticipante) &&
    esEntero(vidas, 1, 9) &&
    (turno === null || esSitio(turno)) &&
    esEntero(numero, 0, 100_000) &&
    esEntero(espera, 0, 60) &&
    esEntero(segundos, 0, 120) &&
    esEntero(duracion, 1, 120) &&
    (pista === null || esPista(pista)) &&
    (ultima === null ||
      (typeof ultima === "object" &&
        ["acierto", "explosion"].includes(ultima.tipo) &&
        esSitio(ultima.jugador) &&
        esTexto(ultima.definicion, 400) &&
        esTexto(ultima.respuesta, 100))) &&
    (intento === null ||
      (typeof intento === "object" && esEntero(intento.numero, 0, 100_000) && esTexto(intento.texto, MAX_RESPUESTA))) &&
    (ganador === null || esSitio(ganador));
  if (!valida) return null;

  // Con la mecha encendida no puede salir ninguna respuesta
  const cerrada = fase === "fin" || espera > 0;
  return {
    jugadores: jugadores.map(({ nombre, cara, vidas, conectado }) => ({ nombre, cara: copiarCara(cara), vidas, conectado })),
    vidas,
    turno,
    numero,
    espera,
    segundos,
    duracion,
    pista: pista && { letra: pista.letra, tipo: pista.tipo },
    ultima:
      cerrada && ultima
        ? { tipo: ultima.tipo, jugador: ultima.jugador, definicion: ultima.definicion, respuesta: ultima.respuesta }
        : null,
    intento: intento && { numero: intento.numero, texto: intento.texto },
    ganador: fase === "fin" ? ganador : null
  };
}

const FASES_MECHA = FASES.filter((fase) => fase !== "configuracion");

/** Los juegos con móviles: primero se ve la sala y después la partida. */
const limpiarConSala = (limpiarPartida) => ({ fase, sala, partida }) => {
  if (!FASES_MECHA.includes(fase)) return null;
  if (partida) {
    const limpia = limpiarPartida(partida, fase);
    return limpia && { fase, sala: null, partida: limpia };
  }
  if (fase !== "listo" || !sala || !esSala(sala)) return null;
  const jugadores = sala.jugadores.map(({ nombre, cara, conectado, saludos }) => ({
    nombre,
    cara: copiarCara(cara),
    conectado,
    saludos
  }));
  return { fase, sala: { direccion: sala.direccion, codigo: sala.codigo, plazas: sala.plazas, jugadores }, partida: null };
};

/** Lo que se reparte a los móviles. La definición va aparte, porque solo es para quien tiene la bomba. */
function limpiarEnvioMecha(dato) {
  if (dato === null || typeof dato !== "object" || !FASES_MECHA.includes(dato.fase)) return null;
  const { fase, ids, decorado, definicion } = dato;
  const partida = limpiarPartidaMecha(dato.partida, fase);
  const valido =
    partida &&
    Array.isArray(ids) &&
    ids.length === partida.jugadores.length &&
    ids.every((id) => esTexto(id, 20)) &&
    typeof decorado === "string" &&
    /^[a-z]{1,20}$/.test(decorado) &&
    (definicion === null || esTexto(definicion, 400));
  return valido ? { fase, ids: [...ids], decorado, partida, definicion } : null;
}

const RETOS = ["opciones", "definicion", "letras", "estrella"];
const PASOS = ["eligiendo", "responde", "robo", "resultado"];
const MAX_ADORNOS = 99;

const esEquipo = (e) =>
  e !== null && typeof e === "object" && esTexto(e.nombre, 16) && e.cara !== null && esCara(e.cara) && esEntero(e.adornos, 0, MAX_ADORNOS);

function limpiarArbol(dato) {
  const { fase, equipos, meta, turno, ronda, rondas, paso, numero, reto, valor, quien } = dato;
  const { espera, segundos, duracion, pistas, opciones, descartada, tapada, ultima, ganadores } = dato;
  if (!Array.isArray(equipos) || equipos.length < 2 || equipos.length > 4 || !equipos.every(esEquipo)) return null;
  const esSitio = (sitio) => esEntero(sitio, 0, equipos.length - 1);
  const valida =
    FASES.includes(fase) &&
    esEntero(meta, 1, MAX_ADORNOS) &&
    esSitio(turno) &&
    esSitio(quien) &&
    esEntero(ronda, 1, 99) &&
    esEntero(rondas, 1, 99) &&
    PASOS.includes(paso) &&
    esEntero(numero, -1, 999) &&
    (reto === null || RETOS.includes(reto)) &&
    esEntero(valor, 0, 3) &&
    typeof espera === "boolean" &&
    esEntero(segundos, 0, 120) &&
    esEntero(duracion, 1, 120) &&
    esEntero(pistas, 0, 2) &&
    (opciones === null || (Array.isArray(opciones) && opciones.length === 3 && opciones.every((o) => esTexto(o, 100)))) &&
    (descartada === null || esEntero(descartada, 0, 2)) &&
    (tapada === null || esTexto(tapada, 100)) &&
    (ultima === null ||
      (typeof ultima === "object" &&
        esSitio(ultima.equipo) &&
        typeof ultima.acierto === "boolean" &&
        esEntero(ultima.adornos, -9, 9) &&
        esTexto(ultima.respuesta, 100) &&
        esTexto(ultima.definicion, 400))) &&
    (ganadores === null || (Array.isArray(ganadores) && ganadores.length <= equipos.length && ganadores.every(esSitio)));
  if (!valida) return null;

  return {
    fase,
    equipos: equipos.map(({ nombre, cara, adornos }) => ({ nombre, cara: copiarCara(cara), adornos })),
    meta,
    turno,
    ronda,
    rondas,
    paso,
    numero,
    reto,
    valor,
    quien,
    espera,
    segundos,
    duracion,
    pistas,
    opciones: opciones && [...opciones],
    descartada,
    tapada,
    // Lleva la respuesta: solo pasa con la pregunta resuelta
    ultima:
      paso === "resultado" && ultima
        ? {
            equipo: ultima.equipo,
            acierto: ultima.acierto,
            adornos: ultima.adornos,
            respuesta: ultima.respuesta,
            definicion: ultima.definicion
          }
        : null,
    ganadores: fase === "fin" && ganadores ? [...ganadores] : null
  };
}

const PASOS_PULSADORES = ["leyendo", "abierto", "responde", "resultado"];
const ESTADOS_PULSADOR = ["libre", "castigado", "fuera", "ido"];
const MAX_PULSADORES = 8;

const esPulsador = (j) =>
  j !== null &&
  typeof j === "object" &&
  esTexto(j.nombre, 16) &&
  j.cara !== null &&
  esCara(j.cara) &&
  esEntero(j.puntos, -999, 999) &&
  typeof j.conectado === "boolean" &&
  ESTADOS_PULSADOR.includes(j.estado);

function limpiarPartidaPulsadores(partida, fase) {
  if (partida === null || typeof partida !== "object" || !Array.isArray(partida.jugadores)) return null;
  const { jugadores, total, numero, valor, desempate, paso, quien, rebote, segundos, duracion, ultima, ganadores } = partida;
  const esSitio = (sitio) => esEntero(sitio, 0, jugadores.length - 1);
  const valida =
    jugadores.length >= MIN_JUGADORES &&
    jugadores.length <= MAX_PULSADORES &&
    jugadores.every(esPulsador) &&
    esEntero(total, 1, 99) &&
    esEntero(numero, 0, 999) &&
    esEntero(valor, 1, 9) &&
    typeof desempate === "boolean" &&
    PASOS_PULSADORES.includes(paso) &&
    (quien === null || esSitio(quien)) &&
    typeof rebote === "boolean" &&
    esEntero(segundos, 0, 120) &&
    esEntero(duracion, 1, 120) &&
    (ultima === null ||
      (typeof ultima === "object" &&
        (ultima.jugador === null || esSitio(ultima.jugador)) &&
        esEntero(ultima.puntos, 0, 9) &&
        esTexto(ultima.respuesta, 100) &&
        esTexto(ultima.definicion, 400))) &&
    (ganadores === null || (Array.isArray(ganadores) && ganadores.length <= jugadores.length && ganadores.every(esSitio)));
  if (!valida) return null;
  return {
    jugadores: jugadores.map(({ nombre, cara, puntos, conectado, estado }) => ({
      nombre,
      cara: copiarCara(cara),
      puntos,
      conectado,
      estado
    })),
    total,
    numero,
    valor,
    desempate,
    paso,
    quien,
    rebote,
    segundos,
    duracion,
    // Lleva la respuesta: solo pasa con la pregunta resuelta
    ultima:
      paso === "resultado" && ultima
        ? { jugador: ultima.jugador, puntos: ultima.puntos, respuesta: ultima.respuesta, definicion: ultima.definicion }
        : null,
    ganadores: fase === "fin" && ganadores ? [...ganadores] : null
  };
}

/** Lo que se reparte a los móviles. Todos ven lo mismo. */
function limpiarEnvioPulsadores({ fase, ids, decorado, partida }) {
  if (!FASES_MECHA.includes(fase)) return null;
  const limpia = limpiarPartidaPulsadores(partida, fase);
  const valido =
    limpia &&
    Array.isArray(ids) &&
    ids.length === limpia.jugadores.length &&
    ids.every((id) => esTexto(id, 20)) &&
    typeof decorado === "string" &&
    /^[a-z]{1,20}$/.test(decorado);
  return valido ? { juego: "pulsadores", fase, ids: [...ids], decorado, partida: limpia } : null;
}

const PASOS_SUBASTA = ["pujando", "prueba", "resultado"];
const MAX_SUBASTA = 4;
const MAX_LISTA = 80;
const MAX_PUJAS_VISTA = 12;

const esPostor = (j) =>
  j !== null && typeof j === "object" && esTexto(j.nombre, 16) && j.cara !== null && esCara(j.cara) && esEntero(j.puntos, -9999, 9999);

function limpiarSubasta(dato) {
  const { fase, jugadores, ronda, rondas, desempate, tema, maximo, abre, paso, pujas, dichas } = dato;
  const { segundos, duracion, ultima, faltan, empatados, ganadores } = dato;
  if (!Array.isArray(jugadores) || jugadores.length < MIN_JUGADORES || jugadores.length > MAX_SUBASTA) return null;
  if (!jugadores.every(esPostor)) return null;
  const esSitio = (sitio) => esEntero(sitio, 0, jugadores.length - 1);
  const esSitios = (lista) => Array.isArray(lista) && lista.length <= jugadores.length && lista.every(esSitio);
  const esLista = (lista) => Array.isArray(lista) && lista.length <= MAX_LISTA && lista.every((r) => esTexto(r, 100));
  const valida =
    FASES_MECHA.includes(fase) &&
    esEntero(ronda, 0, 999) &&
    esEntero(rondas, 1, 99) &&
    typeof desempate === "boolean" &&
    esTexto(tema, 100) &&
    esEntero(maximo, 1, MAX_LISTA) &&
    esSitio(abre) &&
    PASOS_SUBASTA.includes(paso) &&
    Array.isArray(pujas) &&
    pujas.length <= MAX_PUJAS_VISTA &&
    pujas.every((p) => p !== null && typeof p === "object" && esSitio(p.jugador) && esEntero(p.cantidad, 1, maximo)) &&
    esLista(dichas) &&
    esEntero(segundos, 0, 120) &&
    esEntero(duracion, 1, 120) &&
    (ultima === null ||
      (typeof ultima === "object" &&
        esSitio(ultima.jugador) &&
        esEntero(ultima.puntos, -MAX_LISTA, MAX_LISTA) &&
        typeof ultima.logrado === "boolean")) &&
    (faltan === null || esLista(faltan)) &&
    (empatados === null || esSitios(empatados)) &&
    (ganadores === null || esSitios(ganadores));
  if (!valida) return null;

  return {
    fase,
    jugadores: jugadores.map(({ nombre, cara, puntos }) => ({ nombre, cara: copiarCara(cara), puntos })),
    ronda,
    rondas,
    desempate,
    tema,
    maximo,
    abre,
    paso,
    pujas: pujas.map(({ jugador, cantidad }) => ({ jugador, cantidad })),
    dichas: [...dichas],
    segundos,
    duracion,
    ultima: paso === "resultado" && ultima ? { jugador: ultima.jugador, puntos: ultima.puntos, logrado: ultima.logrado } : null,
    // La lista de respuestas: solo pasa con la prueba acabada
    faltan: paso === "resultado" && faltan ? [...faltan] : null,
    empatados: empatados && [...empatados],
    ganadores: fase === "fin" && ganadores ? [...ganadores] : null
  };
}

const PASOS_MIMICA = ["preparado", "actuando", "resultado"];
const MAX_PALABRAS_TURNO = 200;

function limpiarMimica(dato) {
  const { fase, equipos, turno, turnos, desempate, enJuego, paso, categoria, aciertos, pasadas, enElAire } = dato;
  const { castigos, vetadas, segundos, duracion, empatados, ganadores } = dato;
  if (!Array.isArray(equipos) || equipos.length < MIN_JUGADORES || equipos.length > MAX_SUBASTA) return null;
  if (!equipos.every(esPostor)) return null;
  const esSitio = (sitio) => esEntero(sitio, 0, equipos.length - 1);
  const esSitios = (lista) => Array.isArray(lista) && lista.length <= equipos.length && lista.every(esSitio);
  const esLista = (lista) => Array.isArray(lista) && lista.length <= MAX_PALABRAS_TURNO && lista.every((p) => esTexto(p, 60));
  const valida =
    FASES_MECHA.includes(fase) &&
    esEntero(turno, 0, 99) &&
    esEntero(turnos, 1, 99) &&
    typeof desempate === "boolean" &&
    esSitio(enJuego) &&
    PASOS_MIMICA.includes(paso) &&
    esTexto(categoria, 40) &&
    esLista(aciertos) &&
    (pasadas === null || esLista(pasadas)) &&
    esEntero(castigos, 0, MAX_PALABRAS_TURNO) &&
    (vetadas === null || esLista(vetadas)) &&
    (enElAire === null || esTexto(enElAire, 60)) &&
    esEntero(segundos, 0, 120) &&
    esEntero(duracion, 1, 120) &&
    (empatados === null || esSitios(empatados)) &&
    (ganadores === null || esSitios(ganadores));
  if (!valida) return null;

  const acabado = paso === "resultado";
  return {
    fase,
    equipos: equipos.map(({ nombre, cara, puntos }) => ({ nombre, cara: copiarCara(cara), puntos })),
    turno,
    turnos,
    desempate,
    enJuego,
    paso,
    // De la palabra en juego solo sale la categoría, y solo mientras se actúa
    categoria: paso === "actuando" ? categoria : "",
    aciertos: [...aciertos],
    pasadas: acabado && pasadas ? [...pasadas] : null,
    castigos,
    vetadas: acabado && vetadas ? [...vetadas] : null,
    enElAire: acabado ? enElAire : null,
    segundos,
    duracion,
    empatados: empatados && [...empatados],
    ganadores: fase === "fin" && ganadores ? [...ganadores] : null
  };
}

const PASOS_BOMBA = ["preparada", "desactivando", "desactivada", "explotada"];
const MAX_CABLES = 9;

function limpiarDesactiva(dato) {
  const { fase, equipos, turno, turnos, enJuego, bomba, bombas, cables, cortados, paso, ultima, jugada } = dato;
  const { segundos, duracion, ganadores } = dato;
  if (!Array.isArray(equipos) || equipos.length < 1 || equipos.length > MAX_SUBASTA) return null;
  if (!equipos.every(esPostor)) return null;
  const esSitio = (sitio) => esEntero(sitio, 0, equipos.length - 1);
  const valida =
    FASES_MECHA.includes(fase) &&
    esEntero(turnos, 1, 99) &&
    esEntero(turno, 0, turnos - 1) &&
    esSitio(enJuego) &&
    esEntero(bombas, 1, MAX_CABLES) &&
    esEntero(bomba, 0, bombas - 1) &&
    esEntero(cables, 1, MAX_CABLES) &&
    esEntero(cortados, 0, cables) &&
    PASOS_BOMBA.includes(paso) &&
    (ultima === null || ultima === "acierto" || ultima === "fallo") &&
    esEntero(jugada, 0, 99_999) &&
    esEntero(segundos, 0, 120) &&
    esEntero(duracion, 1, 120) &&
    (ganadores === null || (Array.isArray(ganadores) && ganadores.length <= equipos.length && ganadores.every(esSitio)));
  if (!valida) return null;

  return {
    fase,
    equipos: equipos.map(({ nombre, cara, puntos }) => ({ nombre, cara: copiarCara(cara), puntos })),
    turno,
    turnos,
    enJuego,
    bomba,
    bombas,
    cables,
    cortados,
    paso,
    ultima,
    jugada,
    segundos,
    duracion,
    ganadores: fase === "fin" && ganadores ? [...ganadores] : null
  };
}

const PASOS_ENIGMA = ["preparado", "descifrando", "rebote", "resuelto", "fallado"];
const TIPOS_ENIGMA = ["reves", "numeros", "desordenada", "cesar", "simbolos"];
const MAX_PIEZAS = 30;

const esPalabras = (lista, pieza) =>
  Array.isArray(lista) &&
  lista.length <= 3 &&
  lista.every((p) => Array.isArray(p) && p.length <= MAX_PIEZAS && p.every(pieza));

function limpiarEnigma(dato) {
  const { fase, equipos, turno, turnos, enJuego, paso, tipo, cifrado, clave, leyenda, largos, pistas } = dato;
  const { definicion, patron, solucion, valor, segundos, duracion, ultima, ganadores } = dato;
  if (!Array.isArray(equipos) || equipos.length < 1 || equipos.length > MAX_SUBASTA) return null;
  if (!equipos.every(esPostor)) return null;
  const esSitio = (sitio) => esEntero(sitio, 0, equipos.length - 1);
  const acabado = paso === "resuelto" || paso === "fallado";
  const valida =
    FASES_MECHA.includes(fase) &&
    esEntero(turnos, 1, 99) &&
    esEntero(turno, 0, turnos - 1) &&
    esSitio(enJuego) &&
    PASOS_ENIGMA.includes(paso) &&
    TIPOS_ENIGMA.includes(tipo) &&
    esPalabras(cifrado, (pieza) => esTexto(pieza, 3)) &&
    esTexto(clave, 160) &&
    (leyenda === null ||
      (Array.isArray(leyenda) &&
        leyenda.length <= MAX_PIEZAS &&
        leyenda.every((l) => l !== null && typeof l === "object" && esTexto(l.simbolo, 3) && esTexto(l.letra, 1)))) &&
    Array.isArray(largos) &&
    largos.length >= 1 &&
    largos.length <= 3 &&
    largos.every((n) => esEntero(n, 1, MAX_PIEZAS)) &&
    esEntero(pistas, 0, 2) &&
    (definicion === null || esTexto(definicion, 300)) &&
    (patron === null || esPalabras(patron, (letra) => esTexto(letra, 1))) &&
    (solucion === null || esTexto(solucion, 60)) &&
    esEntero(valor, 0, 9) &&
    esEntero(segundos, 0, 120) &&
    esEntero(duracion, 1, 120) &&
    (ultima === null || (typeof ultima === "object" && esSitio(ultima.equipo) && esEntero(ultima.puntos, 0, 9))) &&
    (ganadores === null || (Array.isArray(ganadores) && ganadores.length <= equipos.length && ganadores.every(esSitio)));
  if (!valida) return null;

  return {
    fase,
    equipos: equipos.map(({ nombre, cara, puntos }) => ({ nombre, cara: copiarCara(cara), puntos })),
    turno,
    turnos,
    enJuego,
    paso,
    tipo,
    cifrado: cifrado.map((p) => [...p]),
    clave,
    leyenda: leyenda && leyenda.map(({ simbolo, letra }) => ({ simbolo, letra })),
    largos: [...largos],
    pistas,
    // La definición, con la primera pista; la primera y la última letra, con la segunda; la solución, al acabar
    definicion: acabado || pistas >= 1 ? definicion : null,
    patron: !acabado && pistas >= 2 && patron ? patron.map((p) => [...p]) : null,
    solucion: acabado ? solucion : null,
    valor,
    segundos,
    duracion,
    ultima: paso === "resuelto" && ultima ? { equipo: ultima.equipo, puntos: ultima.puntos } : null,
    ganadores: fase === "fin" && ganadores ? [...ganadores] : null
  };
}

const PASOS_ALTURAS = ["eligiendo", "respondiendo", "robo", "resultado"];
const CARTAS_ALTURAS = 25;

function limpiarAlturas(dato) {
  const { fase, equipos, turno, turnos, enJuego, paso, categorias, cartas, carta, pregunta, respuesta } = dato;
  const { valor, segundos, duracion, ultima, ganadores } = dato;
  if (!Array.isArray(equipos) || equipos.length < 1 || equipos.length > MAX_SUBASTA) return null;
  if (!equipos.every(esPostor)) return null;
  const esSitio = (sitio) => esEntero(sitio, 0, equipos.length - 1);
  const valida =
    FASES_MECHA.includes(fase) &&
    esEntero(turnos, 1, 99) &&
    esEntero(turno, 0, turnos - 1) &&
    esSitio(enJuego) &&
    PASOS_ALTURAS.includes(paso) &&
    Array.isArray(categorias) &&
    categorias.length === 5 &&
    categorias.every((c) => esTexto(c, 40)) &&
    Array.isArray(cartas) &&
    cartas.length === CARTAS_ALTURAS &&
    cartas.every((c) => c === null || c === -1 || esSitio(c)) &&
    (carta === null || esEntero(carta, 0, CARTAS_ALTURAS - 1)) &&
    (pregunta === null || esTexto(pregunta, 300)) &&
    (respuesta === null || esTexto(respuesta, 100)) &&
    esEntero(valor, 0, 5) &&
    esEntero(segundos, 0, 60) &&
    esEntero(duracion, 1, 60) &&
    (ultima === null || (typeof ultima === "object" && esSitio(ultima.equipo) && esEntero(ultima.puntos, 0, 5))) &&
    (ganadores === null || (Array.isArray(ganadores) && ganadores.length <= equipos.length && ganadores.every(esSitio)));
  if (!valida) return null;

  return {
    fase,
    equipos: equipos.map(({ nombre, cara, puntos }) => ({ nombre, cara: copiarCara(cara), puntos })),
    turno,
    turnos,
    enJuego,
    paso,
    categorias: [...categorias],
    cartas: [...cartas],
    carta,
    pregunta: carta === null ? null : pregunta,
    // La respuesta, solo con la carta resuelta
    respuesta: paso === "resultado" ? respuesta : null,
    valor,
    segundos,
    duracion,
    ultima: paso === "resultado" && ultima ? { equipo: ultima.equipo, puntos: ultima.puntos } : null,
    ganadores: fase === "fin" && ganadores ? [...ganadores] : null
  };
}

const PASOS_PRECIO = ["pensando", "resultado"];
const esPrecio = (n) => esEntero(n, 0, 10_000_000_000);

function limpiarPrecio(dato) {
  const { fase, equipos, ronda, rondas, desempate, paso, objeto, pista, categoria, precio, unidad, segundos, duracion, ganadores } = dato;
  if (!Array.isArray(equipos) || equipos.length < 2 || equipos.length > 4) return null;
  const destapado = paso === "resultado";
  const esEquipo = (e) =>
    esPostor(e) &&
    typeof e.contesto === "boolean" &&
    (e.apuesta === null || esPrecio(e.apuesta)) &&
    esEntero(e.ganados, 0, 3) &&
    typeof e.juega === "boolean";
  const valida =
    FASES_MECHA.includes(fase) &&
    equipos.every(esEquipo) &&
    esEntero(rondas, 1, 99) &&
    esEntero(ronda, 0, 999) &&
    typeof desempate === "boolean" &&
    PASOS_PRECIO.includes(paso) &&
    esTexto(objeto, 120) &&
    esTexto(pista, 200) &&
    esTexto(categoria, 60) &&
    (precio === null || esPrecio(precio)) &&
    esTexto(unidad, 20) &&
    esEntero(segundos, 0, 60) &&
    esEntero(duracion, 1, 60) &&
    (ganadores === null || (Array.isArray(ganadores) && ganadores.length <= equipos.length && ganadores.every((g) => esEntero(g, 0, equipos.length - 1))));
  if (!valida) return null;
  return {
    fase,
    // Lo que dice cada equipo y el precio, solo al destapar
    equipos: equipos.map(({ nombre, cara, puntos, contesto, apuesta, ganados, juega }) => ({
      nombre,
      cara: copiarCara(cara),
      puntos,
      contesto,
      apuesta: destapado ? apuesta : null,
      ganados: destapado ? ganados : 0,
      juega
    })),
    ronda,
    rondas,
    desempate,
    paso,
    objeto,
    pista,
    categoria,
    precio: destapado ? precio : null,
    unidad,
    segundos,
    duracion,
    ganadores: fase === "fin" && ganadores ? [...ganadores] : null
  };
}

const FASES_NOCHE = ["presentacion", "recuento", "fin"];
const JUEGOS_NOCHE = ["pulsadores", "subasta", "mimica", "desactiva", "enigma", "alturas", "arbol", "vetadas", "precio"];

function limpiarNoche(dato) {
  const { fase, numero, pruebas, doble, equipos, eliminadoAhora, ganadores } = dato;
  if (!Array.isArray(equipos) || equipos.length < 2 || equipos.length > 4 || !Array.isArray(pruebas)) return null;
  const esSitio = (sitio) => esEntero(sitio, 0, equipos.length - 1);
  const esEquipo = (e) =>
    esPostor(e) &&
    esEntero(e.puesto, 1, 4) &&
    typeof e.eliminado === "boolean" &&
    (e.puestoPrueba === null || esEntero(e.puestoPrueba, 1, 4)) &&
    (e.ganados === null || esEntero(e.ganados, 0, 20));
  const valida =
    FASES_NOCHE.includes(fase) &&
    pruebas.length >= 2 &&
    pruebas.length <= 9 &&
    pruebas.every((p) => JUEGOS_NOCHE.includes(p)) &&
    esEntero(numero, 0, pruebas.length - 1) &&
    typeof doble === "boolean" &&
    equipos.every(esEquipo) &&
    (eliminadoAhora === null || esSitio(eliminadoAhora)) &&
    Array.isArray(ganadores) &&
    ganadores.length <= equipos.length &&
    ganadores.every(esSitio);
  if (!valida) return null;
  return {
    fase,
    numero,
    pruebas: [...pruebas],
    doble,
    equipos: equipos.map(({ nombre, cara, puntos, puesto, eliminado, puestoPrueba, ganados }) => ({
      nombre,
      cara: copiarCara(cara),
      puntos,
      puesto,
      eliminado,
      puestoPrueba,
      ganados
    })),
    eliminadoAhora,
    ganadores: [...ganadores]
  };
}

const LIMPIAR = new Map([
  ["noche", limpiarNoche],
  ["precio", limpiarPrecio],
  ["alturas", limpiarAlturas],
  ["arbol", limpiarArbol],
  ["enigma", limpiarEnigma],
  ["desactiva", limpiarDesactiva],
  ["mimica", limpiarMimica],
  ["vetadas", limpiarMimica],
  ["subasta", limpiarSubasta],
  ["campanadas", limpiarCampanadas],
  ["mecha", limpiarConSala(limpiarPartidaMecha)],
  ["pulsadores", limpiarConSala(limpiarPartidaPulsadores)]
]);

/** Devuelve una copia limpia, o null si no es válida. El decorado ya llega comprobado. */
function limpiarMinijuego(dato, decorado) {
  const limpia = LIMPIAR.get(dato.minijuego)?.(dato);
  return limpia ? { minijuego: dato.minijuego, decorado, ...limpia } : null;
}

module.exports = { MAX_JUGADORES, MAX_RESPUESTA, MIN_JUGADORES, limpiarEnvioMecha, limpiarEnvioPulsadores, limpiarMinijuego };
