<script lang="ts">
  /* La bomba de «Desactiva la Bomba»: una caja con su reloj y los cables que hay que cortar, de izquierda a derecha. */
  interface Props {
    cables: number;
    cortados: number;
    segundos: number;
    /** Cómo está la bomba: corriendo, parada, desactivada o explotada. */
    paso: "preparada" | "desactivando" | "desactivada" | "explotada";
    ultima: "acierto" | "fallo" | null;
    /** Cambia con cada respuesta, para repetir la animación. */
    jugada: number;
  }
  const { cables, cortados, segundos, paso, ultima, jugada }: Props = $props();

  /** Colores de los cables: ninguno es el verde, el rojo ni el dorado de las jugadas. */
  const COLORES = ["celeste", "violeta", "naranja", "azul", "rosa", "turquesa", "gris", "marron", "celeste"];
  const ANCHO = 400;
  const ARRIBA = 150;
  const ABAJO = 262;
  const CORTE = 204;

  const xDe = (i: number) => 80 + ((ANCHO - 160) * (i + 0.5)) / cables;
  /** Cada cable baja con una curva distinta, como si colgara. */
  const curva = (i: number, desde: number, hasta: number) => {
    const x = xDe(i);
    const vaiven = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 4);
    const t = (y: number) => (y - ARRIBA) / (ABAJO - ARRIBA);
    const xEn = (y: number) => x + vaiven * Math.sin(Math.PI * t(y));
    return `M ${xEn(desde)} ${desde} Q ${x + vaiven * 1.2} ${(desde + hasta) / 2} ${xEn(hasta)} ${hasta}`;
  };

  const reloj = $derived(`${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`);
  const alarma = $derived(paso === "desactivando" && segundos <= 10);
</script>

<div class="bomba-cables" data-paso={paso} data-alarma={alarma}>
  {#key paso === "explotada" ? "boom" : jugada}
    <svg
      class="bomba-cables__dibujo"
      data-ultima={paso === "explotada" ? "explota" : ultima}
      viewBox="0 0 {ANCHO} 290"
      role="img"
      aria-label="Bomba con {cables} cables, {cortados} cortados"
    >
      <!-- La caja y su pantalla -->
      <rect class="bomba-cables__caja" x="60" y="18" width="280" height="132" rx="22" />
      <rect class="bomba-cables__pantalla" x="98" y="40" width="204" height="74" rx="10" />
      <text class="bomba-cables__reloj" x="200" y="80" text-anchor="middle" dominant-baseline="central">
        {paso === "desactivada" ? "OK" : paso === "explotada" ? "0:00" : reloj}
      </text>
      <circle class="bomba-cables__piloto" cx="320" cy="38" r="7" />
      <circle class="bomba-cables__tornillo" cx="78" cy="134" r="5" />
      <circle class="bomba-cables__tornillo" cx="322" cy="134" r="5" />

      <!-- Los cables -->
      {#each { length: cables }, i (i)}
        {@const cortado = i < cortados}
        <g
          class="bomba-cables__cable"
          data-color={COLORES[i % COLORES.length]}
          data-cortado={cortado}
          data-siguiente={!cortado && i === cortados && paso === "desactivando"}
        >
          {#if cortado}
            <path d={curva(i, ARRIBA, CORTE - 9)} />
            <path d={curva(i, CORTE + 9, ABAJO)} />
            {#if i === cortados - 1 && ultima === "acierto"}
              <circle class="bomba-cables__chispa" cx={xDe(i)} cy={CORTE} r="14" />
            {/if}
          {:else}
            <path d={curva(i, ARRIBA, ABAJO)} />
          {/if}
        </g>
      {/each}
      <rect class="bomba-cables__borne" x="66" y={ABAJO - 4} width="268" height="22" rx="8" />
    </svg>
  {/key}
  {#if paso === "explotada"}<div class="bomba-cables__boom" aria-hidden="true"></div>{/if}
</div>
