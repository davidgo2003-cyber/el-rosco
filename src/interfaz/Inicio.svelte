<script lang="ts">
  import { untrack } from "svelte";
  import type { EstadoPantalla } from "../compartido/puente";
  import { letrasCubiertas, TEMATICA_GENERAL, type Nivel } from "../datos/banco";
  import { LETRAS } from "../datos/letras";
  import type { Pregunta } from "../datos/pregunta";
  import type { Ajustes } from "./sesion";
  import { conMayuscula } from "./texto";

  interface Props {
    ajustes: Ajustes;
    tematicas: readonly string[];
    banco: readonly Pregunta[];
    /** Quienes ya tienen puntuaciones, para no escribir el nombre otra vez. */
    jugadores: readonly string[];
    jugar: (ajustes: Ajustes) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    crearConIA: () => void;
  }
  const { ajustes, tematicas, banco, jugadores, jugar, pantalla, alternarPantalla, crearConIA }: Props = $props();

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
  <header>
    <h1 class="inicio__titulo">El rosco</h1>
    <p class="inicio__modo">
      {elegidos.modo === "familiar" ? "Familiar: alguien lee y controla" : "Individual: lees y escribes tú"}
    </p>
  </header>

  <div class="inicio__fila">
    <div class="campo">
      <label class="campo__nombre" for="nombre">{elegidos.modo === "familiar" ? "Concursante" : "Jugador"}</label>
      <input
        class="campo__entrada"
        id="nombre"
        type="text"
        maxlength="16"
        list="jugadores"
        aria-describedby="ayuda-nombre"
        placeholder="Nombre (opcional)"
        spellcheck="false"
        bind:value={elegidos.nombre}
        {@attach (entrada) => entrada.focus()}
      />
      <datalist id="jugadores">
        {#each jugadores as jugador (jugador)}
          <option value={jugador}></option>
        {/each}
      </datalist>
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
  <!-- Siempre ocupa su línea, para que nada se mueva al escribir -->
  <p class="campo__ayuda" id="ayuda-nombre">
    {elegidos.nombre.trim() ? "La partida se guardará en Puntuaciones." : "Sin nombre, la partida no se guarda en Puntuaciones."}
  </p>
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
