<script module lang="ts">
  // Se conservan al salir y volver, hasta que se cierra la app
  const elegidos = $state({ tematica: "general", rondas: 6, segundos: 60, cuantos: 2, nombres: ["", "", "", ""] });
</script>

<script lang="ts">
  import { resultadoDeJuego } from "../motor/noche";
  import AccesosContenido from "./AccesosContenido.svelte";
  import { onDestroy, tick, untrack } from "svelte";
  import { readable } from "svelte/store";
  import type { EstadoPantalla } from "../compartido/puente";
  import { crearVistaSubasta, type VistaSubasta } from "../compartido/subasta";
  import type { Decorado } from "../compartido/vista";
  import { alternarNombre, MAX_NOMBRE, repartirCaras, type Cara, type Grupo } from "../datos/grupo";
  import { claveDe } from "../datos/puntuaciones";
  import { buscarRespuesta, type TemaSubasta } from "../datos/subasta";
  import { crearMotorDe } from "../motor/motor";
  import {
    MAX_RONDAS,
    MAX_SEGUNDOS,
    MIN_RONDAS,
    MIN_SEGUNDOS,
    pujaDe,
    puja as puedePujar,
    reducirSubasta,
    subastaInicial
  } from "../motor/subasta";
  import Guardados from "./Guardados.svelte";
  import { efectosDeSubasta } from "./mazos";
  import MesaSubasta from "./MesaSubasta.svelte";
  import { conectarReloj } from "./reloj";
  import type { Sesion } from "./sesion";
  import type { Sonidos } from "./sonidos";
  import { esTeclaSilencio } from "./teclado";
  import { conMayuscula } from "./texto";

  interface Props {
    /** Dentro de la Noche de concurso: sus equipos y qué hacer al acabar. */
    noche?: { equipos: readonly string[]; terminar: (resultado: { marcas: number[]; ganadores: number[] }) => void };
    /** Abrir el editor de su contenido o crearlo con IA. */
    contenidos?: { editar: () => void; crearConIA: () => void };
    sesion: Pick<Sesion, "sacarTema">;
    /** Las del juego más las propias. */
    tematicas: readonly string[];
    grupo: Grupo;
    decorado: Decorado;
    sonar: Sonidos["tocar"];
    /** Lo que debe ver la pantalla grande, o null si no hay partida. */
    publicar: (vista: VistaSubasta | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
  }
  const { noche, contenidos, sesion, tematicas, grupo, decorado, sonar, publicar, pantalla, alternarPantalla, alternarSilencio }: Props = $props();

  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = tematicas[0]!;
  });

  const motor = crearMotorDe(subastaInicial(), reducirSubasta, () => performance.now());
  const partida = readable(motor.obtenerEstado(), (avisar) => motor.suscribir(avisar));

  // En la Noche de concurso, los equipos llegan ya puestos y al acabar se apunta el resultado
  untrack(() => {
    if (!noche) return;
    elegidos.cuantos = noche.equipos.length;
    elegidos.nombres = [...noche.equipos, "", "", "", ""].slice(0, Math.max(4, noche.equipos.length));
  });
  // Los equipos de la noche no cambian dentro de una prueba
  $effect(() => {
    if (noche && elegidos.cuantos !== noche.equipos.length) elegidos.cuantos = noche.equipos.length;
  });

  function acabarNoche() {
    const resultado = resultadoDeJuego($partida, nombres.map((n) => jugadores.find((x) => x.nombre === n)?.id ?? ""));
    if (resultado) noche?.terminar(resultado);
  }
  let jugadores = $state.raw<{ id: string; nombre: string; cara: Cara }[]>([]);
  let tema = $state.raw<TemaSubasta | null>(null);
  let usados: string[] = [];

  // ---- Preparar ----
  const escritos = $derived(elegidos.nombres.slice(0, elegidos.cuantos));
  const nombres = $derived(escritos.map((nombre, i) => nombre.trim().replace(/\s+/g, " ") || `Jugador ${i + 1}`));
  const repetido = $derived(new Set(nombres.map(claveDe)).size < nombres.length);
  const esElegido = (nombre: string) => escritos.some((n) => claveDe(n) === claveDe(nombre));

  function elegirGuardado(nombre: string) {
    elegidos.nombres = alternarNombre(elegidos.nombres, nombre);
    elegidos.cuantos = Math.max(elegidos.cuantos, elegidos.nombres.indexOf(nombre) + 1);
  }

  function sacarTema(): TemaSubasta {
    const nuevo = sesion.sacarTema(elegidos.tematica, usados);
    usados.push(nuevo.id);
    tema = nuevo;
    return nuevo;
  }

  function preparar() {
    if (repetido) return;
    const caras = repartirCaras(grupo, nombres);
    // El orden se sortea en cada partida
    jugadores = nombres
      .map((nombre, i) => ({ id: `j${i}`, nombre, cara: caras[i]! }))
      .map((j) => ({ j, orden: Math.random() }))
      .sort((a, b) => a.orden - b.orden)
      .map(({ j }) => j);
    usados = [];
    const { rondas, segundos } = elegidos;
    const { respuestas } = sacarTema();
    motor.enviar({ tipo: "configurar", jugadores: jugadores.map((j) => j.id), rondas, segundos, maximo: respuestas.length });
  }

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    preparar();
  }

  // ---- La partida ----
  const fase = $derived($partida.fase);
  const paso = $derived($partida.paso);
  const actual = $derived(pujaDe($partida));
  const minimo = $derived((actual?.cantidad ?? 0) + 1);
  let cifra = $state<number | null>(null);
  let escrito = $state("");
  let noEsta = $state("");
  let aviso = $state("");
  let campoCifra = $state<HTMLInputElement>();
  let campoRespuesta = $state<HTMLInputElement>();

  // Cada puja propone una más; al cambiar de paso, el campo que toca recibe el foco
  $effect(() => {
    cifra = minimo;
  });
  $effect(() => {
    const ahora = `${paso}-${fase}`;
    untrack(() => {
      escrito = "";
      noEsta = "";
      aviso = "";
      void tick().then(() => (ahora.startsWith("prueba") ? campoRespuesta : campoCifra)?.focus());
    });
  });

  function pujar(sitio: number) {
    const jugador = jugadores[sitio];
    if (!jugador || cifra === null) return;
    motor.enviar({ tipo: "pujar", jugador: jugador.id, cantidad: Math.round(cifra) });
    campoCifra?.focus();
  }

  function marcar(respuesta: string) {
    motor.enviar({ tipo: "acierto", respuesta });
    escrito = "";
    noEsta = "";
    aviso = "";
    campoRespuesta?.focus();
  }

  /** Lo que escribe el presentador: si está en la lista cuenta; si no, puede darla por buena. */
  function alResponder(evento: SubmitEvent) {
    evento.preventDefault();
    const texto = escrito.trim().replace(/\s+/g, " ");
    if (!tema || texto === "") return;
    const encontrada = buscarRespuesta(tema, texto);
    if (encontrada) {
      if (!$partida.dichas.includes(encontrada.respuesta)) return marcar(encontrada.respuesta);
      aviso = `«${encontrada.respuesta}» ya estaba dicha.`;
      noEsta = "";
      escrito = "";
      return;
    }
    aviso = "";
    noEsta = texto;
  }

  function siguiente() {
    if (fase !== "jugando" || paso !== "resultado") return;
    motor.enviar({ tipo: "siguiente", maximo: sacarTema().respuestas.length });
  }

  function otroTema() {
    if (paso !== "pujando" || $partida.pujas.length > 0) return;
    motor.enviar({ tipo: "cambiarTema", maximo: sacarTema().respuestas.length });
  }

  const lista = $derived(
    tema?.respuestas.map(({ respuesta }) => ({ respuesta, dicha: $partida.dichas.includes(respuesta) })) ?? []
  );
  /** Las que se dieron por buenas sin estar en la lista. */
  const extra = $derived($partida.dichas.filter((d) => !lista.some((r) => r.respuesta === d)));

  // ---- Lo que se ve ----
  const vista = $derived(crearVistaSubasta($partida, jugadores, tema, decorado));
  // El motor avisa diez veces por segundo: solo se publica si cambia algo de lo que se ve
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaSubasta | null = null;
  $effect(() => {
    const ahora = JSON.parse(enTexto) as VistaSubasta | null;
    untrack(() => publicar(ahora));
    if (ahora) for (const efecto of efectosDeSubasta(previa, ahora)) sonar(efecto);
    previa = ahora;
  });

  const desconectar = conectarReloj(motor);
  onDestroy(() => {
    desconectar();
    publicar(null);
  });

  function alPulsarTecla(evento: KeyboardEvent) {
    if (fase === "configuracion") return;
    const escribiendo = evento.target instanceof HTMLInputElement && evento.target.type === "text" && escrito !== "";
    const conModificador = evento.ctrlKey || evento.altKey || evento.metaKey;
    if (evento.key.toLowerCase() === "z" && evento.ctrlKey && !escribiendo) {
      evento.preventDefault();
      if (!evento.repeat) motor.enviar({ tipo: "corregir" });
      return;
    }
    if (conModificador || evento.repeat) return;
    // En los campos de texto, las letras son para escribir
    const enCampoTexto = evento.target instanceof HTMLInputElement && evento.target.type === "text";
    if (!enCampoTexto && esTeclaSilencio(evento)) return alternarSilencio();
    if (!enCampoTexto && evento.key.toLowerCase() === "p" && (fase === "jugando" || fase === "pausa")) {
      evento.preventDefault();
      motor.enviar({ tipo: fase === "jugando" ? "pausar" : "reanudar" });
      return;
    }
    if (evento.key !== "Enter" || evento.target instanceof HTMLButtonElement) return;
    if (fase === "listo") motor.enviar({ tipo: "empezar" });
    else if (fase === "pausa") motor.enviar({ tipo: "reanudar" });
    else if (paso === "resultado") siguiente();
    else return;
    evento.preventDefault();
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

{#if fase === "configuracion"}
  <form class="inicio inicio--arbol" autocomplete="off" onsubmit={alEnviar}>
    <header>
      <h1 class="inicio__titulo inicio__titulo--largo">La Subasta</h1>
      <p class="inicio__modo">Puja cuántas sabes decir… y dilas</p>
    </header>

    <fieldset class="campo">
      <legend class="campo__nombre">Jugadores o equipos</legend>
      <div class="opciones">
        {#each [2, 3, 4] as n (n)}
          <label class="opcion">
            <input class="visually-hidden" type="radio" name="cuantos" value={n} bind:group={elegidos.cuantos} />
            {n}
          </label>
        {/each}
      </div>
    </fieldset>

    <div class="inicio__equipos">
      {#each { length: elegidos.cuantos }, i (i)}
        <input
          class="campo__entrada"
          type="text"
          maxlength={MAX_NOMBRE}
          spellcheck="false"
          placeholder="Jugador {i + 1}"
          aria-label="Nombre del jugador o equipo {i + 1}"
          bind:value={elegidos.nombres[i]}
        />
      {/each}
    </div>
    <Guardados guardados={[...grupo.equipos, ...grupo.jugadores]} {esElegido} pulsar={elegirGuardado} />
    {#if repetido}<p class="campo__ayuda" role="alert">Hay dos con el mismo nombre.</p>{/if}

    <div class="inicio__fila">
      <div class="campo">
        <label class="campo__nombre" for="tematica-subasta">Temas</label>
        <select class="campo__entrada" id="tematica-subasta" bind:value={elegidos.tematica}>
          {#each tematicas as tematica (tematica)}
            <option value={tematica}>{conMayuscula(tematica)}</option>
          {/each}
        </select>
      </div>
      {#if contenidos}<AccesosContenido {...contenidos} que="tus temas" />{/if}
      <div class="campo">
        <label class="campo__nombre" for="rondas-subasta">
          Rondas
          <span class="campo__valor">{elegidos.rondas}</span>
        </label>
        <input class="campo__deslizador" id="rondas-subasta" type="range" min={MIN_RONDAS} max={MAX_RONDAS} bind:value={elegidos.rondas} />
      </div>
      <div class="campo">
        <label class="campo__nombre" for="tiempo-subasta">
          Tiempo para decirlas
          <span class="campo__valor">{elegidos.segundos} s</span>
        </label>
        <input class="campo__deslizador" id="tiempo-subasta" type="range" min={MIN_SEGUNDOS} max={MAX_SEGUNDOS} step="10" bind:value={elegidos.segundos} />
      </div>
    </div>

    <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
      {pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande"}
    </button>
    <button class="btn btn--acierto" type="submit" disabled={repetido}>Jugar</button>
  </form>
{:else if vista}
  <MesaSubasta {vista} lista={paso === "prueba" || paso === "resultado" ? lista : undefined} {marcar} />

  <div class="controles" role="group" aria-label="Controles del presentador">
    {#if fase === "jugando" && paso === "pujando"}
      <form class="subasta__mando" onsubmit={(e) => e.preventDefault()}>
        <label class="subasta__cifra">
          <span class="campo__nombre">Puja</span>
          <input
            class="campo__entrada"
            type="number"
            min={minimo}
            max={$partida.maximo}
            bind:value={cifra}
            bind:this={campoCifra}
            aria-describedby="ayuda-puja"
          />
        </label>
        <div class="subasta__postores">
          {#each jugadores as j, i (j.id)}
            <button
              class="btn btn--pasar"
              type="button"
              data-color={j.cara.color}
              disabled={!puedePujar($partida, j.id) || cifra === null || cifra < minimo || cifra > $partida.maximo}
              onclick={() => pujar(i)}
            >
              {j.nombre} puja {cifra ?? ""}
            </button>
          {/each}
        </div>
        <p class="campo__ayuda" id="ayuda-puja">Escribe la cifra que dicen y pulsa quién la dice.</p>
      </form>
    {:else if fase === "jugando" && paso === "prueba"}
      <form class="subasta__mando" onsubmit={alResponder}>
        <label class="subasta__escribe">
          <span class="campo__nombre">Lo que dicen</span>
          <input
            class="campo__entrada"
            type="text"
            spellcheck="false"
            maxlength="60"
            placeholder="Escríbelo y pulsa Intro, o tócalo en la lista"
            bind:value={escrito}
            bind:this={campoRespuesta}
          />
        </label>
        {#if noEsta}
          <p class="campo__ayuda" role="alert">
            «{noEsta}» no está en la lista.
            <button class="enlace" type="button" onclick={() => marcar(conMayuscula(noEsta))}>Darla por buena</button>
          </p>
        {:else if aviso}
          <p class="campo__ayuda" role="alert">{aviso}</p>
        {/if}
        {#if extra.length > 0}<p class="campo__ayuda">Dadas por buenas: {extra.join(", ")}</p>{/if}
      </form>
    {/if}

    <div class="controles__fila controles__fila--principal">
      {#if fase === "listo"}
        {@render boton("Empezar", "Intro", "btn--acierto", () => motor.enviar({ tipo: "empezar" }))}
      {:else if fase === "pausa"}
        {@render boton("Continuar", "Intro", "btn--acierto", () => motor.enviar({ tipo: "reanudar" }))}
      {:else if fase === "fin"}
        {#if noche}
          {@render boton("Ver el recuento de la noche", "", "btn--acierto", acabarNoche)}
        {:else}
          {@render boton("Jugar otra vez", "", "btn--acierto", preparar)}
        {/if}
      {:else if paso === "pujando"}
        {#if $partida.pujas.length === 0}{@render boton("Otro tema", "", "btn--menor", otroTema)}{/if}
        {@render boton("¡Adjudicada!", "", "btn--acierto", () => motor.enviar({ tipo: "adjudicar" }), actual !== null)}
      {:else if paso === "prueba"}
        {@render boton("No llega", "", "btn--fallo", () => motor.enviar({ tipo: "rendirse" }))}
      {:else}
        {@render boton("Siguiente tema", "Intro", "btn--acierto", siguiente)}
      {/if}
    </div>
    <div class="controles__fila">
      {#if fase !== "listo"}
        {@render boton("Corregir la última", "Ctrl+Z", "btn--menor", () => motor.enviar({ tipo: "corregir" }), $partida.antes !== null)}
      {/if}
      {#if fase === "jugando"}
        {@render boton("Pausa", "P", "btn--menor", () => motor.enviar({ tipo: "pausar" }))}
      {:else}
        {@render boton(pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande", "", "btn--menor", alternarPantalla)}
        {@render boton("Volver al inicio", "", "btn--menor", () => motor.enviar({ tipo: "volver" }))}
      {/if}
    </div>
  </div>
{/if}
