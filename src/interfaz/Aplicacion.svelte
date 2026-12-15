<script lang="ts">
  import { untrack } from "svelte";
  import { readable } from "svelte/store";
  import type { EstadoPantalla } from "../compartido/puente";
  import { detectarSucesos } from "../compartido/sucesos";
  import { crearVista, type VistaPublica } from "../compartido/vista";
  import BotonSonido from "./BotonSonido.svelte";
  import Confeti from "./Confeti.svelte";
  import CrearConIA from "./CrearConIA.svelte";
  import Controles from "./Controles.svelte";
  import Inicio from "./Inicio.svelte";
  import ControlesIndividual from "./ControlesIndividual.svelte";
  import Escenario from "./Escenario.svelte";
  import { guardarSilencio, leerSilencio } from "./preferencias";
  import Preguntas from "./Preguntas.svelte";
  import Repaso from "./Repaso.svelte";
  import Rosco from "./Rosco.svelte";
  import type { Biblioteca } from "./biblioteca";
  import { confetiPara } from "./celebracion";
  import { crearSonidos } from "./sonidos";
  import type { Ajustes, Sesion } from "./sesion";

  const { sesion, biblioteca }: { sesion: Sesion; biblioteca: Biblioteca } = $props();

  // La sesión no cambia mientras la app está abierta
  // svelte-ignore state_referenced_locally
  const { motor, preguntas, ajustes, tematicas } = sesion;
  // svelte-ignore state_referenced_locally
  const { banco } = biblioteca;

  // Qué se ve cuando no hay partida, y con qué temática se abre
  let seccion = $state.raw<{ nombre: "inicio" | "preguntas" | "ia"; tematica?: string }>({ nombre: "inicio" });
  const partida = readable(motor.obtenerEstado(), (avisar) => motor.suscribir(avisar));

  const pregunta = $derived($partida.actual === null ? null : ($preguntas[$partida.actual] ?? null));

  // Pantalla del concursante: recibe la vista pública cada vez que cambia
  let pantalla = $state.raw<EstadoPantalla>({ abierta: false, aparte: false, haySegundoMonitor: false });
  window.presentador?.alCambiarPantalla((estado) => (pantalla = estado));

  const vista = $derived(crearVista($partida, $preguntas, $ajustes.nombre));
  const enTexto = $derived(JSON.stringify(vista));
  $effect(() => window.presentador?.publicar(JSON.parse(enTexto)));

  // Solo suena esta ventana: con dos pantallas se oiría doble
  const sonidos = crearSonidos();
  let silencio = $state(leerSilencio());
  $effect(() => {
    sonidos.silenciar(silencio);
    guardarSilencio(silencio);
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
    sesion.prepararPartida(nuevos);
    seccion = { nombre: "inicio" };
  }

  function alternarPantalla() {
    if (pantalla.abierta) window.presentador?.cerrarPantalla();
    else window.presentador?.abrirPantalla();
  }

  // Guarda de qué pregunta se está viendo la respuesta: al cambiar de letra se oculta sola
  let destapada = $state.raw<string | null>(null);
  const respuestaVisible = $derived(
    $partida.fase === "jugando" && pregunta !== null && (pantalla.aparte || destapada === pregunta.id)
  );

  function verRespuesta(ver: boolean) {
    destapada = ver && $partida.fase === "jugando" && pregunta ? pregunta.id : null;
  }
</script>

<Escenario />

<main class="game" class:game--individual={individual}>
  {#if $partida.fase === "configuracion"}
    {#if seccion.nombre === "preguntas"}
      <Preguntas {biblioteca} inicial={seccion.tematica} volver={() => (seccion = { nombre: "inicio" })} />
    {:else if seccion.nombre === "ia"}
      <CrearConIA
        {biblioteca}
        volver={() => (seccion = { nombre: "inicio" })}
        jugar={(tematica) => (seccion = { nombre: "inicio", tematica })}
        revisar={(tematica) => (seccion = { nombre: "preguntas", tematica })}
      />
    {:else}
      <Inicio
        ajustes={{ ...$ajustes, tematica: seccion.tematica ?? $ajustes.tematica }}
        tematicas={$tematicas}
        banco={$banco}
        {jugar}
        {pantalla}
        {alternarPantalla}
        crearConIA={() => (seccion = { nombre: "ia" })}
      />
      <button
        class="btn btn--menor abrir-preguntas"
        type="button"
        onclick={() => (seccion = { nombre: "preguntas" })}
      >
        Preguntas
      </button>
    {/if}
  {:else}
    <div class="tablero" data-final={$partida.fase === "fin"}>
      <Rosco
        {vista}
        definicion={pregunta?.definicion}
        respuesta={pregunta && !individual ? { texto: pregunta.respuesta, visible: respuestaVisible } : null}
      />
      {#if vista.repaso}
        <Repaso {vista} titulo={individual ? "Para repasar" : undefined} />
      {/if}
    </div>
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
        {respuestaVisible}
        {verRespuesta}
        respuestaFija={pantalla.aparte}
        pantallaAbierta={pantalla.abierta}
        {alternarPantalla}
        {alternarSilencio}
      />
    {/if}
  {/if}
</main>

<BotonSonido
  {silencio}
  alternar={alternarSilencio}
  tecla={!individual && $partida.fase !== "configuracion" ? "M" : undefined}
/>

{#if confetiPara(vista) > 0}
  <Confeti piezas={confetiPara(vista)} />
{/if}
