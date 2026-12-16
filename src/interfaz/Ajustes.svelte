<script lang="ts">
  import type { Camara, Decorado } from "../compartido/vista";

  interface Props {
    silencio: boolean;
    alternarSilencio: () => void;
    entrada: boolean;
    alternarEntrada: () => void;
    verEntrada: () => void;
    camara: Camara;
    decorado: Decorado;
    verJugadores: () => void;
  }
  let {
    silencio,
    alternarSilencio,
    entrada,
    alternarEntrada,
    verEntrada,
    camara = $bindable(),
    decorado = $bindable(),
    verJugadores
  }: Props = $props();

  const DECORADOS: { valor: Decorado; texto: string }[] = [
    { valor: "plato", texto: "Plató" },
    { valor: "teatro", texto: "Teatro" },
    { valor: "espacio", texto: "Espacio" },
    { valor: "retro", texto: "Retro" },
    { valor: "dia", texto: "Día" },
    { valor: "navidad", texto: "Navidad" }
  ];

  const CAMARAS: { valor: Camara; texto: string; detalle: string }[] = [
    { valor: "fija", texto: "Clásica", detalle: "El tablero quieto, como siempre" },
    { valor: "inclina", texto: "Se inclina", detalle: "El tablero entero se mueve hacia la jugada" },
    { valor: "cerca", texto: "Primer plano", detalle: "La letra o el futbolista, muy de cerca" }
  ];

  const puente = window.presentador;
  let hayClave = $state<boolean | null>(null);
  void puente?.estadoIA().then((estado) => (hayClave = estado.hayClave));

  async function quitarClave() {
    await puente?.borrarClaveIA();
    hayClave = false;
  }
</script>

<section class="inicio inicio--ajustes" aria-labelledby="titulo-ajustes">
  <h1 class="inicio__titulo" id="titulo-ajustes">Ajustes</h1>

  <button class="btn btn--menor" type="button" onclick={verJugadores}>Jugadores y equipos</button>

  <label class="interruptor">
    Sonido
    <input type="checkbox" role="switch" checked={!silencio} onchange={alternarSilencio} />
  </label>

  <label class="interruptor">
    Animación al abrir el juego
    <input type="checkbox" role="switch" checked={entrada} onchange={alternarEntrada} />
  </label>
  <button class="btn btn--menor" type="button" onclick={verEntrada}>Ver la animación</button>

  <fieldset class="campo">
    <legend class="interruptor">Tema visual</legend>
    <div class="opciones">
      {#each DECORADOS as opcion (opcion.valor)}
        <label class="opcion opcion--muestra">
          <input class="visually-hidden" type="radio" value={opcion.valor} bind:group={decorado} />
          <span class="muestra" data-decorado={opcion.valor} aria-hidden="true"><i></i><i></i><i></i></span>
          {opcion.texto}
        </label>
      {/each}
    </div>
  </fieldset>

  <fieldset class="campo">
    <legend class="interruptor">Cámara de la partida</legend>
    <div class="opciones">
      {#each CAMARAS as opcion (opcion.valor)}
        <label class="opcion">
          <input class="visually-hidden" type="radio" value={opcion.valor} bind:group={camara} />
          {opcion.texto}
          <span class="opcion__detalle">{opcion.detalle}</span>
        </label>
      {/each}
    </div>
  </fieldset>

  {#if hayClave !== null}
    <div class="campo">
      <p class="interruptor">Clave de la IA</p>
      {#if hayClave}
        <p class="campo__ayuda">Hay una clave guardada y cifrada en este ordenador.</p>
        <button class="btn btn--menor" type="button" onclick={quitarClave}>Quitar mi clave</button>
      {:else}
        <p class="campo__ayuda">No hay ninguna. El juego te la pedirá al crear un rosco con IA.</p>
      {/if}
    </div>
  {/if}

  <p class="campo__ayuda">Pulsa F11 para poner o quitar la pantalla completa.</p>
</section>
