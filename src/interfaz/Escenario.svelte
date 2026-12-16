<script lang="ts">
  import type { VistaPublica } from "../compartido/vista";
  import { COLOR_FUTBOL, colorDeTematica, escenaDe, tensionDe } from "./ambiente";
  import { confetiPara } from "./celebracion";
  import Nieve from "./Nieve.svelte";

  /** Sin partida, o con la cámara fija, la luz no cambia. */
  const { vista = null }: { vista?: VistaPublica | null } = $props();

  const viva = $derived(vista !== null && vista.fase !== "configuracion" && vista.camara !== "fija");
  const tension = $derived(viva && vista ? tensionDe(vista) : 0);

  const escena = $derived(escenaDe(vista));
  $effect(() => {
    document.documentElement.dataset.escena = escena;
  });
</script>

<!-- Fondo de plató: rayos de luz, halo y, durante la partida, el suelo -->
<div
  class="stage"
  aria-hidden="true"
  data-viva={viva}
  style:--tema={viva && vista ? (vista.formacion ? COLOR_FUTBOL : colorDeTematica(vista.tematica)) : undefined}
  style:--tension={tension}
>
  <div class="stage__rays"></div>
  <div class="stage__glow"></div>
  <div class="stage__vineta"></div>
  <div class="stage__floor">
    <div class="stage__suelo"></div>
    <div class="stage__horizonte"></div>
    <div class="stage__halo" data-late={tension > 0} data-quieto={vista?.fase === "pausa"}></div>
  </div>
  {#if vista?.decorado === "navidad"}
    <Nieve fuerte={confetiPara(vista) > 0} />
  {/if}
  <div class="stage__borde" data-aviso={tension === 1 && vista?.fase === "jugando"}></div>
</div>
