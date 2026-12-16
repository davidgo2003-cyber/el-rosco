<script lang="ts">
  import type { VistaArbol } from "../compartido/arbol";
  import { COSTE_ESTRELLA, PREMIOS, puedeIrPorLaEstrella, ROBO_MS, type Reto } from "../motor/arbol";
  import ArbolEquipo from "./ArbolEquipo.svelte";
  import { contar } from "./texto";

  interface Props {
    vista: VistaArbol;
    /** Solo en la ventana del presentador. */
    secreto?: { definicion: string; respuesta: string } | undefined;
    elegir?: (reto: Reto) => void;
    marcar?: (opcion: number) => void;
  }
  const { vista, secreto, elegir, marcar }: Props = $props();

  const RETOS: { reto: Reto; nombre: string; detalle: string }[] = [
    { reto: "opciones", nombre: "Tres opciones", detalle: "Solo hay que elegir" },
    { reto: "definicion", nombre: "Pregunta", detalle: "Sin ninguna ayuda" },
    { reto: "letras", nombre: "Letra a letra", detalle: "Difícil, con pistas que restan" },
    { reto: "estrella", nombre: "¡A por la estrella!", detalle: "" }
  ];
  const LISTA = new Intl.ListFormat("es", { type: "conjunction" });
  const NOMBRES = Object.fromEntries(RETOS.map((r) => [r.reto, r.nombre])) as Record<Reto, string>;

  const nombre = (equipo: number) => vista.equipos[equipo]?.nombre ?? "";
  const acabada = $derived(vista.fase === "fin");
  const enPregunta = $derived(!acabada && (vista.paso === "responde" || vista.paso === "robo"));
  const conEstrella = $derived(
    puedeIrPorLaEstrella({ adornos: vista.equipos.map((e) => e.adornos), turno: vista.turno, meta: vista.meta })
  );
  const faltan = $derived(vista.meta - (vista.equipos[vista.turno]?.adornos ?? 0));
  const total = $derived(vista.paso === "robo" ? ROBO_MS / 1000 : vista.duracion);
  const ganada = $derived(acabada && vista.reto === "estrella" && vista.ultima?.acierto === true);

  function estrellaDe(i: number) {
    if (ganada && vista.ganadores?.includes(i)) return "ganada";
    if (acabada) return "apagada";
    if (enPregunta && vista.reto === "estrella" && i === vista.quien) return "reto";
    return vista.equipos[i]!.adornos >= vista.meta ? "cerca" : "apagada";
  }

  /** Cómo se mueve el árbol por la última jugada. */
  function reaccionDe(i: number) {
    if (acabada || vista.fase === "pausa") return undefined;
    if (vista.paso === "robo") return i === vista.turno ? "mal" : undefined;
    if (vista.paso !== "resultado" || vista.ultima?.equipo !== i) return undefined;
    return vista.ultima.acierto ? "bien" : "mal";
  }

  const titular = $derived.by(() => {
    if (acabada) {
      const ganadores = vista.ganadores ?? [];
      if (ganadores.length > 1) return `¡Empate entre ${LISTA.format(ganadores.map(nombre))}!`;
      return ganada ? `¡La estrella es de ${nombre(ganadores[0]!)}!` : `¡Victoria de ${nombre(ganadores[0]!)}!`;
    }
    if (vista.fase === "listo") return `Empieza ${nombre(vista.turno)}`;
    if (vista.fase === "pausa") return "En pausa";
    if (vista.paso === "eligiendo") return `Turno de ${nombre(vista.turno)}`;
    if (vista.paso === "robo") return `¡Puede robar ${nombre(vista.quien)}!`;
    if (vista.reto === "estrella" && enPregunta) return `${nombre(vista.quien)}: ¡a por la estrella!`;
    if (vista.paso === "responde") return `${vista.reto ? NOMBRES[vista.reto] : ""} para ${nombre(vista.quien)}`;
    const ultima = vista.ultima;
    if (!ultima) return "";
    if (ultima.acierto) return `¡${contar(ultima.adornos, "adorno")} para ${nombre(ultima.equipo)}!`;
    return ultima.adornos < 0 ? `${nombre(ultima.equipo)}: ${COSTE_ESTRELLA} adornos menos` : "Nadie la ha acertado";
  });
</script>

{#snippet premio(cuantos: number)}
  <span class="premio">
    {#each { length: cuantos }, i (i)}<span class="premio__bola"></span>{/each}
    <span class="visually-hidden">{contar(cuantos, "adorno")}</span>
  </span>
{/snippet}

<div class="bosque" data-equipos={vista.equipos.length} data-fase={vista.fase} data-estrella={enPregunta && vista.reto === "estrella"}>
  <div class="bosque__fila">
    {#each vista.equipos as equipo, i (i)}
      <ArbolEquipo
        {equipo}
        activo={!acabada && i === vista.quien}
        estrella={estrellaDe(i)}
        gana={acabada && (vista.ganadores?.includes(i) ?? false)}
        perdedor={acabada && !vista.ganadores?.includes(i)}
        meta={vista.meta}
        orden={i}
        reaccion={reaccionDe(i)}
      />
    {/each}
  </div>

  <div class="bosque__panel" data-tono={vista.paso === "resultado" && !acabada ? (vista.ultima?.acierto ? "acierto" : "fallo") : undefined}>
    <header class="bosque__cabecera">
      <h1 class="bosque__titular" aria-live="polite">{titular}</h1>
      {#if enPregunta}
        {#if vista.reto === "estrella"}
          <span class="bosque__apuesta">Todo o {contar(COSTE_ESTRELLA, "adorno")} menos</span>
        {:else}
          {@render premio(vista.valor)}
        {/if}
      {:else if !acabada && vista.fase !== "listo"}
        <span class="bosque__ronda">Ronda {vista.ronda} de {vista.rondas}</span>
      {/if}
    </header>

    {#if vista.fase === "listo"}
      <p class="bosque__texto">
        Con {vista.meta} adornos se puede ir a por la estrella. Quien la acierta, gana.
      </p>
    {:else if acabada}
      <p class="bosque__texto">
        {#if vista.ultima && ganada}
          Era <strong>{vista.ultima.respuesta}</strong>: {vista.ultima.definicion}
        {:else}
          Se han acabado las rondas y cuentan los adornos.
        {/if}
      </p>
    {:else if vista.paso === "eligiendo"}
      <div class="retos">
        {#each RETOS as { reto, nombre, detalle }, i (reto)}
          {@const abierto = reto !== "estrella" || conEstrella}
          <button
            class="reto"
            class:reto--estrella={reto === "estrella"}
            type="button"
            disabled={!abierto}
            tabindex={elegir ? 0 : -1}
            onclick={() => elegir?.(reto)}
          >
            {#if elegir}<kbd class="reto__tecla">{i + 1}</kbd>{/if}
            <strong class="reto__nombre">{nombre}</strong>
            {#if reto === "estrella"}
              <span class="reto__detalle">
                {abierto ? `Si falla, pierde ${COSTE_ESTRELLA} adornos` : `${faltan === 1 ? "Falta" : "Faltan"} ${contar(faltan, "adorno")}`}
              </span>
            {:else}
              {@render premio(PREMIOS[reto])}
              <span class="reto__detalle">{detalle}</span>
            {/if}
          </button>
        {/each}
      </div>
    {:else if enPregunta}
      {#if secreto}
        <p class="bosque__definicion">{secreto.definicion}</p>
      {:else if vista.reto === "definicion" || vista.reto === "estrella"}
        <p class="bosque__escucha">Escuchad bien la pregunta…</p>
      {/if}
      <!-- El presentador tiene la respuesta al lado de las letras, para no ocupar más alto -->
      <div class="bosque__ayudas">
        {#if vista.opciones}
          <div class="alternativas">
            {#each vista.opciones as opcion, i (i)}
              <button
                class="alternativa"
                type="button"
                tabindex={marcar ? 0 : -1}
                data-buena={secreto?.respuesta === opcion}
                data-fallada={vista.descartada === i}
                disabled={vista.descartada === i}
                onclick={() => marcar?.(i)}
              >
                <span class="alternativa__numero">{i + 1}</span>{opcion}
              </button>
            {/each}
          </div>
        {:else if vista.tapada}
          <p class="tapada" aria-label="Respuesta con letras tapadas">
            {#each vista.tapada.split(" ") as palabra, p (p)}
              <span class="tapada__palabra">
                {#each palabra as letra, i (i)}
                  <span class="tapada__letra" data-vista={letra !== "_"}>{letra === "_" ? "" : letra}</span>
                {/each}
              </span>
            {/each}
          </p>
        {/if}
        {#if secreto && !vista.opciones}
          <p class="clue__answer bosque__secreto"><span class="visually-hidden">Respuesta:</span>{secreto.respuesta}</p>
        {/if}
      </div>
      <div class="cuenta" data-aviso={!vista.espera && vista.segundos <= 5}>
        <span class="cuenta__barra"><span style:scale="{Math.min(1, vista.segundos / total)} 1"></span></span>
        <strong class="cuenta__segundos">{vista.segundos}</strong>
      </div>
    {:else if vista.ultima}
      <p class="bosque__respuesta">{vista.ultima.respuesta}</p>
      <p class="bosque__texto">{vista.ultima.definicion}</p>
    {/if}
  </div>
</div>
