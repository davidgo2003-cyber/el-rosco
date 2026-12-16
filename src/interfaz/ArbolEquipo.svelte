<script lang="ts">
  import { tick } from "svelte";
  import { bounceOut } from "svelte/easing";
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
    /** Adornos que abren la estrella: con ellos están encendidas todas las luces. */
    meta: number;
    orden: number;
    reaccion: "bien" | "mal" | undefined;
  }
  const { equipo, activo, estrella, gana, perdedor, meta, orden, reaccion }: Props = $props();

  // Dónde cuelga cada adorno, de abajo arriba. Los que no caben van solo en el número
  const SITIOS = [
    [100, 192], [62, 188], [138, 188], [81, 162], [119, 162], [36, 194], [164, 194], [100, 134],
    [56, 157], [144, 157], [74, 127], [126, 127], [88, 100], [112, 102], [100, 74]
  ] as const;
  const colgados = $derived(SITIOS.slice(0, equipo.adornos));

  /** Un piso de ramas: lados curvos y el borde en ondas, más bajo por el centro. */
  function piso(cima: number, ancho: number, pie: number, ondas: number) {
    const punto = (i: number) => {
      const x = ancho - (i * 2 * ancho) / ondas;
      return [100 + x, pie + 12 * (1 - (x / ancho) ** 2)] as const;
    };
    const borde = Array.from({ length: ondas }, (_, i) => {
      const [x, y] = punto(i);
      const [x2, y2] = punto(i + 1);
      return `Q${(x + x2) / 2} ${(y + y2) / 2 + 9} ${x2} ${y2}`;
    }).join("");
    const medio = cima + (pie - cima) * 0.62;
    const lado = ancho * 0.42;
    return {
      forma: `M100 ${cima}Q${100 + lado} ${medio} ${100 + ancho} ${pie}${borde}Q${100 - lado} ${medio} 100 ${cima}Z`,
      sombra: `M100 ${cima}Q${100 + lado} ${medio} ${100 + ancho} ${pie}Q${100 + ancho * 0.6} ${pie + 14} ${100 + ancho * 0.3} ${pie + 12}Q${100 + ancho * 0.3} ${medio} 100 ${cima}Z`,
      nieve: `M${100 + ancho} ${pie}${borde}`,
      // La guirnalda cruza el piso a media altura
      luces: Array.from({ length: ondas }, (_, i) => {
        const t = (i + 0.5) / ondas;
        const y = cima + (pie - cima) * 0.66;
        return [100 + (t * 2 - 1) * ancho * 0.5, y + 22 * t * (1 - t) * 2 + (t - 0.5) * 8] as const;
      })
    };
  }
  const PISOS = [piso(108, 82, 202, 7), piso(66, 58, 143, 5), piso(34, 37, 92, 4)];
  const LUCES = PISOS.flatMap((p, i) => p.luces.map(([x, y]) => ({ x, y, piso: i })));
  const encendidas = $derived(gana ? LUCES.length : Math.round((Math.min(equipo.adornos, meta) / meta) * LUCES.length));
  const cable = (luces: (typeof PISOS)[number]["luces"]) => `M${luces.map(([x, y]) => `${x} ${y}`).join("L")}`;
  // Nieve que se cae al sacudirse: dónde empieza y hacia dónde va
  const COPOS = [[60, 140], [84, 96], [112, 92], [140, 142], [36, 200], [72, 208], [128, 208], [164, 200]] as const;
  const RAYOS = Array.from({ length: 10 }, (_, i) => `rotate(${i * 36} 100 31)`);
  const ESTRELLA = "M100 8L106.5 24L123 25L110 35.5L114.5 52L100 42.5L85.5 52L90 35.5L77 25L93.5 24Z";

  const dura = (ms: number) => (movimientoReducido() ? 0 : ms);
  /** El adorno cae desde arriba y rebota en su sitio. */
  const colgar = (_nodo: Element, { turno }: { turno: number }) => ({
    delay: dura(turno * 260),
    duration: dura(750),
    easing: bounceOut,
    css: (t: number) => `transform: translateY(${(t - 1) * 150}px); opacity: ${Math.min(1, t * 5)}`
  });
  /** Se suelta, bota en el suelo y rueda hacia un lado. */
  const caer = (_nodo: Element, { turno, y }: { turno: number; y: number }) => ({
    delay: dura(turno * 150),
    duration: dura(1300),
    css: (_t: number, u: number) => {
      const suelo = 226 - y;
      const bote = Math.max(0, (u - 0.4) / 0.6);
      const alto = u < 0.4 ? suelo * (u / 0.4) ** 2 : suelo - Math.abs(Math.sin(bote * Math.PI * 2)) * 34 * (1 - bote);
      const lado = (turno % 2 ? -1 : 1) * bote * 62;
      return `transform: translate(${lado}px, ${alto}px) rotate(${lado * 4}deg); opacity: ${Math.min(1, (1 - u) * 5)}`;
    }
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
  data-reaccion={reaccion}
  style:--orden={orden}
>
  <svg class="arbol__dibujo" viewBox="0 0 200 246" aria-hidden="true">
    <path class="arbol__foco" d="M78 -30H122L176 236H24Z" />
    {#if estrella === "ganada"}
      <g class="arbol__rayos">
        {#each RAYOS as giro (giro)}<path d="M91 31L100 -62L109 31Z" transform={giro} />{/each}
      </g>
    {/if}
    <ellipse class="arbol__sombra" cx="100" cy="236" rx="62" ry="8" />
    <g class="arbol__planta">
      <g class="arbol__copa">
        <path class="arbol__tronco" d="M90 196H110L113 234H87Z" />
        {#each PISOS as { forma, sombra, nieve, luces }, i (i)}
          <g class="arbol__piso" data-piso={i}>
            <path class="arbol__rama" d={forma} />
            <path class="arbol__sombreado" d={sombra} />
            <path class="arbol__nieve" d={nieve} />
            <path class="arbol__cable" d={cable(luces)} />
          </g>
        {/each}
        {#each [0, 1, 2] as grupo (grupo)}
          <g class="arbol__luces" data-grupo={grupo}>
            {#each LUCES as { x, y }, i (i)}
              {#if i % 3 === grupo}
                <circle class="arbol__luz" data-encendida={i < encendidas} cx={x} cy={y} r="2.6" />
              {/if}
            {/each}
          </g>
        {/each}
        {#each colgados as [x, y], i (i)}
          {@const turno = Math.max(0, i - antes.adornos)}
          <g transform="translate({x} {y})" style:--llega="{turno * 0.26 + 0.27}s">
            <g class="adorno" data-tono={i % 3} in:colgar={{ turno }} out:caer={{ turno: i % 3, y }}>
              <circle class="adorno__destello" r="11.5" />
              <g class="adorno__peso">
                <path class="adorno__gancho" d="M0 -11.5V-16" />
                <circle class="adorno__bola" r="11.5" />
                <path class="adorno__banda" d="M-11 2Q0 8 11 2" />
                <circle class="adorno__brillo" cx="-3.5" cy="-4" r="2.5" />
              </g>
            </g>
          </g>
        {/each}
        <path class="arbol__estrella" d={ESTRELLA} />
      </g>
      {#if reaccion}
        {#each COPOS as [x, y], i (i)}
          <circle class="arbol__copo" cx={x} cy={y} r={2 + (i % 3)} style:--lado="{(x - 100) / 4}px" style:--tarda="{i * 0.06}s" />
        {/each}
      {/if}
    </g>
  </svg>
  <p class="arbol__nombre"><Avatar cara={equipo.cara} /><span>{equipo.nombre}</span></p>
  <p class="arbol__cuenta">
    {#key equipo.adornos}<strong>{equipo.adornos}</strong>{/key}
    <span>{contar(equipo.adornos, "adorno").replace(/^\d+ /, "")}</span>
  </p>
</article>
