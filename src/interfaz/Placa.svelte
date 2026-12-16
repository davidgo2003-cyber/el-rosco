<script lang="ts">
  import type { LadoVista } from "../compartido/vista";
  import { contarLetras } from "../motor/partida";
  import type { Turno } from "../motor/tipos";

  /** Marcador pequeño de un jugador del duelo, con su rosco en miniatura. */
  const { jugador, numero, activa }: { jugador: LadoVista; numero: Turno; activa: boolean } = $props();

  const aciertos = $derived(contarLetras(jugador.rosco).acierto);
  const acabado = $derived(jugador.actual === null);
</script>

<div class="placa" data-jugador={numero} data-activa={activa}>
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
  <div class="placa__datos">
    <p class="placa__nombre">{jugador.nombre}<span class="visually-hidden">: {aciertos} aciertos,</span></p>
    <p class="placa__tiempo">{acabado ? "Ha acabado" : `${jugador.segundos} s`}</p>
  </div>
</div>
