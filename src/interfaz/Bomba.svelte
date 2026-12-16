<script lang="ts">
  interface Props {
    segundos: number;
    duracion: number;
    /** La mecha está encendida. */
    arde: boolean;
    explota: boolean;
  }
  const { segundos, duracion, arde, explota }: Props = $props();

  // Va un segundo por delante, porque tarda uno en llegar
  const queda = $derived(arde ? Math.max(0, segundos - 1) / duracion : 1);
</script>

<div
  class="bomba"
  data-arde={arde}
  data-apura={arde && segundos <= 5}
  data-explota={explota}
  style:--queda={queda}
  aria-hidden="true"
>
  <svg viewBox="0 0 200 220">
    <path class="bomba__mecha bomba__mecha--ceniza" pathLength="1" d="M134 74C140 36 168 18 188 44" />
    <path class="bomba__mecha" pathLength="1" d="M134 74C140 36 168 18 188 44" />
    <circle class="bomba__cuerpo" cx="94" cy="136" r="76" />
    <rect class="bomba__boca" x="112" y="66" width="44" height="24" rx="6" transform="rotate(38 134 78)" />
    <path class="bomba__brillo" d="M40 122A58 58 0 0 1 78 82" />
    <path class="bomba__chispa" d="M0-19L5-6L18-9L8 1L15 13L2 8L-7 18L-7 5L-19 1L-7-5L-10-17Z" />
  </svg>
  <span class="bomba__segundos">{segundos}</span>
  <svg class="bomba__estallido" viewBox="-100 -100 200 200">
    <path d="M0-98L20-48L66-74L52-24L98-4L54 18L76 66L26 48L4 98L-18 50L-66 72L-50 24L-98 6L-52-18L-72-66L-24-48Z" />
    <path d="M0-56L12-28L38-42L30-14L56-2L31 10L43 38L15 28L2 56L-10 28L-38 41L-29 14L-56 3L-30-10L-41-38L-14-28Z" />
  </svg>
</div>
