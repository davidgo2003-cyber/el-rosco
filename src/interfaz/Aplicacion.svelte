<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { readable } from "svelte/store";
  import type { EstadoPantalla } from "../compartido/puente";
  import { detectarSucesos } from "../compartido/sucesos";
  import type { VistaMinijuego } from "../compartido/minijuegos";
  import { crearVista, type VistaPublica } from "../compartido/vista";
  import AjustesJuego from "./Ajustes.svelte";
  import AvisoNavidad from "./AvisoNavidad.svelte";
  import Arbol from "./Arbol.svelte";
  import Campanadas from "./Campanadas.svelte";
  import Campo from "./Campo.svelte";
  import BotonSonido from "./BotonSonido.svelte";
  import Confeti from "./Confeti.svelte";
  import CrearConIA from "./CrearConIA.svelte";
  import { tematicasSubasta } from "../datos/subasta";
  import { tematicasMimica } from "../datos/mimica";
  import { tematicasAlturas } from "../datos/alturas";
  import { tematicasPrecios } from "../datos/precios";
  import { tematicasVetadas } from "../datos/vetadas";
  import VestuarioEditor from "./Vestuario.svelte";
  import TallerJuegos from "./TallerJuegos.svelte";
  import Noche from "./Noche.svelte";
  import { JUEGOS_NOCHE, type JuegoNoche } from "../motor/noche";
  import type { Taller } from "./juegosPropios";
  import type { JuegoPropio } from "../datos/propios";
  import Controles from "./Controles.svelte";
  import Entrada from "./Entrada.svelte";
  import Jugadores from "./Jugadores.svelte";
  import Inicio from "./Inicio.svelte";
  import ControlesIndividual from "./ControlesIndividual.svelte";
  import Estadisticas from "./Estadisticas.svelte";
  import Escenario from "./Escenario.svelte";
  import MechaCorta from "./MechaCorta.svelte";
  import Menu from "./Menu.svelte";
  import { OPCIONES, type Destino, type Nivel } from "./menus";
  import { movimientoReducido } from "./movimiento";
  import * as preferencias from "./preferencias";
  import Preguntas from "./Preguntas.svelte";
  import Quien from "./Quien.svelte";
  import Pulsadores from "./Pulsadores.svelte";
  import Subasta from "./Subasta.svelte";
  import Mimica from "./Mimica.svelte";
  import Desactiva from "./Desactiva.svelte";
  import Enigma from "./Enigma.svelte";
  import Alturas from "./Alturas.svelte";
  import Precio from "./Precio.svelte";
  import Puntuaciones from "./Puntuaciones.svelte";
  import Repaso from "./Repaso.svelte";
  import Rosco from "./Rosco.svelte";
  import type { Biblioteca } from "./biblioteca";
  import { listarJugadores } from "../datos/puntuaciones";
  import { confetiPara } from "./celebracion";
  import type { Marcador } from "./marcador";
  import { crearSonidos } from "./sonidos";
  import { nombresDe, SEGUNDOS, type Ajustes, type Juego, type Modo, type Sesion } from "./sesion";
  import { temporadaDe } from "./temporada";
  import TableroDuelo from "./TableroDuelo.svelte";
  import { conTransicion } from "./transicion";
  import { caraDe } from "../datos/grupo";
  import type { Plantel } from "./plantel";
  import type { Vestuario } from "./vestuario";

  interface Props {
    sesion: Sesion;
    biblioteca: Biblioteca;
    marcador: Marcador;
    vestuario: Vestuario;
    taller: Taller;
    plantel: Plantel;
  }
  const { sesion, biblioteca, marcador, vestuario, plantel, taller }: Props = $props();

  // La sesión no cambia mientras la app está abierta
  // svelte-ignore state_referenced_locally
  const { motor, preguntas, preguntasRival, ajustes, tematicas, contenidos } = sesion;
  // svelte-ignore state_referenced_locally
  const { banco } = biblioteca;
  // svelte-ignore state_referenced_locally
  const { partidas: puntuaciones, anotaciones } = marcador;
  // svelte-ignore state_referenced_locally
  const { propios } = vestuario;
  // svelte-ignore state_referenced_locally
  const { grupo } = plantel;
  const suCara = (nombre: string) => caraDe($grupo, nombre);

  const partida = readable(motor.obtenerEstado(), (avisar) => motor.suscribir(avisar));

  // Animación al abrir el juego
  let conEntrada = $state(preferencias.leerEntrada());
  let viendoEntrada = $state(preferencias.leerEntrada() && !movimientoReducido());
  $effect(() => preferencias.guardarEntrada(conEntrada));

  type Nombre = "entrada" | Nivel | "campanadas" | "arbol" | "mecha" | "pulsadores" | "subasta" | "mimica" | "desactiva" | "enigma" | "alturas" | "vetadas" | "precio" | "inicio" | "puntuaciones" | "estadisticas" | "preguntas" | "vestuario" | "juegos" | "noche" | "ia" | "ajustes" | "jugadores";

  // Qué se ve cuando no hay partida, con qué temática se abre y a dónde se vuelve
  let seccion = $state.raw<{ nombre: Nombre; tematica?: string; jugador?: string; desde?: Nombre; juego?: JuegoPropio; conIA?: boolean }>({
    nombre: untrack(() => viendoEntrada) ? "entrada" : "menu"
  });
  let juego = $state<Juego>("rosco");
  let modo = $state<Modo>("familiar");

  const esNivel = (nombre: Nombre): nombre is Nivel => nombre in OPCIONES;
  const estadoMenu = $derived.by(() => {
    const { nombre } = seccion;
    return nombre === "entrada" || esNivel(nombre) ? nombre : "oculto";
  });
  const abrir = (nueva: typeof seccion) => conTransicion(() => (seccion = nueva));
  const ir = (nombre: Nombre) => abrir({ nombre });

  type NocheDeJuego = { equipos: readonly string[]; terminar: (r: { marcas: number[]; ganadores: number[] }) => void };
  const esJuegoNoche = (nombre: Nombre): nombre is JuegoNoche => (JUEGOS_NOCHE as readonly string[]).includes(nombre);

  /** Desde la preparación de un juego, a su editor o a crear con IA, y de vuelta al juego. */
  const delBanco = (desde: Nombre) => ({
    editar: () => abrir({ nombre: "preguntas", desde }),
    crearConIA: () => abrir({ nombre: "ia", desde })
  });
  const deJuego = (juego: JuegoPropio, desde: Nombre = juego === "precios" ? "precio" : juego) => ({
    editar: () => abrir({ nombre: "juegos", desde, juego }),
    crearConIA: () => abrir({ nombre: "juegos", desde, juego, conIA: true })
  });

  function elegir(destino: Destino) {
    if (typeof destino === "string") return ir(destino);
    ({ juego, modo } = destino);
    ir("inicio");
  }

  function verEntrada() {
    viendoEntrada = !movimientoReducido();
    ir(viendoEntrada ? "entrada" : "menu");
  }

  // Pantallas con botón de volver arriba. Las demás tienen el suyo.
  const ANTERIOR = $derived<Partial<Record<Nombre, Nombre>>>({
    jugar: "menu",
    taller: "menu",
    modos: "jugar",
    futbol: "jugar",
    campanadas: "jugar",
    arbol: "jugar",
    mecha: "jugar",
    pulsadores: "jugar",
    subasta: "jugar",
    mimica: "jugar",
    desactiva: "jugar",
    enigma: "jugar",
    alturas: "jugar",
    inicio: juego === "futbol" ? "futbol" : "modos",
    ajustes: "menu"
  });
  // Lo que enseña un minijuego mientras se juega. Cada uno lleva su propio motor.
  let minijuego = $state.raw<VistaMinijuego | null>(null);

  const anterior = $derived($partida.fase === "configuracion" && !minijuego ? ANTERIOR[seccion.nombre] : undefined);

  function alPulsarTecla(evento: KeyboardEvent) {
    if (evento.key !== "Escape") return;
    if (anterior) ir(anterior);
    else if ($partida.fase !== "configuracion") return;
    else if (seccion.nombre === "puntuaciones") ir("menu");
    else if (seccion.nombre === "estadisticas") ir("puntuaciones");
    else if (seccion.nombre === "jugadores") ir(seccion.desde ?? "ajustes");
  }

  const pregunta = $derived($partida.actual === null ? null : ($preguntas[$partida.actual] ?? null));

  // Pantalla del concursante: recibe la vista pública cada vez que cambia
  let pantalla = $state.raw<EstadoPantalla>({ abierta: false, aparte: false, haySegundoMonitor: false });
  window.presentador?.alCambiarPantalla((estado) => (pantalla = estado));

  let camara = $state(preferencias.leerCamara());
  $effect(() => preferencias.guardarCamara(camara));

  let decorado = $state(preferencias.leerDecorado());
  $effect(() => {
    document.documentElement.dataset.decorado = decorado;
    preferencias.guardarDecorado(decorado);
  });

  // En Navidad se ofrece su decorado una vez por temporada
  const temporada = temporadaDe(new Date());
  let ofrecerNavidad = $state(
    temporada !== null && preferencias.leerAvisoNavidad() !== String(temporada) && preferencias.leerDecorado() !== "navidad"
  );
  function cerrarAviso(ponerlo = false) {
    if (ponerlo) decorado = "navidad";
    ofrecerNavidad = false;
    if (temporada !== null) preferencias.guardarAvisoNavidad(temporada);
  }
  // Entrar en otra pantalla también es una respuesta
  $effect(() => {
    if (ofrecerNavidad && seccion.nombre !== "entrada" && seccion.nombre !== "menu") cerrarAviso();
  });

  const vista = $derived.by(() => {
    const formacion = $ajustes.juego === "futbol" ? $ajustes.formacion : null;
    const ambiente = { tematica: formacion ?? $ajustes.tematica, camara, decorado, formacion };
    if (!$partida.duelo) {
      return crearVista($partida, $preguntas, $ajustes.nombre, ambiente, $anotaciones[0]?.tipo === "record", null, suCara);
    }
    const nombres = nombresDe($ajustes);
    const { turno } = $partida.duelo;
    const rival = { nombre: nombres[1 - turno]!, preguntas: $preguntasRival };
    return crearVista($partida, $preguntas, nombres[turno], ambiente, false, rival, suCara);
  });
  const enTexto = $derived(JSON.stringify(vista));
  const enPantalla = $derived(minijuego ?? vista);
  const paraPublicar = $derived(JSON.stringify(enPantalla));
  $effect(() => window.presentador?.publicar(JSON.parse(paraPublicar)));

  // Solo suena esta ventana: con dos pantallas se oiría doble
  const sonidos = crearSonidos();
  $effect(() => sonidos.vestir(decorado));
  let silencio = $state(preferencias.leerSilencio());
  $effect(() => {
    sonidos.silenciar(silencio);
    preferencias.guardarSilencio(silencio);
  });
  // Con animación de entrada, es ella quien elige el momento
  onMount(() => {
    if (!viendoEntrada) setTimeout(sonidos.preparar, 100);
  });
  const alternarSilencio = () => (silencio = !silencio);

  let previa: VistaPublica | null = null;
  $effect(() => {
    enTexto;
    const actual = untrack(() => vista);
    for (const suceso of detectarSucesos(previa, actual)) sonidos.tocar(suceso);
    previa = actual;
  });

  const individual = $derived($ajustes.modo === "individual");

  function jugar(nuevos: Ajustes) {
    // Jugando a solas no hay a quien enseñar la otra pantalla
    if (nuevos.modo === "individual") window.presentador?.cerrarPantalla();
    conTransicion(() => {
      sesion.prepararPartida(nuevos);
      seccion = { nombre: "inicio" };
    });
  }

  function alternarPantalla() {
    if (pantalla.abierta) window.presentador?.cerrarPantalla();
    else window.presentador?.abrirPantalla();
  }
</script>

<svelte:window onkeydown={alPulsarTecla} />

<Escenario vista={enPantalla} />

<main class="game" class:game--individual={individual} class:game--duelo={$partida.duelo}>
  {#if $partida.fase === "configuracion"}
    <Menu estado={estadoMenu} esNavidad={temporada !== null || decorado === "navidad"} {elegir} sonar={sonidos.tocar} />
    {#if seccion.nombre === "puntuaciones"}
      <Puntuaciones
        {marcador}
        volver={() => ir("menu")}
        verEstadisticas={(jugador) => abrir({ nombre: "estadisticas", jugador })}
        caraDe={suCara}
      />
    {:else if seccion.nombre === "estadisticas"}
      <Estadisticas partidas={$puntuaciones} inicial={seccion.jugador} volver={() => ir("puntuaciones")} />
    {:else if seccion.nombre === "preguntas"}
      <Preguntas {biblioteca} inicial={seccion.tematica} volver={() => ir(seccion.desde ?? "taller")} />
    {:else if seccion.nombre === "vestuario"}
      <VestuarioEditor
        {vestuario}
        puente={window.presentador}
        crearConIA={() => {
          juego = "futbol";
          abrir({ nombre: "ia", desde: "vestuario" });
        }}
        volver={() => ir("taller")}
      />
    {:else if seccion.nombre === "juegos"}
      <TallerJuegos {taller} puente={window.presentador} inicial={seccion.juego} conIA={seccion.conIA} volver={() => ir(seccion.desde ?? "taller")} />
    {:else if seccion.nombre === "ia"}
      <CrearConIA
        {biblioteca}
        {vestuario}
        inicial={seccion.desde === "inicio" || seccion.desde === "vestuario" ? juego : "rosco"}
        volver={() => ir(seccion.desde ?? "taller")}
        jugar={(tematica, elegido) => {
          juego = elegido;
          abrir({ nombre: "inicio", tematica });
        }}
        revisar={(tematica) => abrir({ nombre: "preguntas", tematica })}
      />
    {:else if seccion.nombre === "ajustes"}
      <AjustesJuego
        {silencio}
        {alternarSilencio}
        entrada={conEntrada}
        alternarEntrada={() => (conEntrada = !conEntrada)}
        {verEntrada}
        bind:camara
        bind:decorado
        verJugadores={() => abrir({ nombre: "jugadores", desde: "ajustes" })}
      />
    {:else if seccion.nombre === "jugadores"}
      <Jugadores {plantel} conocidos={listarJugadores($puntuaciones)} volver={() => ir(seccion.desde ?? "ajustes")} />
    {:else if seccion.nombre === "campanadas"}
      <Campanadas
        contenidos={delBanco("campanadas")}
        {sesion}
        tematicas={$tematicas}
        {decorado}
        sonar={sonidos.tocar}
        publicar={(nueva) => (minijuego = nueva)}
        {pantalla}
        {alternarPantalla}
        {alternarSilencio}
      />
    {:else if esJuegoNoche(seccion.nombre)}
      {@render juegoDeEquipos(seccion.nombre)}
    {:else if seccion.nombre === "noche"}
      <Noche grupo={$grupo} prueba={juegoDeEquipos} {decorado} publicar={(nueva) => (minijuego = nueva)} volver={() => ir("jugar")} />
    {:else if seccion.nombre === "mecha"}
      <MechaCorta
        contenidos={delBanco("mecha")}
        {sesion}
        tematicas={$tematicas}
        {decorado}
        caraDe={suCara}
        sonar={sonidos.tocar}
        publicar={(nueva) => (minijuego = nueva)}
        {pantalla}
        {alternarPantalla}
        {alternarSilencio}
        volver={() => ir("jugar")}
      />
    {:else if seccion.nombre === "inicio"}
      <Inicio
        ajustes={{
          ...$ajustes,
          juego,
          modo,
          tematica: (juego === "rosco" ? seccion.tematica : undefined) ?? $ajustes.tematica,
          tema: (juego === "futbol" ? seccion.tematica : undefined) ?? $ajustes.tema,
          segundos: juego === $ajustes.juego ? $ajustes.segundos : SEGUNDOS[juego]
        }}
        tematicas={$tematicas}
        banco={$banco}
        propios={$propios}
        jugadores={listarJugadores($puntuaciones)}
        grupo={$grupo}
        verJugadores={() => abrir({ nombre: "jugadores", desde: "inicio" })}
        {jugar}
        {pantalla}
        {alternarPantalla}
        crearConIA={() => abrir({ nombre: "ia", desde: "inicio" })}
      />
    {/if}
  {:else}
    {@const respuesta = individual ? undefined : pregunta?.respuesta}
    {#if vista.duelo}
      <TableroDuelo {vista} definicion={pregunta?.definicion} {respuesta} anotaciones={$anotaciones} />
    {:else}
      <Quien jugador={vista} />
      <div class="tablero" data-final={$partida.fase === "fin"}>
        {#if vista.formacion}
          <Campo {vista} formacion={vista.formacion} definicion={pregunta?.definicion} {respuesta} />
        {:else}
          <Rosco {vista} definicion={pregunta?.definicion} {respuesta} />
        {/if}
        {#if vista.repaso}
          <Repaso {vista} anotacion={$anotaciones[0] ?? null} titulo={individual ? "Para repasar" : undefined} />
        {/if}
      </div>
    {/if}
    {#if individual}
      <ControlesIndividual
        partida={$partida}
        enviar={motor.enviar}
        responder={sesion.responder}
        jugarOtraVez={() => sesion.prepararPartida()}
      />
    {:else}
      <Controles
        partida={$partida}
        enviar={motor.enviar}
        jugarOtraVez={() => sesion.prepararPartida()}
        pantallaAbierta={pantalla.abierta}
        {alternarPantalla}
        {alternarSilencio}
      />
    {/if}
  {/if}
</main>

{#if anterior}
  <button class="btn btn--menor volver" type="button" onclick={() => ir(anterior)}>Volver</button>
{/if}

{#if ofrecerNavidad && seccion.nombre === "menu" && !viendoEntrada}
  <AvisoNavidad responder={cerrarAviso} />
{/if}

{#if viendoEntrada}
  <Entrada preparar={sonidos.preparar} sonar={sonidos.tocar} abrirMenu={() => ir("menu")} terminar={() => (viendoEntrada = false)} />
{/if}

<BotonSonido
  {silencio}
  alternar={alternarSilencio}
  tecla={minijuego || (!individual && $partida.fase !== "configuracion") ? "M" : undefined}
/>

{#if confetiPara(enPantalla) > 0}
  <Confeti piezas={confetiPara(enPantalla)} {decorado} />
{/if}

{#snippet juegoDeEquipos(nombre: JuegoNoche, noche?: NocheDeJuego)}
  {#if nombre === "arbol"}
    <Arbol
      {noche}
      contenidos={delBanco("arbol")}
      {sesion}
      tematicas={$tematicas}
      grupo={$grupo}
      {decorado}
      sonar={sonidos.tocar}
      publicar={(nueva) => (minijuego = nueva)}
      {pantalla}
      {alternarPantalla}
      {alternarSilencio}
    />
  {:else if nombre === "pulsadores"}
    <Pulsadores
      {noche}
      contenidos={delBanco("pulsadores")}
      {sesion}
      tematicas={$tematicas}
      grupo={$grupo}
      {decorado}
      sonar={sonidos.tocar}
      publicar={(nueva) => (minijuego = nueva)}
      {pantalla}
      {alternarPantalla}
      {alternarSilencio}
      volver={() => ir("jugar")}
    />
  {:else if nombre === "subasta"}
    <Subasta
      {noche}
      contenidos={deJuego("subasta")}
      {sesion}
      tematicas={tematicasSubasta($contenidos.subasta)}
      grupo={$grupo}
      {decorado}
      sonar={sonidos.tocar}
      publicar={(nueva) => (minijuego = nueva)}
      {pantalla}
      {alternarPantalla}
      {alternarSilencio}
    />
  {:else if nombre === "mimica"}
    <Mimica
      {noche}
      contenidos={deJuego("mimica")}
      {sesion}
      tematicas={tematicasMimica($contenidos.mimica)}
      grupo={$grupo}
      {decorado}
      sonar={sonidos.tocar}
      publicar={(nueva) => (minijuego = nueva)}
      {pantalla}
      {alternarPantalla}
      {alternarSilencio}
    />
  {:else if nombre === "desactiva"}
    <Desactiva
      {noche}
      contenidos={delBanco("desactiva")}
      {sesion}
      tematicas={$tematicas}
      grupo={$grupo}
      {decorado}
      sonar={sonidos.tocar}
      publicar={(nueva) => (minijuego = nueva)}
      {pantalla}
      {alternarPantalla}
      {alternarSilencio}
    />
  {:else if nombre === "enigma"}
    <Enigma
      {noche}
      contenidos={delBanco("enigma")}
      {sesion}
      tematicas={$tematicas}
      grupo={$grupo}
      {decorado}
      sonar={sonidos.tocar}
      publicar={(nueva) => (minijuego = nueva)}
      {pantalla}
      {alternarPantalla}
      {alternarSilencio}
    />
  {:else if nombre === "alturas"}
    <Alturas
      {noche}
      contenidos={deJuego("alturas")}
      {sesion}
      tematicas={tematicasAlturas($contenidos.alturas)}
      grupo={$grupo}
      {decorado}
      sonar={sonidos.tocar}
      publicar={(nueva) => (minijuego = nueva)}
      {pantalla}
      {alternarPantalla}
      {alternarSilencio}
    />
  {:else if nombre === "vetadas"}
    <Mimica
      juego="vetadas"
      {noche}
      contenidos={deJuego("vetadas")}
      {sesion}
      tematicas={tematicasVetadas($contenidos.vetadas)}
      grupo={$grupo}
      {decorado}
      sonar={sonidos.tocar}
      publicar={(nueva) => (minijuego = nueva)}
      {pantalla}
      {alternarPantalla}
      {alternarSilencio}
    />
  {:else if nombre === "precio"}
    <Precio
      {noche}
      contenidos={deJuego("precios")}
      {sesion}
      tematicas={tematicasPrecios($contenidos.precios)}
      grupo={$grupo}
      {decorado}
      sonar={sonidos.tocar}
      publicar={(nueva) => (minijuego = nueva)}
      {pantalla}
      {alternarPantalla}
      {alternarSilencio}
    />
  {/if}
{/snippet}
