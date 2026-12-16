<script lang="ts">
  import { untrack } from "svelte";
  import type { EstadoPantalla } from "../compartido/puente";
  import { letrasCubiertas, TEMATICA_GENERAL, type Nivel } from "../datos/banco";
  import type { Grupo } from "../datos/grupo";
  import { LETRAS } from "../datos/letras";
  import { LISTA_FORMACIONES } from "../datos/formaciones";
  import { cuantosFaltan, delTema, temasDe, type FutbolistaPropio } from "../datos/plantilla";
  import type { Pregunta } from "../datos/pregunta";
  import { claveDe } from "../datos/puntuaciones";
  import Guardados from "./Guardados.svelte";
  import type { Ajustes, Modo } from "./sesion";
  import { conMayuscula } from "./texto";

  interface Props {
    ajustes: Ajustes;
    tematicas: readonly string[];
    banco: readonly Pregunta[];
    /** Futbolistas propios, de todos los temas. */
    propios: readonly FutbolistaPropio[];
    /** Quienes ya tienen puntuaciones, para no escribir el nombre otra vez. */
    jugadores: readonly string[];
    /** Los jugadores y equipos guardados, para elegirlos con un clic. */
    grupo: Grupo;
    verJugadores: () => void;
    jugar: (ajustes: Ajustes) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    crearConIA: () => void;
  }
  const { ajustes, tematicas, banco, propios, jugadores, grupo, verJugadores, jugar, pantalla, alternarPantalla, crearConIA }: Props = $props();

  const NIVELES: { valor: Nivel; texto: string }[] = [
    { valor: "facil", texto: "Fácil" },
    { valor: "mezclado", texto: "Mezclado" },
    { valor: "dificil", texto: "Difícil" }
  ];

  const DESCRIPCIONES: Record<Modo, string> = {
    familiar: "Familiar: alguien lee y controla",
    individual: "Individual: lees y escribes tú",
    duelo: "1 contra 1: alguien lee y controla"
  };

  // Copia de trabajo: los ajustes solo cambian al pulsar Jugar
  const elegidos = $state(
    untrack(() => ({
      ...ajustes,
      // La temática puede haberse quedado sin preguntas desde la última partida
      tematica: tematicas.includes(ajustes.tematica) ? ajustes.tematica : TEMATICA_GENERAL,
      tema: temasDe(propios).includes(ajustes.tema) ? ajustes.tema : ""
    }))
  );

  const NOMBRE_DE: Record<Modo, string> = { familiar: "Concursante", individual: "Jugador", duelo: "Jugador 1" };
  const futbol = $derived(elegidos.juego === "futbol");
  const duelo = $derived(elegidos.modo === "duelo");
  const repetido = $derived(
    duelo && elegidos.nombre.trim() !== "" && claveDe(elegidos.nombre) === claveDe(elegidos.rival)
  );
  const faltaNombre = $derived(elegidos.nombre.trim() === "" || (duelo && elegidos.rival.trim() === ""));

  const faltan = $derived(
    futbol && elegidos.tema !== "" ? cuantosFaltan(delTema(propios, elegidos.tema), elegidos.formacion) : 0
  );
  const cubiertas = $derived(letrasCubiertas(banco, elegidos.tematica));

  const enMinutos = $derived.by(() => {
    const minutos = Math.floor(elegidos.segundos / 60);
    const resto = elegidos.segundos % 60;
    return minutos === 0 ? "" : ` (${minutos} min${resto ? ` ${resto} s` : ""})`;
  });

  // A solas no juega un equipo
  const guardados = $derived(elegidos.modo === "individual" ? grupo.jugadores : [...grupo.jugadores, ...grupo.equipos]);
  const esNombre = (nombre: string) => claveDe(nombre) === claveDe(elegidos.nombre);
  const esRival = (nombre: string) => duelo && claveDe(nombre) === claveDe(elegidos.rival);

  /** Con un clic ocupa el primer hueco, y con otro se quita. Si no hay hueco, cambia al último. */
  function elegirGuardado(nombre: string) {
    if (esNombre(nombre)) elegidos.nombre = "";
    else if (esRival(nombre)) elegidos.rival = "";
    else if (duelo && elegidos.nombre.trim() !== "") elegidos.rival = nombre;
    else elegidos.nombre = nombre;
  }

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    if (!repetido) jugar($state.snapshot(elegidos));
  }
</script>

{#snippet campoFormacion()}
  <fieldset class="campo">
    <legend class="campo__nombre">Formación</legend>
    <div class="opciones opciones--juntas">
      {#each LISTA_FORMACIONES as formacion (formacion)}
        <label class="opcion">
          <input class="visually-hidden" type="radio" value={formacion} bind:group={elegidos.formacion} />
          {formacion}
        </label>
      {/each}
    </div>
  </fieldset>
{/snippet}

{#snippet campoTematica()}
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
{/snippet}

{#snippet campoTema()}
  <div class="campo">
    <div class="campo__nombre">
      <label for="tema">Futbolistas</label>
      <button class="enlace" type="button" onclick={crearConIA}>Crear con IA</button>
    </div>
    <select class="campo__entrada" id="tema" bind:value={elegidos.tema}>
      <option value="">Los del juego</option>
      {#each temasDe(propios) as tema (tema)}
        <option value={tema}>{conMayuscula(tema)}</option>
      {/each}
    </select>
  </div>
{/snippet}

{#snippet campoNivel()}
  <fieldset class="campo">
    <legend class="campo__nombre">Dificultad</legend>
    <div class="opciones" class:opciones--juntas={futbol}>
      {#each NIVELES as nivel (nivel.valor)}
        <label class="opcion">
          <input class="visually-hidden" type="radio" value={nivel.valor} bind:group={elegidos.nivel} />
          {nivel.texto}
        </label>
      {/each}
    </div>
  </fieldset>
{/snippet}

{#snippet campoTiempo()}
  <div class="campo">
    <label class="campo__nombre" for="tiempo">
      Tiempo
      <span class="campo__valor">{elegidos.segundos} s{duelo ? "" : enMinutos}</span>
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
{/snippet}

<form class="inicio" autocomplete="off" onsubmit={alEnviar}>
  <header>
    <h1 class="inicio__titulo">{futbol ? "Fútbol" : "El rosco"}</h1>
    <p class="inicio__modo">
      {DESCRIPCIONES[elegidos.modo]}
    </p>
  </header>

  <div class="inicio__fila">
    <div class="campo">
      <div class="campo__nombre">
        <label for="nombre">{NOMBRE_DE[elegidos.modo]}</label>
        <button class="enlace" type="button" onclick={verJugadores}>Jugadores</button>
      </div>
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

    {#if duelo}
      <div class="campo">
        <label class="campo__nombre" for="rival">Jugador 2</label>
        <input
          class="campo__entrada"
          id="rival"
          type="text"
          maxlength="16"
          list="jugadores"
          aria-describedby="ayuda-nombre"
          placeholder="Nombre (opcional)"
          spellcheck="false"
          bind:value={elegidos.rival}
        />
      </div>
    {:else if futbol}
      {@render campoFormacion()}
    {:else}
      {@render campoTematica()}
    {/if}
  </div>
  <Guardados {guardados} esElegido={(nombre) => esNombre(nombre) || esRival(nombre)} pulsar={elegirGuardado} />
  <!-- Siempre ocupa su línea, para que nada se mueva al escribir -->
  <p class="campo__ayuda" id="ayuda-nombre">
    {#if repetido}
      Los dos jugadores no pueden llamarse igual.
    {:else if faltaNombre}
      Sin nombre, la partida no se guarda en Puntuaciones.
    {:else}
      La partida se guardará en Puntuaciones.
    {/if}
  </p>
  {#if !futbol && elegidos.tematica !== TEMATICA_GENERAL && cubiertas < LETRAS.length}
    <p class="campo__ayuda">
      Esta temática tiene {cubiertas} de {LETRAS.length} letras. Las demás saldrán de General.
    </p>
  {/if}

  {#if duelo}
    <div class="inicio__fila">
      {#if futbol}{@render campoFormacion()}{:else}{@render campoTematica()}{/if}
      {@render campoTiempo()}
    </div>
  {:else}
    {@render campoTiempo()}
  {/if}

  {#if futbol}
    <div class="inicio__fila inicio__fila--mitad">
      {@render campoTema()}
      {@render campoNivel()}
    </div>
    {#if faltan > 0}
      <p class="campo__ayuda">
        {faltan === 1 ? "Falta 1 puesto, que saldrá" : `Faltan ${faltan} puestos, que saldrán`} de los del juego.
      </p>
    {/if}
  {:else}
    {@render campoNivel()}
  {/if}

  {#if elegidos.modo !== "individual"}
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
          El concursante no ve las preguntas ni las respuestas.
        {:else if pantalla.abierta}
          Llévala a otro monitor para que el concursante no vea las preguntas ni las respuestas.
        {:else}
          Enseña el {futbol ? "campo sin las pistas" : "rosco sin las preguntas"}, para la tele o un segundo monitor.
        {/if}
      </p>
    </div>
  {/if}

  <button class="btn btn--acierto" type="submit" disabled={repetido}>Jugar</button>
</form>
