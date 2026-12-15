<script lang="ts">
  import { readable } from "svelte/store";
  import Controles from "./Controles.svelte";
  import Inicio from "./Inicio.svelte";
  import Escenario from "./Escenario.svelte";
  import Repaso from "./Repaso.svelte";
  import Rosco from "./Rosco.svelte";
  import type { Sesion } from "./sesion";

  const { sesion }: { sesion: Sesion } = $props();

  // La sesión no cambia mientras la app está abierta
  // svelte-ignore state_referenced_locally
  const { motor, preguntas, ajustes, tematicas } = sesion;
  const partida = readable(motor.obtenerEstado(), (avisar) => motor.suscribir(avisar));

  const pregunta = $derived($partida.actual === null ? null : ($preguntas[$partida.actual] ?? null));

  // Guarda de qué pregunta se está viendo la respuesta: al cambiar de letra se oculta sola
  let destapada = $state.raw<string | null>(null);
  const respuestaVisible = $derived(
    $partida.fase === "jugando" && pregunta !== null && destapada === pregunta.id
  );

  function verRespuesta(ver: boolean) {
    destapada = ver && $partida.fase === "jugando" && pregunta ? pregunta.id : null;
  }
</script>

<Escenario />

<main class="game">
  {#if $partida.fase === "configuracion"}
    <Inicio ajustes={$ajustes} {tematicas} jugar={sesion.prepararPartida} />
  {:else}
    <div class="tablero" data-final={$partida.fase === "fin"}>
      <Rosco partida={$partida} nombre={$ajustes.nombre} {pregunta} {respuestaVisible} />
      {#if $partida.fase === "fin"}
        <Repaso partida={$partida} preguntas={$preguntas} />
      {/if}
    </div>
    <Controles
      partida={$partida}
      enviar={motor.enviar}
      jugarOtraVez={() => sesion.prepararPartida()}
      {respuestaVisible}
      {verRespuesta}
    />
  {/if}
</main>
