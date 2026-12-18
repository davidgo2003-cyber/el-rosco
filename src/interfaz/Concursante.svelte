<script lang="ts">
  import { esMinijuego, type VistaPantalla } from "../compartido/minijuegos";
  import Campo from "./Campo.svelte";
  import { confetiPara } from "./celebracion";
  import Confeti from "./Confeti.svelte";
  import Esfera from "./Esfera.svelte";
  import MesaArbol from "./MesaArbol.svelte";
  import FinalUvas from "./FinalUvas.svelte";
  import Quien from "./Quien.svelte";
  import MesaMecha from "./MesaMecha.svelte";
  import MesaPulsadores from "./MesaPulsadores.svelte";
  import MesaSubasta from "./MesaSubasta.svelte";
  import MesaMimica from "./MesaMimica.svelte";
  import MesaDesactiva from "./MesaDesactiva.svelte";
  import MesaEnigma from "./MesaEnigma.svelte";
  import MesaAlturas from "./MesaAlturas.svelte";
  import MesaNoche from "./MesaNoche.svelte";
  import SalaMoviles from "./SalaMoviles.svelte";
  import Escenario from "./Escenario.svelte";
  import Repaso from "./Repaso.svelte";
  import Rosco from "./Rosco.svelte";
  import TableroDuelo from "./TableroDuelo.svelte";

  let vista = $state.raw<VistaPantalla | null>(null);
  window.concursante?.alRecibirVista((nueva) => (vista = nueva));

  $effect(() => {
    if (vista) document.documentElement.dataset.decorado = vista.decorado;
  });
</script>

<Escenario {vista} />

<main class="game game--concursante" class:game--duelo={vista && !esMinijuego(vista) && vista.duelo}>
  {#if vista === null || vista.fase === "configuracion"}
    <div class="espera">
      <h1 class="inicio__titulo">Sabelotodo</h1>
      <p class="espera__texto">Enseguida empezamos…</p>
    </div>
  {:else if esMinijuego(vista) && vista.minijuego === "mecha" && vista.partida}
    <MesaMecha partida={vista.partida} fase={vista.fase} />
  {:else if esMinijuego(vista) && vista.minijuego === "pulsadores" && vista.partida}
    <MesaPulsadores partida={vista.partida} fase={vista.fase} />
  {:else if esMinijuego(vista) && (vista.minijuego === "mecha" || vista.minijuego === "pulsadores")}
    <div class="sala-grande">
      <h1 class="inicio__titulo">{vista.minijuego === "mecha" ? "Mecha corta" : "Pulsadores"}</h1>
      {#if vista.sala}<SalaMoviles sala={vista.sala} />{/if}
    </div>
  {:else if esMinijuego(vista) && vista.minijuego === "noche"}
    <MesaNoche {vista} />
  {:else if esMinijuego(vista) && vista.minijuego === "alturas"}
    <MesaAlturas {vista} />
  {:else if esMinijuego(vista) && vista.minijuego === "enigma"}
    <MesaEnigma {vista} />
  {:else if esMinijuego(vista) && vista.minijuego === "desactiva"}
    <MesaDesactiva {vista} />
  {:else if esMinijuego(vista) && (vista.minijuego === "mimica" || vista.minijuego === "vetadas")}
    <MesaMimica {vista} />
  {:else if esMinijuego(vista) && vista.minijuego === "subasta"}
    <MesaSubasta {vista} />
  {:else if esMinijuego(vista) && vista.minijuego === "arbol"}
    <MesaArbol {vista} />
  {:else if esMinijuego(vista) && vista.minijuego === "campanadas"}
    <div class="campanadas" data-final={vista.fase === "fin"}>
      <Esfera {vista} enGrande />
      {#if vista.fase === "fin"}<FinalUvas {vista} compacto />{/if}
    </div>
  {:else if esMinijuego(vista)}
    <div class="espera"></div>
  {:else if vista.duelo}
    <TableroDuelo {vista} enGrande />
  {:else}
    <Quien jugador={vista} />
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
