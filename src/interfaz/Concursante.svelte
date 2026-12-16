<script lang="ts">
  import type { VistaPublica } from "../compartido/vista";
  import Campo from "./Campo.svelte";
  import { confetiPara } from "./celebracion";
  import Confeti from "./Confeti.svelte";
  import Escenario from "./Escenario.svelte";
  import Repaso from "./Repaso.svelte";
  import Rosco from "./Rosco.svelte";
  import TableroDuelo from "./TableroDuelo.svelte";

  let vista = $state.raw<VistaPublica | null>(null);
  window.concursante?.alRecibirVista((nueva) => (vista = nueva));

  $effect(() => {
    if (vista) document.documentElement.dataset.decorado = vista.decorado;
  });
</script>

<Escenario {vista} />

<main class="game game--concursante" class:game--duelo={vista?.duelo}>
  {#if vista === null || vista.fase === "configuracion"}
    <div class="espera">
      <h1 class="inicio__titulo">El Rosco</h1>
      <p class="espera__texto">Enseguida empezamos…</p>
    </div>
  {:else if vista.duelo}
    <TableroDuelo {vista} enGrande />
  {:else}
    <div class="tablero" data-final={vista.fase === "fin"}>
      {#if vista.formacion}
        <Campo {vista} formacion={vista.formacion} enGrande />
      {:else}
        <Rosco {vista} enGrande />
      {/if}
      {#if vista.repaso}
        <Repaso {vista} compacto />
      {/if}
    </div>
  {/if}
</main>

{#if vista && confetiPara(vista) > 0}
  <Confeti piezas={confetiPara(vista)} decorado={vista.decorado} />
{/if}
