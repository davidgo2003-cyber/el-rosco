<script lang="ts">
  import type { VistaPublica } from "../compartido/vista";
  import { contarLetras } from "../motor/partida";

  interface Props {
    vista: VistaPublica;
    /** Solo letra y respuesta, para que quepa todo sin desplazar la lista. */
    compacto?: boolean;
    titulo?: string;
  }
  const { vista, compacto = false, titulo = "Para repasar juntos" }: Props = $props();

  const total = $derived(contarLetras(vista.rosco));
  const porRepasar = $derived(vista.repaso ?? []);
</script>

<section class="repaso" aria-label="Resultado de la partida">
  <dl class="repaso__totales">
    <div class="repaso__total" data-tono="acierto"><dt>Aciertos</dt><dd>{total.acierto}</dd></div>
    <div class="repaso__total" data-tono="fallo"><dt>Fallos</dt><dd>{total.fallo}</dd></div>
    <div class="repaso__total" data-tono="pendiente"><dt>Sin contestar</dt><dd>{total.pendiente}</dd></div>
  </dl>

  {#if porRepasar.length > 0}
    <h2 class="repaso__titulo">{titulo}</h2>
    <ul class="repaso__lista" class:repaso__lista--compacta={compacto}>
      {#each porRepasar as { letra, estado, respuesta, definicion } (letra)}
        <li class="repaso__item" data-tono={estado}>
          <span class="repaso__letra" aria-hidden="true">{letra}</span>
          <div>
            <p class="repaso__respuesta">
              {respuesta}<span class="visually-hidden">
                ({estado === "fallo" ? "fallada" : "sin contestar"})</span>
            </p>
            {#if !compacto}<p class="repaso__definicion">{definicion}</p>{/if}
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <h2 class="repaso__titulo">¡Pleno! No queda nada que repasar.</h2>
  {/if}
</section>
