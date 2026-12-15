<script lang="ts">
  import type { Pregunta } from "../datos/pregunta";
  import { contarLetras } from "../motor/partida";
  import type { EstadoPartida } from "../motor/tipos";

  const { partida, preguntas }: { partida: EstadoPartida; preguntas: readonly Pregunta[] } = $props();

  const total = $derived(contarLetras(partida));
  const porRepasar = $derived(
    preguntas
      .map((pregunta, i) => ({ pregunta, estado: partida.rosco[i]?.estado }))
      .filter(({ estado }) => estado !== "acierto")
  );
</script>

<section class="repaso" aria-label="Resultado de la partida">
  <dl class="repaso__totales">
    <div class="repaso__total" data-tono="acierto"><dt>Aciertos</dt><dd>{total.acierto}</dd></div>
    <div class="repaso__total" data-tono="fallo"><dt>Fallos</dt><dd>{total.fallo}</dd></div>
    <div class="repaso__total" data-tono="pendiente"><dt>Sin contestar</dt><dd>{total.pendiente}</dd></div>
  </dl>

  {#if porRepasar.length > 0}
    <h2 class="repaso__titulo">Para repasar juntos</h2>
    <ul class="repaso__lista">
      {#each porRepasar as { pregunta, estado } (pregunta.id)}
        <li class="repaso__item" data-tono={estado}>
          <span class="repaso__letra" aria-hidden="true">{pregunta.letra}</span>
          <div>
            <p class="repaso__respuesta">
              {pregunta.respuesta}<span class="visually-hidden">
                ({estado === "fallo" ? "fallada" : "sin contestar"})</span>
            </p>
            <p class="repaso__definicion">{pregunta.definicion}</p>
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <h2 class="repaso__titulo">¡Pleno! No queda nada que repasar.</h2>
  {/if}
</section>
