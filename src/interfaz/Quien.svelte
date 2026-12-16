<script lang="ts">
  import type { LadoVista } from "../compartido/vista";
  import Avatar from "./Avatar.svelte";

  /** Quién juega, en una esquina. Solo si está guardado: si no, basta con su nombre en el tablero. */
  const { jugador }: { jugador: Pick<LadoVista, "nombre" | "cara"> } = $props();
</script>

{#if jugador.cara}
  <p class="quien" data-color={jugador.cara.color}>
    <Avatar cara={jugador.cara} />
    {jugador.nombre}
  </p>
{/if}
