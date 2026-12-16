<script lang="ts">
  /* Paisaje nevado del decorado de Navidad: abetos, cabaña, los Reyes a contraluz y Papá Noel por el cielo. */
  interface Props {
    /** Durante la partida se queda atrás y sin trineo, para no distraer. */
    tenue?: boolean;
  }
  const { tenue = false }: Props = $props();

  // [x, pie, alto]. Los de los lados, grandes; el centro queda libre para el juego
  const LEJOS = [
    [250, 742, 92], [318, 752, 120], [560, 748, 84], [612, 744, 104], [676, 742, 76],
    [1010, 704, 78], [1056, 697, 100], [1470, 712, 96], [1524, 720, 124]
  ] as const;
  const CERCA = [
    [20, 880, 400], [150, 900, 300], [262, 905, 190], [1350, 905, 180], [1462, 900, 290], [1590, 880, 410]
  ] as const;

  const PISOS = [0, 1, 2, 3];
  /** Cada piso es un triángulo, más ancho cuanto más abajo, con la nieve en la parte de arriba. */
  function piso(n: number) {
    const arriba = n * 0.2;
    const abajo = arriba + 0.34;
    const medio = 0.12 + n * 0.065;
    return {
      rama: `M0 ${arriba} L${medio} ${abajo} Q0 ${abajo + 0.05} ${-medio} ${abajo} Z`,
      nieve: `M0 ${arriba} L${medio * 0.72} ${arriba + 0.245} Q${medio * 0.45} ${arriba + 0.2} ${medio * 0.28} ${arriba + 0.27} Q${medio * 0.05} ${arriba + 0.19} ${-medio * 0.22} ${arriba + 0.25} Q${-medio * 0.42} ${arriba + 0.19} ${-medio * 0.72} ${arriba + 0.245} Z`
    };
  }
  const REYES = [1182, 1282, 1382];
  const RENOS = [196, 262, 328];
</script>

{#snippet abeto(x: number, pie: number, alto: number, clase: string)}
  <g class={clase} transform="translate({x} {pie - alto}) scale({alto})">
    <rect class="paisaje__tronco" x="-0.025" y="0.9" width="0.05" height="0.12" />
    {#each PISOS.toReversed() as n (n)}
      <path class="paisaje__rama" d={piso(n).rama} />
      <path class="paisaje__copo" d={piso(n).nieve} />
    {/each}
  </g>
{/snippet}

<div class="paisaje" data-tenue={tenue}>
  <svg class="paisaje__dibujo" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
    <defs>
      <radialGradient id="paisaje-luna">
        <stop class="paisaje__luz" offset="0.3" stop-opacity="0.5" />
        <stop class="paisaje__luz" offset="1" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="paisaje-suelo" x2="0" y2="1">
        <stop class="paisaje__suelo-alto" offset="0" />
        <stop class="paisaje__suelo-bajo" offset="1" />
      </linearGradient>
    </defs>

    <circle cx="1290" cy="586" r="320" fill="url(#paisaje-luna)" />
    <circle class="paisaje__luna" cx="1290" cy="586" r="116" />

    <!-- Estrella que siguen los Reyes -->
    <path class="paisaje__estrella" d="M1462 372 l5 21 l21 5 l-21 5 l-5 21 l-5 -21 l-21 -5 l21 -5 z" />

    <path class="paisaje__monte" d="M0 690 L170 500 L300 610 L430 470 L640 690 L760 650 L900 700 L1120 720 V900 H0 Z" />
    <path
      class="paisaje__cumbre"
      d="M170 500 L222 544 L196 540 L178 562 L156 538 L126 549 Z M430 470 L486 526 L456 518 L434 546 L408 520 L380 528 Z"
    />

    <path class="paisaje__loma" d="M0 760 C260 700 520 770 800 728 C1010 690 1180 650 1330 668 C1450 684 1540 712 1600 720 V900 H0 Z" />
    {#each LEJOS as [x, pie, alto] (x)}{@render abeto(x, pie, alto, "paisaje__abeto paisaje__abeto--lejos")}{/each}

    <!-- Melchor, Gaspar y Baltasar, hacia la estrella -->
    {#each REYES as x, i (x)}
      <g class="paisaje__rey" transform="translate({x} {[568, 566, 571][i]}) scale(0.92) translate(-60 0)">
        <path
          d="M14 52 C16 40 26 38 34 38 C40 22 52 18 58 36 C68 38 76 40 82 44 C90 48 94 40 96 28 C97 20 102 15 110 16 L120 20 C122 23 119 26 114 26 L107 27 C105 40 102 56 88 60 L84 62 L86 106 H80 L77 66 H70 L72 106 H66 L63 66 C52 68 40 68 32 65 L30 84 L33 106 H27 L24 84 V64 L20 80 L21 106 H15 L14 80 C12 70 12 60 14 52 Z"
        />
        <path class="paisaje__cola" d="M14 52 q-7 8 -4 22" />
        <path d="M34 44 L44 6 Q52 -3 60 6 L72 46 Q53 54 34 44 Z" />
        <circle cx="52" cy="-5" r="7" />
        <path class="paisaje__oro" d="M44 -9 V-20 L49 -14 L52 -22 L56 -14 L60 -20 V-9 Z" />
        <rect class="paisaje__oro" x="64" y="18" width="10" height="9" rx="2" />
      </g>
    {/each}

    <!-- Cabaña con la luz encendida -->
    <g transform="translate(408 690)">
      <path class="paisaje__humo" d="M78 -22 q-9 -14 2 -26 q10 -12 -1 -28" />
      <rect class="paisaje__pared" x="8" y="30" width="96" height="52" />
      <rect class="paisaje__pared" x="72" y="-14" width="14" height="30" />
      <path class="paisaje__tejado" d="M-4 36 L56 -8 L116 36 L108 42 Q96 34 84 42 Q70 35 56 42 Q42 34 28 42 Q14 35 4 42 Z" />
      <rect class="paisaje__ventana" x="22" y="50" width="20" height="18" rx="2" />
      <rect class="paisaje__ventana" x="70" y="50" width="20" height="18" rx="2" />
    </g>

    <path fill="url(#paisaje-suelo)" d="M0 812 C240 752 470 836 800 800 C1120 764 1360 820 1600 776 V900 H0 Z" />
    {#each CERCA as [x, pie, alto] (x)}{@render abeto(x, pie, alto, "paisaje__abeto")}{/each}
  </svg>

  {#if !tenue}
    <div class="paisaje__vuelo">
      <svg class="paisaje__trineo" viewBox="0 0 400 130">
        <path class="paisaje__rienda" d="M128 62 Q230 40 372 48" />
        {#each RENOS as x (x)}
          <g class="paisaje__reno" transform="translate({x} 40)">
            <path class="paisaje__pata" d="M16 26 L4 42 M20 28 L12 46 M42 26 L54 40 M38 28 L46 45" />
            <path d="M10 20 Q12 12 26 14 L40 14 L50 2 Q53 -3 59 0 L67 5 Q68 10 61 10 L56 10 L49 25 Q44 31 30 30 Q12 31 10 20 Z" />
            <path class="paisaje__cuerno" d="M53 0 Q46 -8 49 -17 M49 -8 L42 -12 M56 -1 Q57 -10 63 -15 M58 -8 L65 -7" />
          </g>
        {/each}
        <g transform="translate(20 22)">
          <path class="paisaje__saco" d="M8 44 Q-4 12 20 10 Q46 10 42 46 Z" />
          <path class="paisaje__traje" d="M44 54 Q40 22 62 20 Q84 22 82 54 Z" />
          <path class="paisaje__traje" d="M72 30 L98 38 L96 46 L72 42 Z" />
          <circle class="paisaje__cara" cx="64" cy="12" r="9" />
          <path class="paisaje__barba" d="M55 12 Q56 28 66 28 Q76 26 73 12 Q64 18 55 12 Z" />
          <path class="paisaje__traje" d="M54 8 Q54 -8 66 -8 Q60 -2 74 8 Z" />
          <path class="paisaje__barba" d="M52 6 H76 V11 H52 Z" />
          <circle class="paisaje__barba" cx="67" cy="-8" r="4" />
          <path class="paisaje__caja" d="M0 40 H88 Q98 40 102 28 Q112 30 106 44 Q98 70 74 70 H22 Q2 70 0 40 Z" />
          <path class="paisaje__patin" d="M8 84 H100 Q116 84 116 70 M26 70 V84 M78 70 V84" />
        </g>
      </svg>
    </div>
  {/if}
</div>
