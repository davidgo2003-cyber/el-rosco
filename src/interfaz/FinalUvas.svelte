<script lang="ts">
  import type { VistaCampanadas } from "../compartido/minijuegos";
  import { contarUvas } from "../motor/campanadas";
  import { contar } from "./texto";
  import { fraseFinal } from "./uvas";

  interface Props {
    vista: VistaCampanadas;
    /** Sin las definiciones, para que quepa todo en la tele. */
    compacto?: boolean;
  }
  const { vista, compacto = false }: Props = $props();

  const uvas = $derived(contarUvas(vista.uvas));
  const perdidas = $derived(vista.repaso ?? []);
</script>

<section class="uvas-final" aria-label="Resultado">
  <h2 class="uvas-final__titulo">{contar(uvas, "uva")} de {vista.uvas.length}</h2>
  <p class="uvas-final__frase">{fraseFinal(uvas)}</p>
  {#if perdidas.length > 0}
    <h3 class="repaso__titulo">Las que se han escapado</h3>
    <ul class="repaso__lista uvas-final__lista" class:uvas-final__lista--compacta={compacto}>
      {#each perdidas as { campanada, respuesta, definicion } (campanada)}
        <li class="repaso__item" data-tono="fallo">
          <span class="repaso__letra" aria-hidden="true">{campanada}</span>
          <div>
            <p class="repaso__respuesta">{respuesta}</p>
            {#if !compacto}<p class="repaso__definicion">{definicion}</p>{/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</section>
