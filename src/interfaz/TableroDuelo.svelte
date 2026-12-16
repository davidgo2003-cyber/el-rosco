<script lang="ts">
  import { untrack } from "svelte";
  import { verDesde, type VistaPublica } from "../compartido/vista";
  import type { Turno } from "../motor/tipos";
  import Campo from "./Campo.svelte";
  import FinalDuelo from "./FinalDuelo.svelte";
  import type { Anotacion } from "./marcador";
  import { movimientoReducido } from "./movimiento";
  import Placa from "./Placa.svelte";
  import Rosco from "./Rosco.svelte";

  interface Props {
    vista: VistaPublica;
    definicion?: string | undefined;
    respuesta?: string | undefined;
    enGrande?: boolean;
    anotaciones?: readonly Anotacion[];
  }
  const { vista, definicion, respuesta, enGrande = false, anotaciones = [] }: Props = $props();

  /** Lo que tarda en irse un jugador, para que se vea cómo ha quedado su última jugada. */
  const ESPERA_MS = 1100;

  const turno = $derived(vista.duelo?.turno ?? 0);
  const cambio = $derived(vista.duelo?.cambio ?? false);

  // Al ceder el turno se sigue viendo un momento a quien acaba de jugar
  let anterior = $state<Turno>(untrack(() => turno));
  const visto = $derived(cambio ? anterior : turno);
  $effect(() => {
    const siguiente = turno;
    if (!cambio || movimientoReducido()) {
      anterior = siguiente;
      return;
    }
    const espera = setTimeout(() => (anterior = siguiente), ESPERA_MS);
    return () => clearTimeout(espera);
  });

  // La cámara pasa de un jugador a otro: el primero está a la izquierda y el segundo a la derecha
  let tablero = $state<HTMLElement>();
  let mostrado = untrack(() => visto);
  $effect(() => {
    if (visto === mostrado) return;
    mostrado = visto;
    if (movimientoReducido()) return;
    tablero?.animate(
      { translate: [visto === 0 ? "-45vw 0" : "45vw 0", "0 0"], opacity: [0, 1] },
      { duration: 650, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" }
    );
  });
</script>

{#if vista.duelo && vista.fase === "fin"}
  <FinalDuelo {vista} {anotaciones} compacto={enGrande} />
{:else if vista.duelo}
  <div class="placas">
    {#each vista.duelo.jugadores as jugador, n (n)}
      <Placa {jugador} formacion={vista.formacion} numero={n === 0 ? 0 : 1} activa={visto === n} />
    {/each}
  </div>
  <div class="tablero" bind:this={tablero}>
    {#if vista.formacion}
      <Campo
        vista={verDesde(vista, visto)}
        formacion={vista.formacion}
        {definicion}
        {respuesta}
        {enGrande}
        despedida={visto !== turno}
      />
    {:else}
      <Rosco vista={verDesde(vista, visto)} {definicion} {respuesta} {enGrande} despedida={visto !== turno} />
    {/if}
  </div>
{/if}
