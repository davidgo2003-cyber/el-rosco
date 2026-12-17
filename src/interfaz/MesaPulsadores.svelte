<script lang="ts">
  import type { FasePulsadores, PartidaPulsadores } from "../compartido/pulsadores";
  import Avatar from "./Avatar.svelte";
  import { contar } from "./texto";

  interface Props {
    partida: PartidaPulsadores;
    fase: FasePulsadores;
    /** Solo en la ventana del presentador. */
    secreto?: { definicion: string; respuesta: string } | undefined;
    /** La tecla de cada jugador, si no juegan con móviles. */
    teclas?: readonly string[] | undefined;
    quitar?: ((sitio: number) => void) | undefined;
  }
  const { partida, fase, secreto, teclas, quitar }: Props = $props();

  const LISTA = new Intl.ListFormat("es", { type: "conjunction" });
  const nombre = (sitio: number | null) => (sitio === null ? "" : (partida.jugadores[sitio]?.nombre ?? ""));

  const acabada = $derived(fase === "fin");
  const ganadores = $derived(partida.ganadores ?? []);
  const corre = $derived(!acabada && (partida.paso === "abierto" || partida.paso === "responde"));
  // En el resultado se queda quien la ha acertado, y al final quien gana
  const sitioProtagonista = $derived(
    (acabada ? ganadores[0] : partida.paso === "responde" ? partida.quien : partida.ultima?.jugador) ?? null
  );
  const protagonista = $derived(sitioProtagonista === null ? null : partida.jugadores[sitioProtagonista]!);

  const maximo = $derived(Math.max(1, ...partida.jugadores.map((j) => j.puntos)));
  /** Cada atril sube con los puntos. */
  const alturaDe = (puntos: number) => Math.max(0, puntos) / maximo;

  function luzDe(sitio: number) {
    if (acabada) return ganadores.includes(sitio) ? "gana" : undefined;
    if (partida.ultima) return partida.ultima.jugador === sitio ? "bien" : undefined;
    return partida.quien === sitio ? "responde" : undefined;
  }

  const titular = $derived.by(() => {
    if (acabada) {
      if (ganadores.length > 1) return `¡Empate entre ${LISTA.format(ganadores.map(nombre))}!`;
      return `¡Gana ${nombre(ganadores[0] ?? null)}!`;
    }
    if (fase === "pausa") return "En pausa";
    if (partida.paso === "leyendo") return partida.desempate ? "¡Desempate!" : "Atención…";
    if (partida.paso === "abierto") return partida.rebote ? "¡Rebote! ¿Quién la sabe?" : "¡Pulsad!";
    if (partida.paso === "responde") return `¡${nombre(partida.quien)}!`;
    if (!partida.ultima) return "";
    return partida.ultima.jugador === null
      ? "Nadie se la lleva"
      : `¡${contar(partida.ultima.puntos, "punto")} para ${nombre(partida.ultima.jugador)}!`;
  });
</script>

<div class="pulsadores" data-paso={partida.paso} data-fase={fase} data-muchos={partida.jugadores.length > 5}>
  {#if !acabada}
    <header class="pulsadores__cabecera">
      <span>{partida.desempate ? "Desempate" : `Pregunta ${partida.numero + 1} de ${partida.total}`}</span>
      <strong class="pulsadores__valor">
        {#if partida.desempate}
          Quien acierta, gana
        {:else}
          {partida.numero === partida.total - 1 ? "La última, doble: " : "Vale "}{contar(partida.valor, "punto")}
        {/if}
      </strong>
    </header>
  {/if}

  <div class="pulsadores__centro">
    <div class="pulsador" data-color={protagonista?.cara.color} data-aviso={corre && partida.segundos <= 3}>
      <svg class="pulsador__aro" viewBox="0 0 120 120" aria-hidden="true">
        <circle class="pulsador__carril" cx="60" cy="60" r="55" />
        <circle
          class="pulsador__tiempo"
          cx="60"
          cy="60"
          r="55"
          data-corre={corre}
          pathLength="100"
          stroke-dasharray="100"
          stroke-dashoffset={corre ? 100 - Math.min(100, (partida.segundos / partida.duracion) * 100) : 100}
        />
      </svg>
      <div class="pulsador__boton">
        {#if protagonista}
          {#key sitioProtagonista}<span class="pulsador__cara"><Avatar cara={protagonista.cara} /></span>{/key}
        {:else if partida.paso === "abierto"}
          <span class="pulsador__segundos">{partida.segundos}</span>
        {/if}
      </div>
      {#if partida.paso === "responde" && !acabada}<span class="pulsador__chapa">{partida.segundos}</span>{/if}
    </div>

    <div class="pulsadores__texto">
      <h1 class="pulsadores__titular" aria-live="polite">{titular}</h1>
      {#if secreto}
        <p class="pulsadores__pregunta">{secreto.definicion}</p>
        <p class="clue__answer pulsadores__secreto"><span class="visually-hidden">Respuesta:</span>{secreto.respuesta}</p>
      {:else if acabada}
        <p class="pulsadores__pregunta">{contar(maximo, "punto")} en {contar(partida.numero + 1, "pregunta")}.</p>
      {:else if partida.ultima}
        <p class="pulsadores__respuesta">{partida.ultima.respuesta}</p>
        <p class="pulsadores__pregunta">{partida.ultima.definicion}</p>
      {:else if partida.paso === "leyendo"}
        <p class="pulsadores__pregunta">Quien pulsa antes de tiempo espera dos segundos.</p>
      {:else if partida.paso === "responde"}
        <p class="pulsadores__pregunta">Responde en voz alta.</p>
      {/if}
    </div>
  </div>

  <ul class="atriles" aria-label="Jugadores">
    {#each partida.jugadores as jugador, i (i)}
      <li
        class="atril"
        data-color={jugador.cara.color}
        data-luz={luzDe(i)}
        data-estado={acabada ? "libre" : jugador.estado}
        style:--alto={alturaDe(jugador.puntos)}
      >
        <span class="atril__cara"><Avatar cara={jugador.cara} /></span>
        <span class="atril__nombre">{jugador.nombre}</span>
        <span class="atril__pie">
          {#key jugador.puntos}<strong class="atril__puntos">{jugador.puntos}</strong>{/key}
          {#if teclas?.[i]}<kbd class="atril__tecla">{teclas[i]}</kbd>{/if}
        </span>
        {#if !acabada && jugador.estado !== "libre"}
          <span class="atril__aviso">
            {jugador.estado === "ido" ? "Se ha ido" : jugador.estado === "castigado" ? "Se ha adelantado" : partida.desempate ? "No juega" : "Ha fallado"}
          </span>
        {:else if !jugador.conectado}
          <span class="atril__aviso">Sin conexión</span>
        {/if}
        {#if quitar && !acabada && jugador.estado !== "ido"}
          <button class="atril__quitar" type="button" aria-label="Quitar a {jugador.nombre}" onclick={() => quitar(i)}>×</button>
        {/if}
      </li>
    {/each}
  </ul>
</div>
