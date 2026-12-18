<script lang="ts">
  import type { VistaMimica } from "../compartido/mimica";
  import Avatar from "./Avatar.svelte";
  import { contar } from "./texto";

  interface Props {
    vista: VistaMimica;
  }
  const { vista }: Props = $props();

  const LISTA = new Intl.ListFormat("es", { type: "conjunction" });
  const nombre = (sitio: number | null | undefined) => (sitio == null ? "" : (vista.equipos[sitio]?.nombre ?? ""));

  const acabada = $derived(vista.fase === "fin");
  const ganadores = $derived(vista.ganadores ?? []);
  const actua = $derived(vista.equipos[vista.enJuego]);
  const corre = $derived(!acabada && vista.paso === "actuando");

  const vetadas = $derived(vista.minijuego === "vetadas");
  const castigo = $derived(vista.castigos > 0 ? ` y ${contar(vista.castigos, "vetada")}` : "");

  const maximo = $derived(Math.max(1, ...vista.equipos.map((e) => e.puntos)));
  const alturaDe = (puntos: number) => Math.max(0, puntos) / maximo;

  function luzDe(sitio: number) {
    if (acabada) return ganadores.includes(sitio) ? "gana" : undefined;
    return sitio === vista.enJuego ? "responde" : undefined;
  }
  const fueraDe = (sitio: number) => !acabada && vista.empatados !== null && !vista.empatados.includes(sitio);

  const titular = $derived.by(() => {
    if (acabada) {
      if (ganadores.length > 1) return `¡Empate entre ${LISTA.format(ganadores.map(nombre))}!`;
      return `¡Gana ${nombre(ganadores[0])}!`;
    }
    if (vista.fase === "pausa") return "En pausa";
    if (vista.paso === "preparado") return `Le toca a ${nombre(vista.enJuego)}`;
    if (vista.paso === "actuando") return vista.categoria;
    return `${nombre(vista.enJuego)}: ${contar(vista.aciertos.length, "acierto")}${castigo}`;
  });

  const nota = $derived.by(() => {
    if (acabada) return `${contar(maximo, "punto")} tras ${contar(vista.turno + 1, "turno")}.`;
    if (vista.paso === "preparado") {
      return vetadas
        ? "Quien explica mira la tarjeta en el panel del presentador. ¡Sin decir las palabras vetadas!"
        : "Quien representa mira la palabra en el panel del presentador. ¡Sin hablar!";
    }
    if (vista.paso === "actuando") return "Categoría";
    return vista.aciertos.length === 0 ? "Esta vez no ha salido ninguna." : "";
  });
</script>

<div class="mimica subasta" data-paso={vista.paso} data-fase={vista.fase}>
  {#if !acabada}
    <header class="subasta__cabecera">
      <span>{vista.desempate ? "Desempate" : `Turno ${vista.turno + 1} de ${vista.turnos}`}</span>
      <strong class="subasta__tema">{vetadas ? "Palabras vetadas" : "Mímica Contrarreloj"}</strong>
    </header>
  {/if}

  <div class="subasta__centro">
    <div class="martillo" data-color={actua?.cara.color} data-aviso={corre && vista.segundos <= 10}>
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
          <span class="martillo__cara"><Avatar cara={vista.equipos[ganadores[0]]!.cara} /></span>
        {:else if vista.paso === "preparado" && actua}
          <span class="martillo__cara"><Avatar cara={actua.cara} /></span>
        {:else}
          {#key vista.aciertos.length - vista.castigos}
            <strong class="martillo__cifra">{vista.aciertos.length - vista.castigos}</strong>
          {/key}
        {/if}
      </div>
      {#if corre}<span class="martillo__chapa">{vista.segundos}</span>{/if}
    </div>

    <div class="subasta__texto">
      {#if vista.paso === "actuando" && !acabada && vista.fase !== "pausa"}<p class="subasta__nota">{nota}</p>{/if}
      <h1 class="subasta__titular mimica__titular" data-paso={vista.paso} aria-live="polite">{titular}</h1>
      {#if nota && (vista.paso !== "actuando" || acabada)}<p class="subasta__nota">{nota}</p>{/if}
    </div>
  </div>

  {#if !acabada && (vista.aciertos.length > 0 || vista.pasadas?.length || vista.vetadas?.length || vista.enElAire)}
    <ul class="respuestas" aria-label="Palabras del turno">
      {#each vista.aciertos as p, i (i)}<li class="respuestas__una" data-dicha="true">{p}</li>{/each}
      {#each vista.pasadas ?? [] as p, i (i)}<li class="respuestas__una" data-falta="true">{p}</li>{/each}
      {#each vista.vetadas ?? [] as p, i (i)}<li class="respuestas__una" data-falta="true">{p} <small>(vetada, −1)</small></li>{/each}
      {#if vista.enElAire}<li class="respuestas__una mimica__aire" data-falta="true">{vista.enElAire} <small>(sin acabar)</small></li>{/if}
    </ul>
  {/if}

  <ul class="atriles" aria-label="Equipos">
    {#each vista.equipos as equipo, i (i)}
      <li
        class="atril"
        data-color={equipo.cara.color}
        data-luz={luzDe(i)}
        data-estado={fueraDe(i) ? "ido" : "libre"}
        style:--alto={alturaDe(equipo.puntos)}
      >
        <span class="atril__cara"><Avatar cara={equipo.cara} /></span>
        <span class="atril__nombre">{equipo.nombre}</span>
        <span class="atril__pie">
          {#key equipo.puntos}<strong class="atril__puntos">{equipo.puntos}</strong>{/key}
        </span>
        {#if fueraDe(i)}<span class="atril__aviso">No juega</span>{/if}
      </li>
    {/each}
  </ul>
</div>
