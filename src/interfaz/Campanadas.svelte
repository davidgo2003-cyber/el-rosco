<script module lang="ts">
  import type { Filtro } from "../datos/banco";

  // Se conservan al salir y volver, hasta que se cierra la app
  const elegidos = $state<Filtro & { segundos: number }>({ tematica: "navidad", nivel: "facil", segundos: 10 });
</script>

<script lang="ts">
  import AccesosContenido from "./AccesosContenido.svelte";
  import { onDestroy } from "svelte";
  import { readable } from "svelte/store";
  import { crearVistaCampanadas, type VistaCampanadas } from "../compartido/minijuegos";
  import type { EstadoPantalla } from "../compartido/puente";
  import type { Decorado } from "../compartido/vista";
  import { TEMATICA_GENERAL, type Nivel } from "../datos/banco";
  import type { Pregunta } from "../datos/pregunta";
  import { CAMPANADAS, campanadasIniciales, reducirCampanadas, ultimaResuelta } from "../motor/campanadas";
  import { crearMotorDe } from "../motor/motor";
  import Esfera from "./Esfera.svelte";
  import FinalUvas from "./FinalUvas.svelte";
  import { conectarReloj } from "./reloj";
  import type { Sesion } from "./sesion";
  import type { Sonidos } from "./sonidos";
  import { accionDeTecla, esTeclaSilencio } from "./teclado";
  import { conMayuscula } from "./texto";
  import { efectosDe } from "./uvas";

  interface Props {
    /** Abrir el editor de su contenido o crearlo con IA. */
    contenidos?: { editar: () => void; crearConIA: () => void };
    sesion: Pick<Sesion, "sortearRapidas" | "apuntarVistas">;
    tematicas: readonly string[];
    decorado: Decorado;
    sonar: Sonidos["tocar"];
    /** Lo que debe ver el concursante, o null si no hay partida. */
    publicar: (vista: VistaCampanadas | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
  }
  const { contenidos, sesion, tematicas, decorado, sonar, publicar, pantalla, alternarPantalla, alternarSilencio }: Props = $props();

  const NIVELES: { valor: Nivel; texto: string }[] = [
    { valor: "facil", texto: "Fácil" },
    { valor: "mezclado", texto: "Mezclado" },
    { valor: "dificil", texto: "Difícil" }
  ];

  const motor = crearMotorDe(campanadasIniciales(), reducirCampanadas, () => performance.now());
  const partida = readable(motor.obtenerEstado(), (avisar) => motor.suscribir(avisar));
  let preguntas = $state.raw<readonly Pregunta[]>([]);

  // La temática puede haberse quedado sin preguntas
  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = TEMATICA_GENERAL;
  });

  const vista = $derived(crearVistaCampanadas($partida, preguntas, decorado));
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaCampanadas | null = null;
  $effect(() => {
    const actual = JSON.parse(enTexto) as VistaCampanadas;
    for (const efecto of efectosDe(previa, actual)) sonar(efecto);
    previa = actual;
    publicar(actual.fase === "configuracion" ? null : actual);
  });

  const desconectar = conectarReloj(motor);
  onDestroy(() => {
    desconectar();
    publicar(null);
  });

  const pregunta = $derived($partida.actual === null ? undefined : preguntas[$partida.actual]);
  const ultima = $derived(ultimaResuelta($partida));
  const anterior = $derived(ultima === null ? undefined : preguntas[ultima]);

  function preparar() {
    preguntas = sesion.sortearRapidas(CAMPANADAS, $state.snapshot(elegidos));
    motor.enviar({ tipo: "configurar", duracionMs: elegidos.segundos * 1000 });
  }

  function empezar() {
    sesion.apuntarVistas(preguntas.map((p) => p.id));
    motor.enviar({ tipo: "empezar" });
  }

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    preparar();
  }

  function alPulsarTecla(evento: KeyboardEvent) {
    const { fase } = $partida;
    if (fase === "configuracion") return;
    // Intro sobre un botón enfocado ya lo pulsa el navegador
    if (evento.key === "Enter" && evento.target instanceof HTMLButtonElement) return;
    if (esTeclaSilencio(evento)) {
      if (!evento.repeat) alternarSilencio();
      return;
    }
    const accion = accionDeTecla(evento, fase);
    if (!accion) return;
    evento.preventDefault();
    if (evento.repeat) return;
    switch (accion.tipo) {
      case "empezar":
        return empezar();
      case "deshacer":
        return motor.enviar({ tipo: "corregir" });
      case "acierto":
      case "fallo":
      case "pausar":
      case "reanudar":
        return motor.enviar({ tipo: accion.tipo });
    }
  }

  // Con el ratón, los botones no se quedan con el foco del teclado
  const noEnfocar = (evento: MouseEvent) => evento.preventDefault();
</script>

<svelte:window onkeydown={alPulsarTecla} />

{#snippet boton(texto: string, tecla: string, clase: string, alPulsar: () => void, activo = true)}
  <button class="btn {clase}" type="button" disabled={!activo} onmousedown={noEnfocar} onclick={alPulsar}>
    {texto}
    {#if tecla}<kbd class="btn__tecla">{tecla}</kbd>{/if}
  </button>
{/snippet}

{#if $partida.fase === "configuracion"}
  <form class="inicio" autocomplete="off" onsubmit={alEnviar}>
    <header>
      <h1 class="inicio__titulo inicio__titulo--largo">Doce campanadas</h1>
      <p class="inicio__modo">Una pregunta por campanada y una uva por acierto</p>
    </header>

    <div class="campo">
      <label class="campo__nombre" for="tematica">Temática</label>
      <select class="campo__entrada" id="tematica" bind:value={elegidos.tematica} {@attach (lista) => lista.focus()}>
        {#each tematicas as tematica (tematica)}
          <option value={tematica}>{conMayuscula(tematica)}</option>
        {/each}
      </select>
    </div>
    {#if contenidos}<AccesosContenido {...contenidos} />{/if}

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

    <div class="campo">
      <label class="campo__nombre" for="tiempo">
        Tiempo por pregunta
        <span class="campo__valor">{elegidos.segundos} s</span>
      </label>
      <input class="campo__deslizador" id="tiempo" type="range" min="5" max="20" bind:value={elegidos.segundos} />
      <p class="campo__ayuda">Cuenta también lo que se tarda en leerla en voz alta.</p>
    </div>

    <div class="campo">
      <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
        {pantalla.abierta ? "Cerrar pantalla del concursante" : "Abrir pantalla del concursante"}
      </button>
      <p class="campo__ayuda">Enseña las uvas, el reloj y la letra, sin las preguntas.</p>
    </div>

    <button class="btn btn--acierto" type="submit">Jugar</button>
  </form>
{:else}
  <div class="campanadas" data-final={$partida.fase === "fin"}>
    <Esfera {vista} />

    {#if $partida.fase === "fin"}
      <FinalUvas {vista} />
    {:else if $partida.fase === "listo"}
      <div class="campanadas__panel">
        <p class="campanadas__pista">Todo listo</p>
        <p class="campanadas__pregunta">
          Lee cada pregunta en voz alta. Si aciertan antes de la campanada, se comen la uva.
        </p>
        <p class="campanadas__anterior">Primero suenan los cuartos: ya puedes ir leyendo la primera.</p>
      </div>
    {:else if pregunta}
      <div class="campanadas__panel">
        <p class="campanadas__numero">Campanada {$partida.actual! + 1} de {CAMPANADAS}</p>
        <p class="campanadas__pista">{pregunta.tipo === "empieza" ? "Empieza por" : "Contiene la"} {pregunta.letra}</p>
        <p class="campanadas__pregunta">{pregunta.definicion}</p>
        <p class="clue__answer campanadas__respuesta">
          <span class="visually-hidden">Respuesta:</span>
          {pregunta.respuesta}
        </p>
        <!-- Siempre ocupa su línea, para que nada se mueva -->
        <p class="campanadas__anterior">
          {#if anterior}
            {$partida.uvas[ultima!] === "comida" ? "✓ Uva comida" : "✗ Uva perdida"}: {anterior.respuesta}
          {:else if vista.espera}
            Suenan los cuartos…
          {/if}
        </p>
      </div>
    {/if}
  </div>

  <div class="controles" role="group" aria-label="Controles del presentador">
    <div class="controles__fila controles__fila--principal">
      {#if $partida.fase === "listo"}
        {@render boton("Empezar", "Intro", "btn--acierto", empezar)}
      {:else if $partida.fase === "jugando"}
        {@render boton("Fallo", "F  ←", "btn--fallo", () => motor.enviar({ tipo: "fallo" }), !vista.espera)}
        {@render boton("Acierto", "A  →", "btn--acierto", () => motor.enviar({ tipo: "acierto" }), !vista.espera)}
      {:else if $partida.fase === "pausa"}
        {@render boton("Continuar", "P", "btn--acierto", () => motor.enviar({ tipo: "reanudar" }))}
      {:else}
        {@render boton("Jugar otra vez", "", "btn--acierto", preparar)}
      {/if}
    </div>
    <div class="controles__fila">
      {#if $partida.fase !== "listo"}
        {@render boton("Corregir la última", "Ctrl+Z", "btn--menor", () => motor.enviar({ tipo: "corregir" }), ultima !== null)}
      {/if}
      {#if $partida.fase === "jugando"}
        {@render boton("Pausa", "P", "btn--menor", () => motor.enviar({ tipo: "pausar" }))}
      {:else}
        {@render boton(
          pantalla.abierta ? "Cerrar pantalla del concursante" : "Abrir pantalla del concursante",
          "",
          "btn--menor",
          alternarPantalla
        )}
        {@render boton("Volver al inicio", "", "btn--menor", () => motor.enviar({ tipo: "volver" }))}
      {/if}
    </div>
  </div>
{/if}
