<script lang="ts">
  import { esMinijuego, type VistaPantalla } from "../compartido/minijuegos";
  import { COLOR_FUTBOL, colorDeTematica, escenaDe, tensionDe } from "./ambiente";
  import { confetiPara } from "./celebracion";
  import Nieve from "./Nieve.svelte";
  import Paisaje from "./Paisaje.svelte";

  /** Sin partida, o con la cámara fija, la luz no cambia. */
  const { vista: recibida = null }: { vista?: VistaPantalla | null } = $props();

  // Los minijuegos no llevan suelo ni cambian la luz
  const vista = $derived(recibida && !esMinijuego(recibida) ? recibida : null);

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
  {#if recibida?.decorado === "navidad"}
    <Paisaje tenue={recibida.fase !== "configuracion"} />
  {/if}
  <div class="stage__floor">
    <div class="stage__suelo"></div>
    <div class="stage__horizonte"></div>
    <div class="stage__halo" data-late={tension > 0} data-quieto={vista?.fase === "pausa"}></div>
  </div>
  {#if recibida?.decorado === "navidad"}
    <Nieve fuerte={confetiPara(recibida) > 0} />
  {/if}
  <div class="stage__borde" data-aviso={tension === 1 && vista?.fase === "jugando"}></div>
</div>
