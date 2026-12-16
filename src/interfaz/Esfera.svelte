<script lang="ts">
  import type { VistaCampanadas } from "../compartido/minijuegos";
  import { CAMPANADAS, contarUvas } from "../motor/campanadas";

  interface Props {
    vista: VistaCampanadas;
    /** En la pantalla del concursante, la letra va en el centro. */
    enGrande?: boolean;
  }
  const { vista, enGrande = false }: Props = $props();

  const CENTRO = 200;
  const RADIO = 143;

  // La primera uva va a la una y la última, a las doce
  const SITIOS = Array.from({ length: CAMPANADAS }, (_, i) => {
    const angulo = ((i + 1) * Math.PI) / 6;
    return { x: CENTRO + Math.sin(angulo) * RADIO, y: CENTRO - Math.cos(angulo) * RADIO };
  });

  const comidas = $derived(contarUvas(vista.uvas));
  const corre = $derived(vista.fase === "jugando" && !vista.espera);
  // El aro llega a la marca de cada segundo cuando ese segundo termina
  const queda = $derived(
    vista.fase === "fin" ? 0 : (corre ? vista.segundos - 1 : vista.segundos) / vista.duracion
  );
  const aviso = $derived(corre && vista.segundos <= 3);
  const cuartos = $derived(vista.espera && vista.actual === 0);
</script>

<div class="esfera" class:esfera--grande={enGrande} data-aviso={aviso}>
  <svg class="esfera__dibujo" viewBox="0 0 400 400" role="img" aria-label="{comidas} de {CAMPANADAS} uvas">
    <defs>
      <radialGradient id="uva-pendiente" cx="0.35" cy="0.3" r="0.8">
        <stop class="uva__claro" offset="0" />
        <stop class="uva__medio" offset="0.6" />
        <stop class="uva__oscuro" offset="1" />
      </radialGradient>
    </defs>

    {#if vista.espera}
      {#key vista.actual}<circle class="esfera__onda" cx={CENTRO} cy={CENTRO} r="186" />{/key}
    {/if}
    <circle class="esfera__caja" cx={CENTRO} cy={CENTRO} r="194" />
    <circle class="esfera__pista" cx={CENTRO} cy={CENTRO} r="186" />
    <circle
      class="esfera__tiempo"
      cx={CENTRO}
      cy={CENTRO}
      r="186"
      pathLength="100"
      transform="rotate(-90 {CENTRO} {CENTRO})"
      data-corre={corre}
      style:stroke-dashoffset={100 - queda * 100}
    />
    <circle class="esfera__centro" cx={CENTRO} cy={CENTRO} r="104" />

    <!-- La aguja señala la campanada en juego -->
    {#if vista.actual !== null}
      <path class="esfera__aguja" d="M200 84 l9 14 h-18 z" style:transform="rotate({(vista.actual + 1) * 30}deg)" />
    {/if}

    {#each vista.uvas as uva, i (i)}
      <g transform="translate({SITIOS[i]!.x} {SITIOS[i]!.y})">
        <g class="uva" data-estado={uva} data-actual={vista.actual === i}>
          <path class="uva__rabo" d="M0 -23 q2 -8 8 -10" />
          <ellipse class="uva__piel" rx="22" ry="24" />
          <ellipse class="uva__brillo" cx="-8" cy="-10" rx="5" ry="7" transform="rotate(25)" />
          {#if uva === "comida"}
            <path class="uva__marca" d="M-9 1 l6 7 l12 -14" />
          {:else if uva === "perdida"}
            <path class="uva__marca" d="M-7 -7 l14 14 M7 -7 l-14 14" />
          {:else}
            <text class="uva__numero" y="7">{i + 1}</text>
          {/if}
        </g>
      </g>
    {/each}
  </svg>

  <div class="esfera__texto">
    {#if vista.fase === "fin"}
      <p class="esfera__segundos">{comidas}</p>
      <p class="esfera__pie">{comidas === 1 ? "uva" : "uvas"}</p>
    {:else if enGrande && vista.pista && !cuartos}
      <p class="esfera__pie">{vista.pista.tipo === "empieza" ? "Empieza por" : "Contiene la"}</p>
      <p class="esfera__letra">{vista.pista.letra}</p>
      <p class="esfera__reloj">{vista.fase === "pausa" ? "En pausa" : vista.segundos}</p>
    {:else if enGrande}
      <p class="esfera__aviso">{cuartos ? "Suenan los cuartos…" : "Doce campanadas, doce uvas"}</p>
    {:else}
      <p class="esfera__segundos">{vista.segundos}</p>
      <p class="esfera__pie">{vista.fase === "pausa" ? "en pausa" : "segundos"}</p>
    {/if}
  </div>
</div>
