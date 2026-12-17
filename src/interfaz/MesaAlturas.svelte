<script lang="ts">
  import type { VistaAlturas } from "../compartido/alturas";
  import Avatar from "./Avatar.svelte";
  import { contar } from "./texto";

  interface Props {
    vista: VistaAlturas;
    /** Solo en la ventana del presentador: elegir una carta tocándola. */
    elegir?: ((carta: number) => void) | undefined;
  }
  const { vista, elegir }: Props = $props();

  const LISTA = new Intl.ListFormat("es", { type: "conjunction" });
  const NOMBRES = ["Fácil", "Medio", "Difícil", "Muy difícil", "Extremo"];
  const nombre = (sitio: number | null | undefined) => (sitio == null ? "" : (vista.equipos[sitio]?.nombre ?? ""));

  const acabada = $derived(vista.fase === "fin");
  const ganadores = $derived(vista.ganadores ?? []);
  const actua = $derived(vista.equipos[vista.enJuego]);
  const corre = $derived(!acabada && (vista.paso === "respondiendo" || vista.paso === "robo"));
  const maximo = $derived(Math.max(1, ...vista.equipos.map((e) => e.puntos)));
  const alturaDe = (puntos: number) => Math.max(0, puntos) / maximo;
  const sePuedeElegir = $derived(!!elegir && vista.fase === "jugando" && vista.paso === "eligiendo");

  function luzDe(sitio: number) {
    if (acabada) return ganadores.includes(sitio) ? "gana" : undefined;
    if (vista.ultima) return vista.ultima.equipo === sitio ? "bien" : undefined;
    if (vista.paso === "robo") return sitio === vista.enJuego ? undefined : "responde";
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
      case "eligiendo":
        return `${nombre(vista.enJuego)} elige carta`;
      case "respondiendo":
        return `${nombre(vista.enJuego)} contesta`;
      case "robo":
        return "¡Rebote! Los demás pueden robarla";
      case "resultado":
        return vista.ultima ? `¡${nombre(vista.ultima.equipo)} se la lleva! +${vista.ultima.puntos}` : "Nadie se la lleva";
    }
  });
</script>

<div class="alturas subasta" data-paso={vista.paso} data-fase={vista.fase}>
  {#if !acabada}
    <header class="subasta__cabecera">
      <span>Turno {vista.turno + 1} de {vista.turnos}</span>
      <strong class="subasta__tema">{titular}</strong>
    </header>
  {:else}
    <h1 class="subasta__titular alturas__final">{titular}</h1>
  {/if}

  <div class="alturas__tablero" aria-label="Tablero">
    {#each vista.categorias as categoria, c (c)}
      <div class="alturas__columna">
        <span class="alturas__categoria">{categoria}</span>
        {#each { length: 5 }, a (a)}
          {@const n = c * 5 + a}
          {@const duena = vista.cartas[n] ?? null}
          {@const ganada = duena !== null && duena >= 0 ? vista.equipos[duena] : undefined}
          <button
            class="alturas__carta"
            type="button"
            data-altura={a + 1}
            data-estado={ganada ? "ganada" : duena === -1 ? "perdida" : vista.carta === n ? "actual" : "libre"}
            data-color={ganada?.cara.color}
            disabled={!sePuedeElegir || duena !== null}
            aria-label="{categoria}, {NOMBRES[a]}: {a + 1} {a === 0 ? 'punto' : 'puntos'}"
            onclick={() => elegir?.(n)}
          >
            {#if ganada}<span class="alturas__dueno"><Avatar cara={ganada.cara} /></span>{:else}{a + 1}{/if}
          </button>
        {/each}
      </div>
    {/each}
  </div>

  {#if !acabada && vista.carta !== null && vista.pregunta}
    <div class="alturas__pregunta" data-paso={vista.paso}>
      <div class="martillo martillo--mini" data-color={actua?.cara.color} data-aviso={corre && vista.segundos <= 5}>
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
          <strong class="martillo__cifra">{corre ? vista.segundos : vista.valor}</strong>
        </div>
      </div>
      <div class="alturas__texto">
        <span class="alturas__etiqueta">
          {vista.categorias[Math.floor(vista.carta / 5)]} · {NOMBRES[vista.carta % 5]} · vale {contar(vista.valor, "punto")}
        </span>
        <p class="alturas__enunciado">{vista.pregunta}</p>
        {#if vista.respuesta}<strong class="alturas__respuesta" data-bien={vista.ultima !== null}>{vista.respuesta}</strong>{/if}
      </div>
    </div>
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
