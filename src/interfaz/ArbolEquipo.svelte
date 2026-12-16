<script lang="ts">
  import { tick } from "svelte";
  import { bounceOut, quadIn } from "svelte/easing";
  import type { VistaArbol } from "../compartido/arbol";
  import Avatar from "./Avatar.svelte";
  import { movimientoReducido } from "./movimiento";
  import { contar } from "./texto";

  interface Props {
    equipo: VistaArbol["equipos"][number];
    /** Le toca contestar. */
    activo: boolean;
    /** "cerca": ya puede intentarla. "reto": se la está jugando. */
    estrella: "apagada" | "cerca" | "reto" | "ganada";
    gana: boolean;
    perdedor: boolean;
  }
  const { equipo, activo, estrella, gana, perdedor }: Props = $props();

  // Dónde cuelga cada adorno, de abajo arriba. Los que no caben van solo en el número
  const SITIOS = [
    [100, 192], [62, 188], [138, 188], [81, 162], [119, 162], [36, 194], [164, 194], [100, 134],
    [56, 157], [144, 157], [74, 127], [126, 127], [88, 100], [112, 102], [100, 74]
  ] as const;
  const colgados = $derived(SITIOS.slice(0, equipo.adornos));
  const PISOS = [
    "M100 36L134 92Q100 104 66 92Z",
    "M100 66L154 144Q100 160 46 144Z",
    "M100 110L180 204Q100 224 20 204Z"
  ].toReversed();
  const ESTRELLA = "M100 8L106.5 24L123 25L110 35.5L114.5 52L100 42.5L85.5 52L90 35.5L77 25L93.5 24Z";

  const dura = (ms: number) => (movimientoReducido() ? 0 : ms);
  /** El adorno cae desde arriba y rebota en su sitio. */
  const colgar = (_nodo: Element, { turno }: { turno: number }) => ({
    delay: dura(turno * 260),
    duration: dura(750),
    easing: bounceOut,
    css: (t: number) => `transform: translateY(${(t - 1) * 150}px); opacity: ${Math.min(1, t * 5)}`
  });
  const caer = (_nodo: Element, { turno }: { turno: number }) => ({
    delay: dura(turno * 120),
    duration: dura(700),
    easing: quadIn,
    css: (_t: number, u: number) => `transform: translateY(${u * 130}px) rotate(${u * 50}deg); opacity: ${1 - u * u}`
  });
  // Cuántos había, para que los nuevos caigan uno detrás de otro
  const antes = { adornos: 0 };
  $effect(() => {
    const { adornos } = equipo;
    void tick().then(() => (antes.adornos = adornos));
  });
</script>

<article
  class="arbol"
  data-color={equipo.cara.color}
  data-activo={activo}
  data-estrella={estrella}
  data-gana={gana}
  data-perdedor={perdedor}
>
  <svg class="arbol__dibujo" viewBox="0 0 200 246" aria-hidden="true">
    <ellipse class="arbol__sombra" cx="100" cy="236" rx="62" ry="8" />
    <path class="arbol__tronco" d="M90 200H110V234H90Z" />
    {#each PISOS as piso, i (piso)}
      <path class="arbol__rama" data-piso={i} d={piso} />
    {/each}
    {#each colgados as [x, y], i (i)}
      <g transform="translate({x} {y})">
        <g class="adorno" data-tono={i % 3} in:colgar={{ turno: Math.max(0, i - antes.adornos) }} out:caer={{ turno: i % 3 }}>
          <path class="adorno__gancho" d="M0 -11.5V-16" />
          <circle class="adorno__bola" r="11.5" />
          <path class="adorno__banda" d="M-11 2Q0 8 11 2" />
          <circle class="adorno__brillo" cx="-3.5" cy="-4" r="2.5" />
        </g>
      </g>
    {/each}
    <path class="arbol__estrella" d={ESTRELLA} />
  </svg>
  <p class="arbol__nombre"><Avatar cara={equipo.cara} /><span>{equipo.nombre}</span></p>
  <p class="arbol__cuenta">
    {#key equipo.adornos}<strong>{equipo.adornos}</strong>{/key}
    <span>{contar(equipo.adornos, "adorno").replace(/^\d+ /, "")}</span>
  </p>
</article>
