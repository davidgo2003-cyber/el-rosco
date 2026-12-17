<script lang="ts">
  import { pujaVista, type VistaSubasta } from "../compartido/subasta";
  import Avatar from "./Avatar.svelte";
  import { contar } from "./texto";

  interface Props {
    vista: VistaSubasta;
    /** Solo en la ventana del presentador: toda la lista, con las que ya se han dicho. */
    lista?: readonly { respuesta: string; dicha: boolean }[] | undefined;
    marcar?: ((respuesta: string) => void) | undefined;
  }
  const { vista, lista, marcar }: Props = $props();

  const LISTA = new Intl.ListFormat("es", { type: "conjunction" });
  const nombre = (sitio: number | null | undefined) => (sitio == null ? "" : (vista.jugadores[sitio]?.nombre ?? ""));

  const acabada = $derived(vista.fase === "fin");
  const ganadores = $derived(vista.ganadores ?? []);
  const puja = $derived(pujaVista(vista));
  const postor = $derived(puja ? vista.jugadores[puja.jugador]! : null);
  const corre = $derived(!acabada && vista.paso === "prueba");

  const maximo = $derived(Math.max(1, ...vista.jugadores.map((j) => j.puntos)));
  const alturaDe = (puntos: number) => Math.max(0, puntos) / maximo;

  function luzDe(sitio: number) {
    if (acabada) return ganadores.includes(sitio) ? "gana" : undefined;
    if (vista.ultima) return vista.ultima.jugador === sitio && vista.ultima.logrado ? "bien" : undefined;
    return puja?.jugador === sitio ? "responde" : undefined;
  }
  const fueraDe = (sitio: number) => !acabada && vista.empatados !== null && !vista.empatados.includes(sitio);

  const titular = $derived.by(() => {
    if (acabada) {
      if (ganadores.length > 1) return `¡Empate entre ${LISTA.format(ganadores.map(nombre))}!`;
      return `¡Gana ${nombre(ganadores[0])}!`;
    }
    if (vista.fase === "pausa") return "En pausa";
    if (vista.ultima) {
      const { jugador, puntos, logrado } = vista.ultima;
      return logrado
        ? `¡${nombre(jugador)} lo consigue! +${puntos}`
        : `${nombre(jugador)} no llega: ${contar(-puntos, "punto")} menos`;
    }
    if (vista.paso === "prueba" && puja) return `${nombre(puja.jugador)}: ${vista.dichas.length} de ${puja.cantidad}`;
    if (puja) return `${nombre(puja.jugador)} puja ${puja.cantidad}`;
    return `Abre la puja ${nombre(vista.abre)}`;
  });
</script>

<div class="subasta" data-paso={vista.paso} data-fase={vista.fase}>
  {#if !acabada}
    <header class="subasta__cabecera">
      <span>{vista.desempate ? "Desempate" : `Ronda ${vista.ronda + 1} de ${vista.rondas}`}</span>
      <strong class="subasta__tema">{vista.tema}</strong>
    </header>
  {/if}

  <div class="subasta__centro">
    <div class="martillo" data-color={postor?.cara.color} data-aviso={corre && vista.segundos <= 5}>
      <svg class="martillo__aro" viewBox="0 0 120 120" aria-hidden="true">
        <circle class="martillo__carril" cx="60" cy="60" r="55" />
        <circle
          class="martillo__tiempo"
          cx="60"
          cy="60"
          r="55"
          data-corre={corre}
          pathLength="100"
          stroke-dasharray="100"
          stroke-dashoffset={corre ? 100 - Math.min(100, (vista.segundos / vista.duracion) * 100) : 100}
        />
      </svg>
      <div class="martillo__placa">
        {#if acabada && ganadores[0] !== undefined}
          <span class="martillo__cara"><Avatar cara={vista.jugadores[ganadores[0]]!.cara} /></span>
        {:else if puja}
          {#key `${puja.jugador}-${puja.cantidad}-${vista.dichas.length}`}
            <strong class="martillo__cifra">
              {#if vista.paso === "pujando"}{puja.cantidad}{:else}{vista.dichas.length}<small>/{puja.cantidad}</small>{/if}
            </strong>
          {/key}
        {:else}
          <strong class="martillo__cifra martillo__cifra--vacia">?</strong>
        {/if}
      </div>
      {#if corre}<span class="martillo__chapa">{vista.segundos}</span>{/if}
    </div>

    <div class="subasta__texto">
      <h1 class="subasta__titular" aria-live="polite">{titular}</h1>
      {#if acabada}
        <p class="subasta__nota">{contar(maximo, "punto")} tras {contar(vista.ronda + 1, "ronda")}.</p>
      {:else if vista.paso === "pujando"}
        <p class="subasta__nota">
          {puja ? "¿Alguien da más?" : "¿Cuántas sois capaces de decir?"} Como mucho, {vista.maximo}.
        </p>
      {:else if vista.paso === "prueba"}
        <p class="subasta__nota">Di {puja ? contar(puja.cantidad, "respuesta") : ""} en voz alta antes de que se acabe el tiempo.</p>
      {/if}
      {#if vista.pujas.length > 0 && vista.paso === "pujando"}
        <ol class="pujas" aria-label="Pujas de la ronda">
          {#each vista.pujas as p, i (i)}
            <li class="pujas__puja" data-color={vista.jugadores[p.jugador]?.cara.color} data-manda={i === vista.pujas.length - 1}>
              <span class="pujas__cara"><Avatar cara={vista.jugadores[p.jugador]!.cara} /></span>
              {p.cantidad}
            </li>
          {/each}
        </ol>
      {/if}
    </div>
  </div>

  {#if lista && !acabada}
    <ul class="respuestas respuestas--lista" aria-label="Respuestas válidas">
      {#each lista as r (r.respuesta)}
        <li>
          <button
            class="respuestas__una"
            type="button"
            data-dicha={r.dicha}
            disabled={r.dicha || vista.paso !== "prueba" || vista.fase !== "jugando" || !marcar}
            onclick={() => marcar?.(r.respuesta)}
          >
            {r.respuesta}
          </button>
        </li>
      {/each}
    </ul>
  {:else if !acabada && (vista.dichas.length > 0 || vista.faltan)}
    <ul class="respuestas" aria-label="Respuestas">
      {#each vista.dichas as r (r)}<li class="respuestas__una" data-dicha="true">{r}</li>{/each}
      {#each vista.faltan ?? [] as r (r)}<li class="respuestas__una" data-falta="true">{r}</li>{/each}
    </ul>
  {/if}

  <ul class="atriles" aria-label="Jugadores">
    {#each vista.jugadores as jugador, i (i)}
      <li
        class="atril"
        data-color={jugador.cara.color}
        data-luz={luzDe(i)}
        data-estado={fueraDe(i) ? "ido" : "libre"}
        style:--alto={alturaDe(jugador.puntos)}
      >
        <span class="atril__cara"><Avatar cara={jugador.cara} /></span>
        <span class="atril__nombre">{jugador.nombre}</span>
        <span class="atril__pie">
          {#key jugador.puntos}<strong class="atril__puntos">{jugador.puntos}</strong>{/key}
        </span>
        {#if fueraDe(i)}<span class="atril__aviso">No juega</span>{/if}
      </li>
    {/each}
  </ul>
</div>
