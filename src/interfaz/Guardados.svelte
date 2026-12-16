<script lang="ts">
  import type { Jugador } from "../datos/grupo";
  import Avatar from "./Avatar.svelte";

  interface Props {
    /** Jugadores y equipos que se pueden elegir con un clic. */
    guardados: readonly Jugador[];
    esElegido: (nombre: string) => boolean;
    pulsar: (nombre: string) => void;
  }
  const { guardados, esElegido, pulsar }: Props = $props();
</script>

{#if guardados.length > 0}
  <ul class="caras caras--fila" aria-label="Jugadores guardados">
    {#each guardados as j (j.id)}
      <li>
        <button
          class="cara cara--pequena"
          type="button"
          data-color={j.color}
          aria-pressed={esElegido(j.nombre)}
          onclick={() => pulsar(j.nombre)}
        >
          <Avatar cara={j} />
          <span>{j.nombre}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}
