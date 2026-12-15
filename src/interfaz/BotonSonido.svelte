<script lang="ts">
  interface Props {
    silencio: boolean;
    alternar: () => void;
    /** Tecla que hace lo mismo, si la hay en este momento. */
    tecla?: string | undefined;
  }
  const { silencio, alternar, tecla }: Props = $props();

  const nombre = $derived(silencio ? "Activar el sonido" : "Silenciar");
</script>

<button
  class="sonido"
  type="button"
  aria-label={nombre}
  title={tecla ? `${nombre} (${tecla})` : nombre}
  onmousedown={(evento) => evento.preventDefault()}
  onclick={alternar}
>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path class="sonido__relleno" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
    {#if silencio}
      <path d="m16 9.5 5 5m0-5-5 5" />
    {:else}
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
    {/if}
  </svg>
</button>
