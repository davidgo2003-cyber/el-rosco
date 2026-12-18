<script module lang="ts">
  import type { Nivel } from "../datos/banco";
  // Se conservan al salir y volver, hasta que se cierra la app
  const elegidos = $state({
    tematica: "general",
    nivel: "mezclado" as Nivel,
    rondas: 3,
    segundos: 60,
    cuantos: 2,
    nombres: ["", "", "", ""]
  });
</script>

<script lang="ts">
  import { resultadoDeJuego } from "../motor/noche";
  import AccesosContenido from "./AccesosContenido.svelte";
  import { onDestroy, untrack } from "svelte";
  import { readable } from "svelte/store";
  import { crearVistaEnigma, type VistaEnigma } from "../compartido/enigma";
  import type { EstadoPantalla } from "../compartido/puente";
  import type { Decorado } from "../compartido/vista";
  import { TEMATICA_GENERAL } from "../datos/banco";
  import { cifrar, sirveParaEnigma, tipoAlAzar, type Enigma } from "../datos/enigma";
  import { alternarNombre, MAX_NOMBRE, repartirCaras, type Cara, type Grupo } from "../datos/grupo";
  import { claveDe } from "../datos/puntuaciones";
  import {
    enigmaInicial,
    equipoDelEnigma,
    MAX_ENIGMA,
    MAX_PISTAS,
    MAX_RONDAS_ENIGMA,
    MAX_SEGUNDOS_ENIGMA,
    MIN_RONDAS_ENIGMA,
    MIN_SEGUNDOS_ENIGMA,
    reducirEnigma,
    turnosDelEnigma
  } from "../motor/enigma";
  import { crearMotorDe } from "../motor/motor";
  import { efectosDeEnigma } from "./claves";
  import Guardados from "./Guardados.svelte";
  import MesaEnigma from "./MesaEnigma.svelte";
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
    sesion: Pick<Sesion, "sortearRapidas" | "apuntarVistas">;
    tematicas: readonly string[];
    grupo: Grupo;
    decorado: Decorado;
    sonar: Sonidos["tocar"];
    /** Lo que debe ver la pantalla grande, o null si no hay partida. */
    publicar: (vista: VistaEnigma | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
  }
  const { noche, contenidos, sesion, tematicas, grupo, decorado, sonar, publicar, pantalla, alternarPantalla, alternarSilencio }: Props = $props();

  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = TEMATICA_GENERAL;
  });
  const NIVELES: { valor: Nivel; nombre: string }[] = [
    { valor: "facil", nombre: "Fácil" },
    { valor: "mezclado", nombre: "Mezclado" },
    { valor: "dificil", nombre: "Difícil" }
  ];

  const motor = crearMotorDe(enigmaInicial(), reducirEnigma, () => performance.now());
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
    const resultado = resultadoDeJuego($partida, nombres.map((n) => equipos.find((x) => x.nombre === n)?.id ?? ""));
    if (resultado) noche?.terminar(resultado);
  }
  let equipos = $state.raw<{ id: string; nombre: string; cara: Cara }[]>([]);
  let enigma = $state.raw<(Enigma & { id: string; definicion: string }) | null>(null);
  let usadas: string[] = [];

  // ---- Preparar ----
  const escritos = $derived(elegidos.nombres.slice(0, elegidos.cuantos));
  const nombres = $derived(escritos.map((nombre, i) => nombre.trim().replace(/\s+/g, " ") || `Equipo ${i + 1}`));
  const repetido = $derived(new Set(nombres.map(claveDe)).size < nombres.length);
  const esElegido = (nombre: string) => escritos.some((n) => claveDe(n) === claveDe(nombre));

  function elegirGuardado(nombre: string) {
    elegidos.nombres = alternarNombre(elegidos.nombres, nombre);
    elegidos.cuantos = Math.max(elegidos.cuantos, elegidos.nombres.indexOf(nombre) + 1);
  }

  /** Saca una pregunta cuya respuesta se pueda cifrar y la cifra con un tipo de su nivel. */
  function nuevoEnigma() {
    const filtro = { tematica: elegidos.tematica, nivel: elegidos.nivel };
    for (let intento = 0; intento < 10; intento++) {
      const tanda = sesion.sortearRapidas(25, filtro).filter((p) => sirveParaEnigma(p.respuesta));
      const pregunta = tanda.find((p) => !usadas.includes(p.id)) ?? (intento > 4 ? tanda[0] : undefined);
      if (!pregunta) continue;
      usadas.push(pregunta.id);
      enigma = { ...cifrar(pregunta.respuesta, tipoAlAzar(elegidos.nivel)), id: pregunta.id, definicion: pregunta.definicion };
      return;
    }
  }

  function preparar() {
    if (repetido) return;
    const caras = repartirCaras(grupo, nombres);
    // El orden se sortea en cada partida
    equipos = nombres
      .map((nombre, i) => ({ id: `e${i}`, nombre, cara: caras[i]! }))
      .map((e) => ({ e, orden: Math.random() }))
      .sort((a, b) => a.orden - b.orden)
      .map(({ e }) => e);
    usadas = [];
    nuevoEnigma();
    const { rondas, segundos } = elegidos;
    motor.enviar({ tipo: "configurar", equipos: equipos.map((e) => e.id), rondas, segundos });
  }

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    preparar();
  }

  // ---- La partida ----
  const fase = $derived($partida.fase);
  const paso = $derived($partida.paso);
  const actua = $derived(equipos.find((e) => e.id === equipoDelEnigma($partida)) ?? null);
  const corre = $derived(fase === "jugando" && (paso === "descifrando" || paso === "rebote"));
  const ultimo = $derived($partida.turno + 1 >= turnosDelEnigma($partida));

  function arrancar() {
    if (enigma) sesion.apuntarVistas([enigma.id]);
    motor.enviar({ tipo: "arrancar" });
  }

  function siguiente() {
    if (paso !== "resuelto" && paso !== "fallado") return;
    if (!ultimo) nuevoEnigma();
    motor.enviar({ tipo: "siguiente" });
  }

  // ---- Lo que se ve ----
  const vista = $derived(crearVistaEnigma($partida, equipos, enigma, decorado));
  // El motor avisa diez veces por segundo: solo se publica si cambia algo de lo que se ve
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaEnigma | null = null;
  $effect(() => {
    const ahora = JSON.parse(enTexto) as VistaEnigma | null;
    untrack(() => publicar(ahora));
    if (ahora) for (const efecto of efectosDeEnigma(previa, ahora)) sonar(efecto);
    previa = ahora;
  });

  const desconectar = conectarReloj(motor);
  onDestroy(() => {
    desconectar();
    publicar(null);
  });

  function alPulsarTecla(evento: KeyboardEvent) {
    if (fase === "configuracion" || evento.altKey || evento.metaKey) return;
    if (evento.key.toLowerCase() === "z" && evento.ctrlKey) {
      evento.preventDefault();
      if (!evento.repeat) motor.enviar({ tipo: "corregir" });
      return;
    }
    if (evento.ctrlKey || evento.repeat || evento.target instanceof HTMLButtonElement) return;
    if (esTeclaSilencio(evento)) return alternarSilencio();
    const tecla = evento.key.toLowerCase();
    const descifra = fase === "jugando" && paso === "descifrando";
    if (tecla === "p" && (fase === "jugando" || fase === "pausa")) {
      motor.enviar({ tipo: fase === "jugando" ? "pausar" : "reanudar" });
    } else if (descifra && (tecla === "a" || tecla === "arrowright")) motor.enviar({ tipo: "acierto" });
    else if (corre && (tecla === "f" || tecla === "arrowleft")) motor.enviar({ tipo: "rendirse" });
    else if (descifra && tecla === "i") motor.enviar({ tipo: "pista" });
    else if (tecla !== "enter") return;
    else if (fase === "listo") motor.enviar({ tipo: "empezar" });
    else if (fase === "pausa") motor.enviar({ tipo: "reanudar" });
    else if (paso === "preparado") arrancar();
    else if (paso === "resuelto" || paso === "fallado") siguiente();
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
      <h1 class="inicio__titulo inicio__titulo--largo">Enigma</h1>
      <p class="inicio__modo">Descifra el mensaje secreto antes que nadie</p>
    </header>

    <fieldset class="campo">
      <legend class="campo__nombre">Equipos</legend>
      <div class="opciones">
        {#each { length: MAX_ENIGMA }, i (i)}
          <label class="opcion">
            <input class="visually-hidden" type="radio" name="cuantos" value={i + 1} bind:group={elegidos.cuantos} />
            {i + 1}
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
          placeholder="Equipo {i + 1}"
          aria-label="Nombre del equipo {i + 1}"
          bind:value={elegidos.nombres[i]}
        />
      {/each}
    </div>
    <Guardados guardados={[...grupo.equipos, ...grupo.jugadores]} {esElegido} pulsar={elegirGuardado} />
    {#if repetido}<p class="campo__ayuda" role="alert">Hay dos con el mismo nombre.</p>{/if}

    <div class="inicio__fila">
      <div class="campo">
        <label class="campo__nombre" for="tematica-enigma">Temática</label>
        <select class="campo__entrada" id="tematica-enigma" bind:value={elegidos.tematica}>
          {#each tematicas as tematica (tematica)}
            <option value={tematica}>{conMayuscula(tematica)}</option>
          {/each}
        </select>
      </div>
      {#if contenidos}<AccesosContenido {...contenidos} />{/if}
      <fieldset class="campo">
        <legend class="campo__nombre">Nivel</legend>
        <div class="opciones">
          {#each NIVELES as { valor, nombre } (valor)}
            <label class="opcion">
              <input class="visually-hidden" type="radio" name="nivel-enigma" value={valor} bind:group={elegidos.nivel} />
              {nombre}
            </label>
          {/each}
        </div>
      </fieldset>
    </div>
    <div class="inicio__fila">
      <div class="campo">
        <label class="campo__nombre" for="rondas-enigma">
          Enigmas de cada equipo
          <span class="campo__valor">{elegidos.rondas}</span>
        </label>
        <input class="campo__deslizador" id="rondas-enigma" type="range" min={MIN_RONDAS_ENIGMA} max={MAX_RONDAS_ENIGMA} bind:value={elegidos.rondas} />
      </div>
      <div class="campo">
        <label class="campo__nombre" for="tiempo-enigma">
          Tiempo de cada enigma
          <span class="campo__valor">{elegidos.segundos} s</span>
        </label>
        <input
          class="campo__deslizador"
          id="tiempo-enigma"
          type="range"
          min={MIN_SEGUNDOS_ENIGMA}
          max={MAX_SEGUNDOS_ENIGMA}
          step="10"
          bind:value={elegidos.segundos}
        />
      </div>
    </div>
    <p class="campo__ayuda">
      Fácil: al revés, con números o desordenadas. Difícil: abecedario corrido, símbolos o desordenadas. Sin pistas vale 3; cada pista
      resta 1. Si no lo sacan, los demás pueden robarlo por 1.
    </p>

    <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
      {pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande"}
    </button>
    <button class="btn btn--acierto" type="submit" disabled={repetido}>Jugar</button>
  </form>
{:else if vista}
  <div class="mimica__panel">
    <MesaEnigma {vista} />

    {#if enigma && fase !== "fin"}
      <section class="tarjeta-mimica tarjeta-bomba" data-paso={corre ? "actuando" : paso} data-color={actua?.cara.color}>
        <span class="tarjeta-mimica__categoria">Solución</span>
        <strong class="tarjeta-bomba__respuesta">{enigma.solucion}</strong>
        <p class="tarjeta-mimica__ayuda">Pista 1: {enigma.definicion}</p>
      </section>
    {/if}
  </div>

  <div class="controles" role="group" aria-label="Controles del presentador">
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
      {:else if paso === "preparado"}
        {@render boton("¡A descifrar!", "Intro", "btn--acierto", arrancar)}
      {:else if paso === "descifrando"}
        {@render boton("No lo sacan", "F", "btn--fallo", () => motor.enviar({ tipo: "rendirse" }))}
        {@render boton(`Pista (−1)`, "I", "btn--pasar", () => motor.enviar({ tipo: "pista" }), $partida.pistas < MAX_PISTAS)}
        {@render boton("¡Descifrado!", "A", "btn--acierto", () => motor.enviar({ tipo: "acierto" }))}
      {:else if paso === "rebote"}
        {@render boton("Nadie", "F", "btn--fallo", () => motor.enviar({ tipo: "rendirse" }))}
        {#each equipos as e (e.id)}
          {#if e.id !== actua?.id}
            {@render boton(`Lo roba ${e.nombre}`, "", "btn--acierto", () => motor.enviar({ tipo: "acierto", equipo: e.id }))}
          {/if}
        {/each}
      {:else}
        {@render boton(ultimo ? "Ver el resultado" : "Siguiente enigma", "Intro", "btn--acierto", siguiente)}
      {/if}
    </div>
    <div class="controles__fila">
      {#if fase !== "listo" && fase !== "fin"}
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
