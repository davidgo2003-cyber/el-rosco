<script lang="ts">
  import { enMano, type FaseMecha, type PartidaMecha } from "../compartido/mecha";
  import Avatar from "./Avatar.svelte";
  import Bomba from "./Bomba.svelte";
  import Vidas from "./Vidas.svelte";

  interface Props {
    partida: PartidaMecha;
    fase: FaseMecha;
    /** Solo en la ventana del presentador. */
    quitar?: (sitio: number) => void;
  }
  const { partida, fase, quitar }: Props = $props();

  const acabada = $derived(fase === "fin");
  const mano = $derived(acabada ? partida.ganador : enMano(partida));
  const explota = $derived(!acabada && partida.ultima?.tipo === "explosion" && partida.espera > 1);
  const nombre = (sitio: number | null) => (sitio === null ? "" : (partida.jugadores[sitio]?.nombre ?? ""));

  /** Sitio de cada uno alrededor de la mesa, de -1 a 1. Si son dos, uno a cada lado. */
  function sitioDe(i: number) {
    const total = partida.jugadores.length;
    const angulo = (i / total) * 2 * Math.PI - (total === 2 ? Math.PI : Math.PI / 2);
    return { x: Math.cos(angulo), y: Math.sin(angulo) };
  }
  const bomba = $derived(mano === null ? { x: 0, y: 0 } : sitioDe(mano));
</script>

<div class="mesa" data-fase={fase} data-muchos={partida.jugadores.length > 8}>
  <div class="mesa__corro">
    {#each partida.jugadores as jugador, i (i)}
      {@const { x, y } = sitioDe(i)}
      <div
        class="mesa__jugador"
        data-mano={i === mano}
        data-fuera={jugador.vidas === 0}
        style:--x={x}
        style:--y={y}
      >
        <span class="mesa__nombre">{#if jugador.cara}<Avatar cara={jugador.cara} />{/if}<span>{jugador.nombre}</span></span>
        {#if jugador.vidas === 0}
          <span class="mesa__estado">Fuera</span>
        {:else}
          <Vidas vidas={jugador.vidas} total={partida.vidas} />
          {#if !jugador.conectado}<span class="mesa__estado">sin conexión</span>{/if}
        {/if}
        {#if quitar && jugador.vidas > 0 && !acabada}
          <button type="button" aria-label="Quitar a {jugador.nombre}" onclick={() => quitar(i)}>×</button>
        {/if}
      </div>
    {/each}
    {#if acabada}
      <p class="mesa__gana">¡Gana {nombre(partida.ganador)}!</p>
    {:else}
      <div class="mesa__bomba" style:--x={bomba.x} style:--y={bomba.y}>
        <Bomba segundos={partida.segundos} duracion={partida.duracion} arde={partida.espera === 0 && fase === "jugando"} {explota} />
      </div>
    {/if}
  </div>

  <div class="mesa__texto" aria-live="polite">
    {#if fase === "pausa"}
      <p class="mesa__titular">En pausa</p>
    {:else if partida.ultima}
      {@const { tipo, jugador, respuesta, definicion } = partida.ultima}
      <p class="mesa__titular" data-tono={tipo}>
        {tipo === "acierto" ? `¡Bien, ${nombre(jugador)}!` : `¡Le ha explotado a ${nombre(jugador)}!`}
      </p>
      <p class="mesa__respuesta">Era <strong>{respuesta}</strong>: {definicion}</p>
    {:else if partida.pista}
      <p class="mesa__titular">
        {partida.pista.tipo === "empieza" ? "Empieza por" : "Contiene la"} {partida.pista.letra}
      </p>
      <p class="mesa__respuesta">
        {#if partida.intento}
          {nombre(partida.turno)}: «{partida.intento.texto}»… No es
        {:else}
          {nombre(partida.turno)} tiene la pregunta en su móvil
        {/if}
      </p>
    {:else if !acabada}
      <p class="mesa__titular">Empieza {nombre(partida.turno)}</p>
      <p class="mesa__respuesta">Mirad cada uno vuestro móvil</p>
    {/if}
  </div>
</div>
