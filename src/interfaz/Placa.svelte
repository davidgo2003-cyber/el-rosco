<script lang="ts">
  import Avatar from "./Avatar.svelte";
  import type { LadoVista } from "../compartido/vista";
  import { FORMACIONES, type Formacion } from "../datos/formaciones";
  import { contarLetras } from "../motor/partida";
  import type { Turno } from "../motor/tipos";

  /** Marcador pequeño de un jugador del duelo, con su rosco o su once en miniatura. */
  interface Props {
    jugador: LadoVista;
    numero: Turno;
    activa: boolean;
    formacion?: Formacion | null;
  }
  const { jugador, numero, activa, formacion = null }: Props = $props();

  const aciertos = $derived(contarLetras(jugador.rosco).acierto);
  const acabado = $derived(jugador.actual === null);
</script>

<div class="placa" data-jugador={numero} data-activa={activa} data-color={jugador.cara?.color}>
  {#if formacion}
    <span class="placa__aciertos" aria-hidden="true">{aciertos}</span>
    <div class="placa__once" aria-hidden="true">
      {#each FORMACIONES[formacion] as { posicion, x, y }, i (posicion)}
        <span
          class="placa__punto"
          data-estado={jugador.rosco[i]?.estado}
          data-actual={i === jugador.actual}
          style:left="{50 + x * 46}%"
          style:bottom="{y * 100}%"
        ></span>
      {/each}
    </div>
  {:else}
    <div class="placa__rosco" aria-hidden="true">
      {#each jugador.rosco as casilla, i (casilla.letra)}
        <span
          class="placa__punto"
          data-estado={casilla.estado}
          data-actual={i === jugador.actual}
          style:--a="{(i * 360) / jugador.rosco.length}deg"
        ></span>
      {/each}
      <span class="placa__aciertos">{aciertos}</span>
    </div>
  {/if}
  <div class="placa__datos">
    <p class="placa__nombre">
      {#if jugador.cara}<Avatar cara={jugador.cara} />{/if}{jugador.nombre}<span class="visually-hidden">: {aciertos} aciertos,</span>
    </p>
    <p class="placa__tiempo">{acabado ? "Ha acabado" : `${jugador.segundos} s`}</p>
  </div>
</div>
