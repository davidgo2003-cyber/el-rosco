<script lang="ts">
  import { contarLetras, segundosRestantes } from "../motor/partida";
  import type { EstadoLetra, EstadoPartida } from "../motor/tipos";

  const { partida }: { partida: EstadoPartida } = $props();

  const NOMBRES: Record<EstadoLetra, string> = {
    pendiente: "pendiente",
    acierto: "acertada",
    fallo: "fallada"
  };

  const paso = $derived(360 / partida.rosco.length);
  const letra = $derived(partida.actual === null ? null : partida.rosco[partida.actual]?.letra);
  // En la Fase 1 el tipo de pista lo dará cada pregunta
  const pista = $derived(letra === "Ñ" ? "Contiene la Ñ" : letra ? `Empieza por ${letra}` : "");
</script>

<section class="rosco" aria-label="Rosco de letras">
  <ol class="rosco__letters">
    {#each partida.rosco as casilla, i (casilla.letra)}
      <li class="letter" style:--angle="{i * paso}deg">
        <span
          class="letter__disc"
          style:--i={i}
          data-estado={casilla.estado}
          aria-current={i === partida.actual ? "true" : undefined}
        >
          {casilla.letra}
          <span class="visually-hidden">, {NOMBRES[casilla.estado]}</span>
        </span>
      </li>
    {/each}
  </ol>

  <div class="rosco__center" aria-live="polite">
    <p class="clue__hint">{pista}</p>
    <p class="clue__text">Aquí aparecerá la definición de cada letra.</p>
  </div>

  <div class="counter counter--time">
    <span class="counter__value">{segundosRestantes(partida)}</span>
    <span class="counter__label">segundos</span>
  </div>
  <div class="counter counter--hits">
    <span class="counter__value">{contarLetras(partida).acierto}</span>
    <span class="counter__label">aciertos</span>
  </div>
</section>
