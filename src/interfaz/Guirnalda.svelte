<script lang="ts">
  interface Props {
    /** Últimos segundos: las luces corren. */
    prisa: boolean;
    quieta: boolean;
  }
  const { prisa, quieta }: Props = $props();

  const BOMBILLAS = 48;
  const CENTRO = 120;
  /** Radio en unidades del dibujo: 200 es el ancho del rosco, así que queda por fuera de las letras. */
  const RADIO = 104;
  const GRUPOS = [0, 1, 2];

  const punto = (n: number, radio: number) => {
    const angulo = (n / BOMBILLAS) * Math.PI * 2;
    return [CENTRO + Math.sin(angulo) * radio, CENTRO - Math.cos(angulo) * radio].map((v) => v.toFixed(2)) as [string, string];
  };

  // El cable cuelga un poco entre una bombilla y la siguiente
  const cable =
    `M${punto(0, RADIO)}` + Array.from({ length: BOMBILLAS }, (_, i) => `Q${punto(i + 0.5, RADIO + 5)} ${punto(i + 1, RADIO)}`).join("");
  const deGrupo = (grupo: number) =>
    Array.from({ length: BOMBILLAS / 3 }, (_, i) => punto(i * 3 + grupo, RADIO + 1.4));
</script>

<svg class="guirnalda" viewBox="0 0 240 240" aria-hidden="true" data-prisa={prisa} data-quieta={quieta}>
  <path class="guirnalda__cable" d={cable} />
  {#each GRUPOS as grupo (grupo)}
    <g class="guirnalda__luces" style:--n={grupo}>
      {#each deGrupo(grupo) as [x, y] (x + y)}
        <circle class="guirnalda__brillo" cx={x} cy={y} r="4.6" />
        <circle cx={x} cy={y} r="1.5" />
      {/each}
    </g>
  {/each}
</svg>
