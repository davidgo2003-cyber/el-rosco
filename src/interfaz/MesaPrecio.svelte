<script lang="ts">
  // Sin pasarse en las dos ventanas: lo que hay que adivinar, quién ha contestado y, al destapar, las cifras
  import { conUnidad, type VistaPrecio } from "../compartido/precio";
  import Avatar from "./Avatar.svelte";
  import { contar } from "./texto";

  const { vista }: { vista: VistaPrecio } = $props();

  const LISTA = new Intl.ListFormat("es", { type: "conjunction" });
  const acabada = $derived(vista.fase === "fin");
  const destapado = $derived(vista.paso === "resultado" && !acabada);
  const ganadores = $derived(vista.ganadores ?? []);
  const corre = $derived(vista.fase === "jugando" && vista.paso === "pensando");
  const maximo = $derived(Math.max(1, ...vista.equipos.map((e) => e.puntos)));

  const titular = $derived.by(() => {
    if (acabada) {
      const nombres = ganadores.map((g) => vista.equipos[g]?.nombre ?? "");
      return nombres.length > 1 ? `¡Empate entre ${LISTA.format(nombres)}!` : `¡Gana ${nombres[0] ?? ""}!`;
    }
    if (vista.fase === "pausa") return "En pausa";
    return vista.objeto;
  });

  const resultado = $derived.by(() => {
    if (!destapado) return "";
    const ganan = vista.equipos.filter((e) => e.ganados > 0);
    if (ganan.length === 0) return "Nadie: todos se han pasado.";
    const clavado = ganan[0]!.ganados === 3;
    return `${clavado ? "¡Clavado! " : ""}${LISTA.format(ganan.map((e) => e.nombre))} +${ganan[0]!.ganados}`;
  });

  /** Lo que dijo cada uno: si se pasó, si gana o nada. */
  const estadoDe = (e: VistaPrecio["equipos"][number]) => {
    if (!destapado || e.apuesta === null) return undefined;
    if (e.ganados > 0) return "gana";
    return e.apuesta > (vista.precio ?? 0) ? "pasado" : "corto";
  };
</script>

<div class="precio subasta" data-paso={vista.paso} data-fase={vista.fase}>
  {#if !acabada}
    <header class="subasta__cabecera">
      <span>{vista.desempate ? "Desempate" : `Ronda ${vista.ronda + 1} de ${vista.rondas}`}</span>
      <strong class="subasta__tema">Sin pasarse</strong>
    </header>
  {/if}

  <div class="precio__centro">
    {#if !acabada}<span class="precio__categoria">{vista.categoria}</span>{/if}
    <h1 class="precio__objeto" aria-live="polite">{titular}</h1>
    {#if !acabada && vista.pista}<p class="precio__pista">{vista.pista}</p>{/if}
    {#if destapado && vista.precio !== null}
      <p class="precio__precio"><span>Son</span> <strong>{conUnidad(vista.precio, vista.unidad)}</strong></p>
      <p class="precio__resultado">{resultado}</p>
    {:else if acabada}
      <p class="precio__resultado">{contar(maximo, "punto")} tras {contar(vista.ronda + 1, "ronda")}.</p>
    {:else if corre}
      <p class="precio__reloj" data-aviso={vista.segundos <= 5}>{vista.segundos}</p>
    {/if}
  </div>

  <ul class="atriles" aria-label="Equipos">
    {#each vista.equipos as equipo, i (i)}
      <li
        class="atril"
        data-color={equipo.cara.color}
        data-luz={acabada ? (ganadores.includes(i) ? "gana" : undefined) : equipo.ganados > 0 ? "gana" : undefined}
        data-estado={equipo.juega || acabada ? "libre" : "ido"}
        style:--alto={Math.max(0, equipo.puntos) / maximo}
      >
        <span class="atril__cara"><Avatar cara={equipo.cara} /></span>
        <span class="atril__nombre">{equipo.nombre}</span>
        {#if !acabada && equipo.juega}
          <span class="precio__apuesta" data-estado={estadoDe(equipo)}>
            {#if destapado}{equipo.apuesta === null ? "—" : conUnidad(equipo.apuesta, vista.unidad)}{:else}{equipo.contesto ? "✓ Ya está" : "Pensando…"}{/if}
          </span>
        {/if}
        <span class="atril__pie">
          {#key equipo.puntos}<strong class="atril__puntos">{equipo.puntos}</strong>{/key}
        </span>
        {#if !equipo.juega && !acabada}<span class="atril__aviso">No juega</span>{/if}
      </li>
    {/each}
  </ul>
</div>
