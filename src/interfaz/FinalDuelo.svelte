<script lang="ts">
  import { verDesde, type VistaPublica } from "../compartido/vista";
  import { contarLetras } from "../motor/partida";
  import type { Turno } from "../motor/tipos";
  import Avatar from "./Avatar.svelte";
  import type { Anotacion } from "./marcador";
  import Repaso from "./Repaso.svelte";

  interface Props {
    vista: VistaPublica;
    anotaciones?: readonly Anotacion[];
    /** Para la pantalla del concursante: solo letra y respuesta. */
    compacto?: boolean;
  }
  const { vista, anotaciones = [], compacto = false }: Props = $props();

  const JUGADORES: Turno[] = [0, 1];
  const ganador = $derived(vista.duelo?.ganador ?? null);
  const cuentas = $derived(JUGADORES.map((n) => contarLetras(verDesde(vista, n).rosco)));

  const titulo = $derived(
    ganador === "empate" || ganador === null ? "¡Empate!" : `¡Victoria de ${verDesde(vista, ganador).nombre}!`
  );
  const motivo = $derived.by(() => {
    const [a, b] = cuentas;
    if (!a || !b || ganador === "empate") return "Mismos aciertos, mismos fallos y mismo tiempo.";
    if (a.acierto !== b.acierto) return `${Math.max(a.acierto, b.acierto)} aciertos contra ${Math.min(a.acierto, b.acierto)}.`;
    return a.fallo !== b.fallo ? "Con los mismos aciertos, gana por tener menos fallos." : "Con los mismos aciertos y fallos, gana por tener más tiempo.";
  });
</script>

<div class="final">
  <header class="final__cabecera" aria-live="polite">
    <h1 class="final__titulo">{titulo}</h1>
    <p class="final__motivo">{motivo}</p>
  </header>

  {#each JUGADORES as n (n)}
    {@const suya = verDesde(vista, n)}
    <article class="final__jugador" data-jugador={n} data-gana={ganador === n} data-color={suya.cara?.color}>
      <h2 class="final__nombre">
        <span class="final__quien">{#if suya.cara}<Avatar cara={suya.cara} />{/if}{suya.nombre}</span>
        <span class="final__tiempo">{suya.segundos > 0 ? `le sobraron ${suya.segundos} s` : "sin tiempo"}</span>
      </h2>
      <Repaso vista={suya} {compacto} titulo="Para repasar" anotacion={anotaciones[n] ?? null} />
    </article>
  {/each}
</div>
