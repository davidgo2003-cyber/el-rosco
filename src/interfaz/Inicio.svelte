<script lang="ts">
  import { untrack } from "svelte";
  import type { Nivel } from "../datos/banco";
  import type { Ajustes } from "./sesion";

  interface Props {
    ajustes: Ajustes;
    tematicas: readonly string[];
    jugar: (ajustes: Ajustes) => void;
  }
  const { ajustes, tematicas, jugar }: Props = $props();

  const NIVELES: { valor: Nivel; texto: string }[] = [
    { valor: "facil", texto: "Fácil" },
    { valor: "mezclado", texto: "Mezclado" },
    { valor: "dificil", texto: "Difícil" }
  ];

  // Copia de trabajo: los ajustes solo cambian al pulsar Jugar
  const elegidos = $state(untrack(() => ({ ...ajustes })));

  const enMinutos = $derived.by(() => {
    const minutos = Math.floor(elegidos.segundos / 60);
    const resto = elegidos.segundos % 60;
    return minutos === 0 ? "" : ` (${minutos} min${resto ? ` ${resto} s` : ""})`;
  });

  const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    jugar($state.snapshot(elegidos));
  }
</script>

<form class="inicio" autocomplete="off" onsubmit={alEnviar}>
  <h1 class="inicio__titulo">El Rosco</h1>

  <div class="campo">
    <label class="campo__nombre" for="nombre">Concursante</label>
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

  <div class="campo">
    <label class="campo__nombre" for="tematica">Temática</label>
    <select class="campo__entrada" id="tematica" bind:value={elegidos.tematica}>
      {#each tematicas as tematica (tematica)}
        <option value={tematica}>{conMayuscula(tematica)}</option>
      {/each}
    </select>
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

  <button class="btn btn--acierto" type="submit">Jugar</button>
</form>
