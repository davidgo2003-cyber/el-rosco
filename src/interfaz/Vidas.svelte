<script lang="ts">
  const { vidas, total }: { vidas: number; total: number } = $props();
</script>

<span class="vidas" role="img" aria-label="{vidas} {vidas === 1 ? 'vida' : 'vidas'} de {total}">
  {#each { length: total }, i (i)}
    <svg viewBox="0 0 24 22" data-llena={i < vidas}>
      <path d="M12 20.5C4 14.5 1.5 10.8 1.5 7.2A5.2 5.2 0 0 1 12 5.2 5.2 5.2 0 0 1 22.5 7.2C22.5 10.8 20 14.5 12 20.5Z" />
    </svg>
  {/each}
</span>
