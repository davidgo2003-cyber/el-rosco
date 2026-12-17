<script lang="ts">
  import type { VistaEnigma } from "../compartido/enigma";
  import Avatar from "./Avatar.svelte";
  import { contar } from "./texto";

  interface Props {
    vista: VistaEnigma;
  }
  const { vista }: Props = $props();

  const LISTA = new Intl.ListFormat("es", { type: "conjunction" });
  const NOMBRES = { reves: "Al revés", numeros: "Números", desordenada: "Desordenada", cesar: "Abecedario corrido", simbolos: "Símbolos" };
  const nombre = (sitio: number | null | undefined) => (sitio == null ? "" : (vista.equipos[sitio]?.nombre ?? ""));

  const acabada = $derived(vista.fase === "fin");
  const ganadores = $derived(vista.ganadores ?? []);
  const actua = $derived(vista.equipos[vista.enJuego]);
  const corre = $derived(!acabada && (vista.paso === "descifrando" || vista.paso === "rebote"));
  const acabado = $derived(vista.paso === "resuelto" || vista.paso === "fallado");
  const maximo = $derived(Math.max(1, ...vista.equipos.map((e) => e.puntos)));
  const alturaDe = (puntos: number) => Math.max(0, puntos) / maximo;
  const total = $derived(vista.paso === "rebote" ? 15 : vista.duracion);

  /** Lo que se ve debajo del mensaje: huecos, la primera y la última letra o la solución. */
  const huecos = $derived.by(() => {
    if (vista.solucion) return vista.solucion.split(" ").map((p) => [...p]);
    if (vista.patron) return vista.patron;
    return vista.largos.map((n) => Array.from({ length: n }, () => ""));
  });

  function luzDe(sitio: number) {
    if (acabada) return ganadores.includes(sitio) ? "gana" : undefined;
    if (vista.ultima) return vista.ultima.equipo === sitio ? "bien" : undefined;
    if (vista.paso === "rebote") return sitio === vista.enJuego ? undefined : "responde";
    return sitio === vista.enJuego ? "responde" : undefined;
  }

  const titular = $derived.by(() => {
    if (acabada) {
      if (vista.equipos.length === 1) return `${nombre(0)}: ${contar(vista.equipos[0]!.puntos, "punto")}`;
      if (ganadores.length > 1) return `¡Empate entre ${LISTA.format(ganadores.map(nombre))}!`;
      return `¡Gana ${nombre(ganadores[0])}!`;
    }
    if (vista.fase === "pausa") return "En pausa";
    switch (vista.paso) {
      case "preparado":
        return `Enigma para ${nombre(vista.enJuego)}`;
      case "descifrando":
        return `${nombre(vista.enJuego)} descifra`;
      case "rebote":
        return "¡Rebote! Los demás pueden robarlo";
      case "resuelto":
        return `¡${nombre(vista.ultima?.equipo)} lo descifra! +${vista.ultima?.puntos ?? 0}`;
      case "fallado":
        return "Nadie lo ha descifrado";
    }
  });
</script>

<div class="enigma subasta" data-paso={vista.paso} data-fase={vista.fase}>
  {#if !acabada}
    <header class="subasta__cabecera">
      <span>Enigma {vista.turno + 1} de {vista.turnos}</span>
      <strong class="subasta__tema">{NOMBRES[vista.tipo]}</strong>
    </header>
  {/if}

  <div class="subasta__centro">
    <div class="martillo" data-color={actua?.cara.color} data-aviso={corre && vista.segundos <= 5}>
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
          stroke-dashoffset={corre ? 100 - Math.min(100, (vista.segundos / total) * 100) : 100}
        />
      </svg>
      <div class="martillo__placa">
        {#if acabada && ganadores[0] !== undefined}
          <span class="martillo__cara"><Avatar cara={vista.equipos[ganadores[0]]!.cara} /></span>
        {:else if vista.paso === "preparado" && actua}
          <span class="martillo__cara"><Avatar cara={actua.cara} /></span>
        {:else}
          {#key vista.valor}
            <strong class="martillo__cifra">{vista.valor}<small>{vista.valor === 1 ? "pto" : "ptos"}</small></strong>
          {/key}
        {/if}
      </div>
      {#if corre}<span class="martillo__chapa">{vista.segundos}</span>{/if}
    </div>

    <div class="subasta__texto">
      <h1 class="subasta__titular" aria-live="polite">{titular}</h1>
      {#if !acabada}<p class="subasta__nota">{vista.clave}</p>{/if}
    </div>
  </div>

  {#if !acabada && vista.paso !== "preparado"}
    <div class="enigma__mensaje" data-tipo={vista.tipo} aria-label="Mensaje cifrado">
      {#each vista.cifrado as palabra, i (i)}
        <span class="enigma__palabra">
          {#each palabra as pieza, j (j)}<span class="enigma__pieza">{pieza}</span>{/each}
        </span>
      {/each}
    </div>

    {#if vista.leyenda}
      <ul class="enigma__leyenda" aria-label="Símbolos que ya se saben">
        {#each vista.leyenda as { simbolo, letra } (simbolo)}
          <li><span class="enigma__simbolo">{simbolo}</span> = {letra}</li>
        {/each}
      </ul>
    {/if}

    <div class="enigma__huecos" data-acabado={acabado} data-resuelto={vista.paso === "resuelto"} aria-label="Solución">
      {#each huecos as palabra, i (i)}
        <span class="enigma__palabra">
          {#each palabra as letra, j (j)}<span class="enigma__hueco">{letra}</span>{/each}
        </span>
      {/each}
    </div>

    {#if vista.definicion}
      <p class="enigma__definicion"><span>Pista:</span> {vista.definicion}</p>
    {/if}
  {/if}

  <ul class="atriles" aria-label="Equipos">
    {#each vista.equipos as equipo, i (i)}
      <li class="atril" data-color={equipo.cara.color} data-luz={luzDe(i)} data-estado="libre" style:--alto={alturaDe(equipo.puntos)}>
        <span class="atril__cara"><Avatar cara={equipo.cara} /></span>
        <span class="atril__nombre">{equipo.nombre}</span>
        <span class="atril__pie">
          {#key equipo.puntos}<strong class="atril__puntos">{equipo.puntos}</strong>{/key}
        </span>
      </li>
    {/each}
  </ul>
</div>
