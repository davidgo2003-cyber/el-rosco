<script lang="ts">
  import { untrack } from "svelte";
  import type { EstadoPantalla } from "../compartido/puente";
  import { letrasCubiertas, TEMATICA_GENERAL, type Nivel } from "../datos/banco";
  import { LETRAS } from "../datos/letras";
  import type { Pregunta } from "../datos/pregunta";
  import type { Ajustes, Modo } from "./sesion";
  import { conMayuscula } from "./texto";

  interface Props {
    ajustes: Ajustes;
    tematicas: readonly string[];
    banco: readonly Pregunta[];
    jugar: (ajustes: Ajustes) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    crearConIA: () => void;
  }
  const { ajustes, tematicas, banco, jugar, pantalla, alternarPantalla, crearConIA }: Props = $props();

  const MODOS: { valor: Modo; texto: string; detalle: string }[] = [
    { valor: "familiar", texto: "Familiar", detalle: "Alguien lee y controla" },
    { valor: "individual", texto: "Individual", detalle: "Lees y escribes tú" }
  ];

  const NIVELES: { valor: Nivel; texto: string }[] = [
    { valor: "facil", texto: "Fácil" },
    { valor: "mezclado", texto: "Mezclado" },
    { valor: "dificil", texto: "Difícil" }
  ];

  // Copia de trabajo: los ajustes solo cambian al pulsar Jugar
  const elegidos = $state(
    untrack(() => ({
      ...ajustes,
      // La temática puede haberse quedado sin preguntas desde la última partida
      tematica: tematicas.includes(ajustes.tematica) ? ajustes.tematica : TEMATICA_GENERAL
    }))
  );

  const cubiertas = $derived(letrasCubiertas(banco, elegidos.tematica));

  const enMinutos = $derived.by(() => {
    const minutos = Math.floor(elegidos.segundos / 60);
    const resto = elegidos.segundos % 60;
    return minutos === 0 ? "" : ` (${minutos} min${resto ? ` ${resto} s` : ""})`;
  });

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    jugar($state.snapshot(elegidos));
  }
</script>

<form class="inicio" autocomplete="off" onsubmit={alEnviar}>
  <h1 class="inicio__titulo">El Rosco</h1>

  <fieldset class="campo">
    <legend class="visually-hidden">Modo de juego</legend>
    <div class="opciones">
      {#each MODOS as modo (modo.valor)}
        <label class="opcion">
          <input class="visually-hidden" type="radio" value={modo.valor} bind:group={elegidos.modo} />
          {modo.texto}
          <span class="opcion__detalle">{modo.detalle}</span>
        </label>
      {/each}
    </div>
  </fieldset>

  <div class="inicio__fila">
    <div class="campo">
      <label class="campo__nombre" for="nombre">{elegidos.modo === "familiar" ? "Concursante" : "Jugador"}</label>
      <input
        class="campo__entrada"
        id="nombre"
        type="text"
        maxlength="16"
        placeholder="Nombre (opcional)"
        spellcheck="false"
        bind:value={elegidos.nombre}
        {@attach (entrada) => entrada.focus()}
      />
    </div>

    <div class="campo">
      <div class="campo__nombre">
        <label for="tematica">Temática</label>
        <button class="enlace" type="button" onclick={crearConIA}>Crear con IA</button>
      </div>
      <select class="campo__entrada" id="tematica" bind:value={elegidos.tematica}>
        {#each tematicas as tematica (tematica)}
          <option value={tematica}>{conMayuscula(tematica)}</option>
        {/each}
      </select>
    </div>
  </div>
  {#if elegidos.tematica !== TEMATICA_GENERAL && cubiertas < LETRAS.length}
    <p class="campo__ayuda">
      Esta temática tiene {cubiertas} de {LETRAS.length} letras. Las demás saldrán de General.
    </p>
  {/if}

  <div class="campo">
    <label class="campo__nombre" for="tiempo">
      Tiempo
      <span class="campo__valor">{elegidos.segundos} s{enMinutos}</span>
    </label>
    <input
      class="campo__deslizador"
      id="tiempo"
      type="range"
      min="30"
      max="300"
      step="10"
      bind:value={elegidos.segundos}
    />
  </div>

  <fieldset class="campo">
    <legend class="campo__nombre">Dificultad</legend>
    <div class="opciones">
      {#each NIVELES as nivel (nivel.valor)}
        <label class="opcion">
          <input class="visually-hidden" type="radio" value={nivel.valor} bind:group={elegidos.nivel} />
          {nivel.texto}
        </label>
      {/each}
    </div>
  </fieldset>

  {#if elegidos.modo === "familiar"}
    <div class="campo">
      <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
        {#if pantalla.abierta}
          Cerrar pantalla del concursante
        {:else if pantalla.haySegundoMonitor}
          Abrir pantalla del concursante en el otro monitor
        {:else}
          Abrir pantalla del concursante
        {/if}
      </button>
      <p class="campo__ayuda">
        {#if pantalla.aparte}
          El concursante no ve las preguntas. Tú verás siempre la respuesta.
        {:else if pantalla.abierta}
          Llévala a otro monitor para que el concursante no vea las preguntas.
        {:else}
          Enseña el rosco sin las preguntas, para la tele o un segundo monitor.
        {/if}
      </p>
    </div>
  {/if}

  <button class="btn btn--acierto" type="submit">Jugar</button>
</form>
