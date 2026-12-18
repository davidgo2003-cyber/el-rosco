<script module lang="ts">
  // Se conservan al salir y volver, hasta que se cierra la app
  const elegidos = $state({ tematica: "general", rondas: 1, bombas: 3, segundos: 60, cuantos: 2, nombres: ["", "", "", ""] });
</script>

<script lang="ts">
  import { resultadoDeJuego } from "../motor/noche";
  import AccesosContenido from "./AccesosContenido.svelte";
  import { onDestroy, untrack } from "svelte";
  import { readable } from "svelte/store";
  import { crearVistaDesactiva, type VistaDesactiva } from "../compartido/desactiva";
  import type { EstadoPantalla } from "../compartido/puente";
  import type { Decorado } from "../compartido/vista";
  import { TEMATICA_GENERAL, type Nivel } from "../datos/banco";
  import { alternarNombre, MAX_NOMBRE, repartirCaras, type Cara, type Grupo } from "../datos/grupo";
  import type { Pregunta } from "../datos/pregunta";
  import { claveDe } from "../datos/puntuaciones";
  import {
    cablesDe,
    desactivaInicial,
    equipoConBomba,
    MAX_BOMBAS,
    MAX_DESACTIVA,
    MAX_RONDAS_BOMBA,
    MAX_SEGUNDOS_BOMBA,
    MIN_BOMBAS,
    MIN_RONDAS_BOMBA,
    MIN_SEGUNDOS_BOMBA,
    reducirDesactiva,
    turnosDe,
    valorDe
  } from "../motor/desactiva";
  import { crearMotorDe } from "../motor/motor";
  import { efectosDeDesactiva } from "./cables";
  import Guardados from "./Guardados.svelte";
  import MesaDesactiva from "./MesaDesactiva.svelte";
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
    publicar: (vista: VistaDesactiva | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
  }
  const { noche, contenidos, sesion, tematicas, grupo, decorado, sonar, publicar, pantalla, alternarPantalla, alternarSilencio }: Props = $props();

  const TANDA = 10;
  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = TEMATICA_GENERAL;
  });

  /** Cada bomba es más difícil que la anterior. */
  const nivelDe = (bomba: number): Nivel => (bomba === 0 ? "facil" : bomba === 1 ? "mezclado" : "dificil");

  const motor = crearMotorDe(desactivaInicial(), reducirDesactiva, () => performance.now());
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

  // ---- Preparar ----
  const escritos = $derived(elegidos.nombres.slice(0, elegidos.cuantos));
  const nombres = $derived(escritos.map((nombre, i) => nombre.trim().replace(/\s+/g, " ") || `Equipo ${i + 1}`));
  const repetido = $derived(new Set(nombres.map(claveDe)).size < nombres.length);
  const esElegido = (nombre: string) => escritos.some((n) => claveDe(n) === claveDe(nombre));

  function elegirGuardado(nombre: string) {
    elegidos.nombres = alternarNombre(elegidos.nombres, nombre);
    elegidos.cuantos = Math.max(elegidos.cuantos, elegidos.nombres.indexOf(nombre) + 1);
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
    preguntas = [];
    const { rondas, bombas, segundos } = elegidos;
    motor.enviar({ tipo: "configurar", equipos: equipos.map((e) => e.id), rondas, bombas, segundos });
  }

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    preparar();
  }

  // ---- Las preguntas ----
  let preguntas = $state.raw<readonly Pregunta[]>([]);
  const fase = $derived($partida.fase);
  const paso = $derived($partida.paso);
  const corre = $derived(paso === "desactivando");
  const pregunta = $derived(corre ? (preguntas[$partida.pregunta] ?? null) : null);
  const actua = $derived(equipos.find((e) => e.id === equipoConBomba($partida)) ?? null);

  // Al arrancar cada bomba, las preguntas que quedan se cambian por otras de su nivel
  let bombaPreparada = "";
  let apuntada = -1;
  $effect(() => {
    const { pregunta: numero, bomba, turno } = $partida;
    if (!corre) return;
    untrack(() => {
      const clave = `${turno}-${bomba}`;
      if (clave !== bombaPreparada) {
        bombaPreparada = clave;
        preguntas = preguntas.slice(0, numero);
      }
      while (preguntas.length <= numero + 1) {
        const usadas = new Set(preguntas.map((p) => p.id));
        const tanda = sesion.sortearRapidas(TANDA, { tematica: elegidos.tematica, nivel: nivelDe(bomba) });
        const nuevas = tanda.filter((p) => !usadas.has(p.id));
        preguntas = [...preguntas, ...(nuevas.length > 0 ? nuevas : tanda)];
      }
      if (numero === apuntada) return;
      apuntada = numero;
      sesion.apuntarVistas([preguntas[numero]!.id]);
    });
  });

  // ---- Lo que se ve ----
  const vista = $derived(crearVistaDesactiva($partida, equipos, decorado));
  // El motor avisa diez veces por segundo: solo se publica si cambia algo de lo que se ve
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaDesactiva | null = null;
  $effect(() => {
    const ahora = JSON.parse(enTexto) as VistaDesactiva | null;
    untrack(() => publicar(ahora));
    if (ahora) for (const efecto of efectosDeDesactiva(previa, ahora)) sonar(efecto);
    previa = ahora;
  });

  const desconectar = conectarReloj(motor);
  onDestroy(() => {
    desconectar();
    publicar(null);
  });

  const quedan = $derived(turnosDe($partida) - $partida.turno - 1);
  const textoSiguiente = $derived(
    paso === "desactivada" && $partida.bomba + 1 < $partida.bombas
      ? "Siguiente bomba"
      : quedan > 0
        ? "Siguiente equipo"
        : "Ver el resultado"
  );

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
    const enJuego = fase === "jugando" && corre;
    if (tecla === "p" && (fase === "jugando" || fase === "pausa")) {
      motor.enviar({ tipo: fase === "jugando" ? "pausar" : "reanudar" });
    } else if (enJuego && (tecla === "a" || tecla === "arrowright")) motor.enviar({ tipo: "acierto" });
    else if (enJuego && (tecla === "f" || tecla === "arrowleft")) motor.enviar({ tipo: "fallo" });
    else if (tecla !== "enter") return;
    else if (fase === "listo") motor.enviar({ tipo: "empezar" });
    else if (fase === "pausa") motor.enviar({ tipo: "reanudar" });
    else if (paso === "preparada") motor.enviar({ tipo: "arrancar" });
    else if (paso === "desactivada" || paso === "explotada") motor.enviar({ tipo: "siguiente" });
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
      <h1 class="inicio__titulo inicio__titulo--largo">Desactiva la Bomba</h1>
      <p class="inicio__modo">Cada acierto corta un cable. Cada bomba, más difícil</p>
    </header>

    <fieldset class="campo">
      <legend class="campo__nombre">Equipos</legend>
      <div class="opciones">
        {#each { length: MAX_DESACTIVA }, i (i)}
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
        <label class="campo__nombre" for="tematica-bomba">Temática</label>
        <select class="campo__entrada" id="tematica-bomba" bind:value={elegidos.tematica}>
          {#each tematicas as tematica (tematica)}
            <option value={tematica}>{conMayuscula(tematica)}</option>
          {/each}
        </select>
      </div>
      {#if contenidos}<AccesosContenido {...contenidos} />{/if}
      <div class="campo">
        <label class="campo__nombre" for="bombas-bomba">
          Bombas por turno
          <span class="campo__valor">{elegidos.bombas}</span>
        </label>
        <input class="campo__deslizador" id="bombas-bomba" type="range" min={MIN_BOMBAS} max={MAX_BOMBAS} bind:value={elegidos.bombas} />
      </div>
    </div>
    <div class="inicio__fila">
      <div class="campo">
        <label class="campo__nombre" for="rondas-bomba">
          Turnos de cada equipo
          <span class="campo__valor">{elegidos.rondas}</span>
        </label>
        <input class="campo__deslizador" id="rondas-bomba" type="range" min={MIN_RONDAS_BOMBA} max={MAX_RONDAS_BOMBA} bind:value={elegidos.rondas} />
      </div>
      <div class="campo">
        <label class="campo__nombre" for="tiempo-bomba">
          Tiempo de cada bomba
          <span class="campo__valor">{elegidos.segundos} s</span>
        </label>
        <input
          class="campo__deslizador"
          id="tiempo-bomba"
          type="range"
          min={MIN_SEGUNDOS_BOMBA}
          max={MAX_SEGUNDOS_BOMBA}
          step="10"
          bind:value={elegidos.segundos}
        />
      </div>
    </div>
    <p class="campo__ayuda">
      La primera bomba tiene 3 cables y vale 1 punto; cada una tiene un cable más y vale un punto más. Las preguntas van de fáciles a difíciles.
    </p>

    <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
      {pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande"}
    </button>
    <button class="btn btn--acierto" type="submit" disabled={repetido}>Jugar</button>
  </form>
{:else if vista}
  <div class="mimica__panel">
    <MesaDesactiva {vista} />

    <section class="tarjeta-mimica tarjeta-bomba" data-paso={corre ? "actuando" : paso} data-color={actua?.cara.color} aria-live="polite">
      {#if fase === "fin"}
        <p class="tarjeta-mimica__ayuda">Partida terminada.</p>
      {:else if paso === "preparada"}
        <p class="tarjeta-mimica__ayuda">
          Bomba de <strong>{actua?.nombre}</strong>: {cablesDe($partida.bomba)} cables y vale {valorDe($partida.bomba)}. La primera pregunta sale al pulsar «¡A por ella!».
        </p>
      {:else if pregunta}
        <span class="tarjeta-mimica__categoria">
          {pregunta.tipo === "empieza" ? "Empieza por" : "Contiene la"} {pregunta.letra}
        </span>
        {#key $partida.pregunta}
          <p class="tarjeta-bomba__definicion">{fase === "pausa" ? "En pausa" : pregunta.definicion}</p>
        {/key}
        <strong class="tarjeta-bomba__respuesta">{pregunta.respuesta}</strong>
      {:else}
        <p class="tarjeta-mimica__ayuda">
          {paso === "desactivada" ? "¡Bomba desactivada!" : "La bomba ha explotado."}
        </p>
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
      {:else if paso === "preparada"}
        {@render boton("¡A por ella!", "Intro", "btn--acierto", () => motor.enviar({ tipo: "arrancar" }))}
      {:else if corre}
        {@render boton("Fallo", "F", "btn--fallo", () => motor.enviar({ tipo: "fallo" }))}
        {@render boton("Acierto", "A", "btn--acierto", () => motor.enviar({ tipo: "acierto" }))}
      {:else}
        {@render boton(textoSiguiente, "Intro", "btn--acierto", () => motor.enviar({ tipo: "siguiente" }))}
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
