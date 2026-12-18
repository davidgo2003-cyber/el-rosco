<script module lang="ts">
  import type { Nivel } from "../datos/banco";
  // Se conservan al salir y volver, hasta que se cierra la app. Cada juego (Mímica y Palabras vetadas), los suyos
  const nuevos = () => ({ tematica: "general", nivel: "mezclado" as Nivel, turnos: 2, segundos: 60, cuantos: 2, nombres: ["", "", "", ""] });
  const deMimica = $state(nuevos());
  const deVetadas = $state(nuevos());
</script>

<script lang="ts">
  import { resultadoDeJuego } from "../motor/noche";
  import AccesosContenido from "./AccesosContenido.svelte";
  import { onDestroy, untrack } from "svelte";
  import { readable } from "svelte/store";
  import { crearVistaMimica, type VistaMimica } from "../compartido/mimica";
  import type { EstadoPantalla } from "../compartido/puente";
  import type { Decorado } from "../compartido/vista";
  import { alternarNombre, MAX_NOMBRE, repartirCaras, type Cara, type Grupo } from "../datos/grupo";
  import { type PalabraMimica } from "../datos/mimica";
  import type { TarjetaVetada } from "../datos/vetadas";
  import { claveDe } from "../datos/puntuaciones";
  import { crearMotorDe } from "../motor/motor";
  import {
    equipoEnJuego,
    MAX_SEGUNDOS_MIMICA,
    MAX_TURNOS,
    MIN_SEGUNDOS_MIMICA,
    MIN_TURNOS,
    mimicaInicial,
    reducirMimica
  } from "../motor/mimica";
  import { efectosDeMimica } from "./gestos";
  import Guardados from "./Guardados.svelte";
  import MesaMimica from "./MesaMimica.svelte";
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
    sesion: Pick<Sesion, "barajarMimica" | "barajarVetadas" | "apuntarVistas">;
    /** Mímica Contrarreloj o Palabras vetadas, que comparten reglas y pantalla. */
    juego?: "mimica" | "vetadas";
    /** Las del juego más las propias. */
    tematicas: readonly string[];
    grupo: Grupo;
    decorado: Decorado;
    sonar: Sonidos["tocar"];
    /** Lo que debe ver la pantalla grande, o null si no hay partida. */
    publicar: (vista: VistaMimica | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
  }
  const { juego = "mimica", noche, contenidos, sesion, tematicas, grupo, decorado, sonar, publicar, pantalla, alternarPantalla, alternarSilencio }: Props = $props();

  // svelte-ignore state_referenced_locally
  const elegidos = juego === "vetadas" ? deVetadas : deMimica;
  // svelte-ignore state_referenced_locally
  const vetadas = juego === "vetadas";
  const TEXTOS = vetadas
    ? { titulo: "Palabras vetadas", lema: "Explícala sin decir las palabras prohibidas", quien: "explica", que: "tus tarjetas" }
    : { titulo: "Mímica Contrarreloj", lema: "Represéntalo sin hablar antes de que se acabe el tiempo", quien: "representa", que: "tus palabras" };
  const barajar = (filtro: { tematica: string; nivel: Nivel }): (PalabraMimica | TarjetaVetada)[] =>
    vetadas ? sesion.barajarVetadas(filtro) : sesion.barajarMimica(filtro);

  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = tematicas[0]!;
  });
  const NIVELES: { valor: Nivel; nombre: string }[] = [
    { valor: "facil", nombre: "Fácil" },
    { valor: "mezclado", nombre: "Mezclado" },
    { valor: "dificil", nombre: "Difícil" }
  ];

  const motor = crearMotorDe(mimicaInicial(), reducirMimica, () => performance.now());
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
  let mazo = $state.raw<(PalabraMimica | TarjetaVetada)[]>([]);

  // ---- Preparar ----
  const escritos = $derived(elegidos.nombres.slice(0, elegidos.cuantos));
  const nombres = $derived(escritos.map((nombre, i) => nombre.trim().replace(/\s+/g, " ") || `Equipo ${i + 1}`));
  const repetido = $derived(new Set(nombres.map(claveDe)).size < nombres.length);
  const esElegido = (nombre: string) => escritos.some((n) => claveDe(n) === claveDe(nombre));

  function elegirGuardado(nombre: string) {
    elegidos.nombres = alternarNombre(elegidos.nombres, nombre);
    elegidos.cuantos = Math.max(elegidos.cuantos, elegidos.nombres.indexOf(nombre) + 1);
  }

  const filtro = () => ({ tematica: elegidos.tematica, nivel: elegidos.nivel });

  function preparar() {
    if (repetido) return;
    const caras = repartirCaras(grupo, nombres);
    // El orden se sortea en cada partida
    equipos = nombres
      .map((nombre, i) => ({ id: `e${i}`, nombre, cara: caras[i]! }))
      .map((e) => ({ e, orden: Math.random() }))
      .sort((a, b) => a.orden - b.orden)
      .map(({ e }) => e);
    mazo = barajar(filtro());
    const { turnos, segundos } = elegidos;
    motor.enviar({ tipo: "configurar", equipos: equipos.map((e) => e.id), turnos, segundos });
  }

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    preparar();
  }

  // ---- La partida ----
  const fase = $derived($partida.fase);
  const paso = $derived($partida.paso);
  const actuando = $derived(paso === "actuando" && fase === "jugando");
  const palabra = $derived(mazo[$partida.palabra] ?? null);
  const prohibidas = $derived(palabra && "vetadas" in palabra ? (palabra as TarjetaVetada).vetadas : null);
  const actua = $derived(equipos.find((e) => e.id === equipoEnJuego($partida)) ?? null);

  // Cada palabra que se enseña queda apuntada; si el mazo se acaba, se baraja otro detrás
  let apuntada = -1;
  $effect(() => {
    const numero = $partida.palabra;
    if (!actuando) return;
    untrack(() => {
      if (numero >= mazo.length - 5) mazo = [...mazo, ...barajar(filtro())];
      if (numero === apuntada || !mazo[numero]) return;
      apuntada = numero;
      sesion.apuntarVistas([mazo[numero].id]);
    });
  });

  function acertar() {
    motor.enviar({ tipo: "acierto" });
  }
  function vetar() {
    motor.enviar({ tipo: "vetada" });
  }
  function pasar() {
    const antes = $partida.pasadas.length;
    motor.enviar({ tipo: "pasar" });
    if ($partida.pasadas.length > antes) sonar({ tipo: "pasar", indice: 0 });
  }

  /** Las palabras del turno, para el repaso del presentador. */
  const delTurno = $derived([
    ...$partida.aciertos.map((n) => ({ n, acertada: true, vetada: false })),
    ...$partida.pasadas.map((n) => ({ n, acertada: false, vetada: false })),
    ...$partida.vetadas.map((n) => ({ n, acertada: false, vetada: true }))
  ].sort((a, b) => a.n - b.n));

  // ---- Lo que se ve ----
  const vista = $derived(crearVistaMimica($partida, equipos, mazo, decorado, juego));
  // El motor avisa diez veces por segundo: solo se publica si cambia algo de lo que se ve
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaMimica | null = null;
  $effect(() => {
    const ahora = JSON.parse(enTexto) as VistaMimica | null;
    untrack(() => publicar(ahora));
    if (ahora) for (const efecto of efectosDeMimica(previa, ahora)) sonar(efecto);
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
    if (tecla === "p" && (fase === "jugando" || fase === "pausa")) {
      motor.enviar({ tipo: fase === "jugando" ? "pausar" : "reanudar" });
    } else if (actuando && (tecla === "a" || tecla === "arrowright")) acertar();
    else if (actuando && (tecla === " " || tecla === "arrowleft")) pasar();
    else if (actuando && vetadas && tecla === "v") vetar();
    else if (tecla !== "enter") return;
    else if (fase === "listo") motor.enviar({ tipo: "empezar" });
    else if (fase === "pausa") motor.enviar({ tipo: "reanudar" });
    else if (paso === "preparado") motor.enviar({ tipo: "arrancar" });
    else if (paso === "resultado") motor.enviar({ tipo: "siguiente" });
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
      <h1 class="inicio__titulo inicio__titulo--largo">{TEXTOS.titulo}</h1>
      <p class="inicio__modo">{TEXTOS.lema}</p>
    </header>

    <fieldset class="campo">
      <legend class="campo__nombre">Equipos</legend>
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
        <label class="campo__nombre" for="tematica-mimica">Palabras</label>
        <select class="campo__entrada" id="tematica-mimica" bind:value={elegidos.tematica}>
          {#each tematicas as tematica (tematica)}
            <option value={tematica}>{conMayuscula(tematica)}</option>
          {/each}
        </select>
      </div>
      {#if contenidos}<AccesosContenido {...contenidos} que={TEXTOS.que} />{/if}
      <fieldset class="campo">
        <legend class="campo__nombre">Nivel</legend>
        <div class="opciones">
          {#each NIVELES as { valor, nombre } (valor)}
            <label class="opcion">
              <input class="visually-hidden" type="radio" name="nivel-mimica" value={valor} bind:group={elegidos.nivel} />
              {nombre}
            </label>
          {/each}
        </div>
      </fieldset>
    </div>
    <div class="inicio__fila">
      <div class="campo">
        <label class="campo__nombre" for="turnos-mimica">
          Turnos de cada equipo
          <span class="campo__valor">{elegidos.turnos}</span>
        </label>
        <input class="campo__deslizador" id="turnos-mimica" type="range" min={MIN_TURNOS} max={MAX_TURNOS} bind:value={elegidos.turnos} />
      </div>
      <div class="campo">
        <label class="campo__nombre" for="tiempo-mimica">
          Tiempo de cada turno
          <span class="campo__valor">{elegidos.segundos} s</span>
        </label>
        <input
          class="campo__deslizador"
          id="tiempo-mimica"
          type="range"
          min={MIN_SEGUNDOS_MIMICA}
          max={MAX_SEGUNDOS_MIMICA}
          step="10"
          bind:value={elegidos.segundos}
        />
      </div>
    </div>

    <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
      {pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande"}
    </button>
    <button class="btn btn--acierto" type="submit" disabled={repetido}>Jugar</button>
  </form>
{:else if vista}
  <div class="mimica__panel">
    <MesaMimica {vista} />

    <section class="tarjeta-mimica" data-paso={paso} data-color={actua?.cara.color} aria-live="polite">
      {#if fase === "fin"}
        <p class="tarjeta-mimica__ayuda">Partida terminada.</p>
      {:else if paso === "preparado"}
        <p class="tarjeta-mimica__ayuda">
          Que salga quien {TEXTOS.quien} de <strong>{actua?.nombre}</strong> y mire aquí. La {vetadas ? "tarjeta" : "palabra"} aparece al pulsar «¡Adelante!».
        </p>
      {:else if paso === "actuando" && palabra}
        <span class="tarjeta-mimica__categoria">{palabra.categoria}</span>
        {#key $partida.palabra}
          <strong class="tarjeta-mimica__palabra">{fase === "pausa" ? "En pausa" : palabra.palabra}</strong>
          {#if prohibidas && fase !== "pausa"}
            <ul class="tarjeta-mimica__vetadas" aria-label="Palabras vetadas">
              {#each prohibidas as v (v)}<li>{v}</li>{/each}
            </ul>
          {/if}
        {/key}
      {:else if paso === "resultado"}
        <ul class="tarjeta-mimica__repaso" aria-label="Palabras del turno">
          {#each delTurno as { n, acertada, vetada } (n)}
            <li data-acertada={acertada}>{mazo[n]?.palabra}{vetada ? " (vetada, −1)" : ""}</li>
          {/each}
          {#if palabra}<li data-aire="true">{palabra.palabra} (sin acabar)</li>{/if}
        </ul>
      {/if}
    </section>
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
        {@render boton("¡Adelante!", "Intro", "btn--acierto", () => motor.enviar({ tipo: "arrancar" }))}
      {:else if paso === "actuando"}
        {@render boton("Pasar", "Espacio", "btn--pasar", pasar)}
        {#if vetadas}{@render boton("¡Vetada!", "V", "btn--fallo", vetar)}{/if}
        {@render boton("¡Acertada!", "A", "btn--acierto", acertar)}
      {:else}
        {@render boton($partida.turno + 1 < ($partida.empatados?.length ?? $partida.turnos * equipos.length) ? "Siguiente equipo" : "Ver el resultado", "Intro", "btn--acierto", () => motor.enviar({ tipo: "siguiente" }))}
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
