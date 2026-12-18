<script module lang="ts">
  import type { Filtro } from "../datos/banco";

  // Se conservan al salir y volver, hasta que se cierra la app
  const elegidos = $state<
    Filtro & { preguntas: number; resta: boolean; con: "moviles" | "teclas"; cuantos: number; nombres: string[] }
  >({
    tematica: "general",
    nivel: "mezclado",
    preguntas: 10,
    resta: true,
    con: "moviles",
    cuantos: 2,
    nombres: ["", "", "", ""]
  });
</script>

<script lang="ts">
  import { resultadoDeJuego } from "../motor/noche";
  import AccesosContenido from "./AccesosContenido.svelte";
  import { onDestroy, untrack } from "svelte";
  import { readable } from "svelte/store";
  import type { VistaPulsadores } from "../compartido/minijuegos";
  import type { SalaMoviles as EstadoSala } from "../compartido/moviles";
  import { crearPartidaPulsadores, type FasePulsadores } from "../compartido/pulsadores";
  import type { EstadoPantalla } from "../compartido/puente";
  import type { Decorado } from "../compartido/vista";
  import { TEMATICA_GENERAL } from "../datos/banco";
  import { alternarNombre, caraDe, MAX_NOMBRE, repartirCaras, type Cara, type Grupo } from "../datos/grupo";
  import type { Pregunta } from "../datos/pregunta";
  import { claveDe } from "../datos/puntuaciones";
  import { crearMotorDe } from "../motor/motor";
  import { MAX_PULSADORES, MIN_PULSADORES, pulsadoresInicial, reducirPulsadores } from "../motor/pulsadores";
  import Guardados from "./Guardados.svelte";
  import MesaPulsadores from "./MesaPulsadores.svelte";
  import { efectosDePulsadores } from "./pulsos";
  import { conectarReloj } from "./reloj";
  import SalaMoviles from "./SalaMoviles.svelte";
  import type { Sesion } from "./sesion";
  import type { Sonidos } from "./sonidos";
  import { accionDeTecla, esTeclaSilencio } from "./teclado";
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
    /** Lo que debe ver la pantalla grande, o null si no hay nada que enseñar. */
    publicar: (vista: VistaPulsadores | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
    volver: () => void;
  }
  const { noche, contenidos, sesion, tematicas, grupo, decorado, sonar, publicar, pantalla, alternarPantalla, alternarSilencio, volver }: Props =
    $props();

  const TANDA = 10;
  /** Separadas en el teclado, para que no se estorben las manos. No pueden ser las del presentador. */
  const TECLAS = ["1", "4", "7", "0"] as const;

  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = TEMATICA_GENERAL;
  });

  const motor = crearMotorDe(pulsadoresInicial(), reducirPulsadores, () => performance.now());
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
    const resultado = resultadoDeJuego($partida, nombres.map((n) => participantes.find((x) => x.nombre === n)?.id ?? ""));
    if (resultado) noche?.terminar(resultado);
  }
  const fase = $derived($partida.fase);
  const puente = window.presentador;

  // ---- La sala ----
  let sala = $state.raw<EstadoSala | null>(null);
  /** Si el ordenador tiene varias redes, cuál se enseña. */
  let elegida = $state(0);
  const direccion = $derived(sala?.direcciones[elegida % Math.max(1, sala.direcciones.length)]);
  const conMoviles = $derived(elegidos.con === "moviles");
  $effect(() => {
    if (conMoviles) {
      // En la noche, cada móvil elige su equipo en vez de escribir un nombre
      if (noche) puente?.fijarEquiposSala(noche.equipos);
      puente?.abrirSala();
    } else puente?.cerrarSala();
  });

  const bajas = [
    puente?.alCambiarSala((nueva) => {
      const antes = sala?.jugadores ?? [];
      const saluda = nueva.jugadores.some((j) => j.saludos > (antes.find((a) => a.id === j.id)?.saludos ?? 0));
      if (nueva.jugadores.length > antes.length) sonar({ tipo: "entrar" });
      else if (saluda) sonar({ tipo: "mover" });
      sala = nueva;
      for (const { id } of antes) {
        if (!nueva.jugadores.some((j) => j.id === id)) motor.enviar({ tipo: "abandonar", jugador: id });
      }
    }),
    puente?.alPulsarMovil(({ id, numero }) => motor.enviar({ tipo: "pulsar", jugador: id, numero }))
  ];
  const desconectar = conectarReloj(motor);
  onDestroy(() => {
    desconectar();
    for (const baja of bajas) baja?.();
    puente?.cerrarSala();
    if (noche) puente?.fijarEquiposSala(null);
    publicar(null);
  });

  // ---- Con teclas ----
  const escritos = $derived(elegidos.nombres.slice(0, elegidos.cuantos));
  const nombres = $derived(escritos.map((nombre, i) => nombre.trim().replace(/\s+/g, " ") || `Jugador ${i + 1}`));
  const repetido = $derived(new Set(nombres.map(claveDe)).size < nombres.length);
  const esElegido = (nombre: string) => escritos.some((n) => claveDe(n) === claveDe(nombre));

  function elegirGuardado(nombre: string) {
    elegidos.nombres = alternarNombre(elegidos.nombres, nombre);
    elegidos.cuantos = Math.max(elegidos.cuantos, elegidos.nombres.indexOf(nombre) + 1);
  }

  // ---- La partida ----
  /** Quien se va a media partida sigue saliendo con su nombre. */
  let participantes = $state.raw<readonly { id: string; nombre: string; cara: Cara }[]>([]);
  let jueganConTeclas = $state(false);
  let preguntas = $state.raw<readonly Pregunta[]>([]);
  const pregunta = $derived(preguntas[$partida.numero]);

  /** Saca la pregunta que toca y dice cuánto vale. El desempate puede necesitar más de las previstas. */
  function preparar(numero: number): number {
    while (preguntas.length <= numero) {
      const usadas = new Set(preguntas.map((p) => p.id));
      const tanda = sesion.sortearRapidas(TANDA, $state.snapshot(elegidos));
      const nuevas = tanda.filter((p) => !usadas.has(p.id));
      preguntas = [...preguntas, ...(nuevas.length > 0 ? nuevas : tanda)];
    }
    const { id, dificultad } = preguntas[numero]!;
    sesion.apuntarVistas([id]);
    return numero === elegidos.preguntas - 1 ? dificultad * 2 : dificultad;
  }

  const listos = $derived(conMoviles ? (sala?.jugadores.length ?? 0) : elegidos.cuantos);
  // En la noche, con los móviles, hace falta uno por equipo
  const faltan = $derived(noche && conMoviles ? noche.equipos.length - listos : 0);
  const sePuede = $derived(
    listos >= MIN_PULSADORES && listos <= MAX_PULSADORES && (conMoviles || !repetido) && faltan === 0
  );

  function empezar() {
    if (!sePuede) return;
    const quienes = conMoviles
      ? sala!.jugadores.map(({ id, nombre }) => ({ id, nombre }))
      : nombres.map((nombre, i) => ({ id: TECLAS[i]!, nombre }));
    const caras = repartirCaras(grupo, quienes.map((j) => j.nombre));
    participantes = quienes.map((j, i) => ({ ...j, cara: caras[i]! }));
    jueganConTeclas = !conMoviles;
    preguntas = [];
    const { preguntas: total, resta } = elegidos;
    motor.enviar({ tipo: "configurar", jugadores: quienes.map((j) => j.id), total, resta, valor: preparar(0) });
    motor.enviar({ tipo: "empezar" });
  }

  function siguiente() {
    const { fase, paso, numero } = motor.obtenerEstado();
    if (fase === "jugando" && paso === "resultado") motor.enviar({ tipo: "siguiente", valor: preparar(numero + 1) });
  }

  // ---- Lo que se ve ----
  const enJuego = $derived.by(() => {
    if (fase === "configuracion") return null;
    const conectados = new Set(sala?.jugadores.filter((j) => j.conectado).map((j) => j.id));
    return crearPartidaPulsadores($partida, pregunta, (id) => {
      const { nombre, cara } = participantes.find((j) => j.id === id)!;
      return { nombre, cara, conectado: jueganConTeclas || conectados.has(id) };
    });
  });
  const vista = $derived.by((): VistaPulsadores | null => {
    if (enJuego) return { minijuego: "pulsadores", decorado, fase: fase as FasePulsadores, sala: null, partida: enJuego };
    if (!conMoviles || !sala?.abierta || !direccion) return null;
    const jugadores = sala.jugadores.map(({ nombre, conectado, saludos }) => ({
      nombre,
      cara: caraDe(grupo, nombre),
      conectado,
      saludos
    }));
    return {
      minijuego: "pulsadores",
      decorado,
      fase: "listo",
      sala: { direccion, codigo: sala.codigo, plazas: sala.plazas, jugadores },
      partida: null
    };
  });

  // El motor avisa diez veces por segundo: solo se publica si cambia algo de lo que se ve
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaPulsadores | null = null;
  $effect(() => {
    const actual = JSON.parse(enTexto) as VistaPulsadores | null;
    untrack(() => publicar(actual));
    if (actual) for (const efecto of efectosDePulsadores(previa, actual)) sonar(efecto);
    previa = actual;
  });
  const envio = $derived(
    JSON.stringify(enJuego && { juego: "pulsadores", decorado, fase, ids: $partida.jugadores.map((j) => j.id), partida: enJuego })
  );
  $effect(() => puente?.publicarPartida(JSON.parse(envio)));

  function alPulsarTecla(evento: KeyboardEvent) {
    if (fase === "configuracion") return;
    if (esTeclaSilencio(evento)) {
      if (!evento.repeat) alternarSilencio();
      return;
    }
    const conModificador = evento.ctrlKey || evento.altKey || evento.metaKey;
    // Por su sitio en el teclado, para que valga también el bloque de números
    const numero = evento.code.replace(/^(Digit|Numpad)/, "");
    if (jueganConTeclas && !conModificador && (TECLAS as readonly string[]).includes(numero)) {
      evento.preventDefault();
      if (!evento.repeat) motor.enviar({ tipo: "pulsar", jugador: numero, numero: $partida.numero });
      return;
    }
    // Intro sobre un botón enfocado ya lo pulsa el navegador
    if (evento.key === "Enter" && evento.target instanceof HTMLButtonElement) return;
    const { paso } = $partida;
    if (fase === "jugando" && !conModificador && (evento.key === "Enter" || evento.key === " ")) {
      evento.preventDefault();
      if (evento.repeat) return;
      if (paso === "leyendo") motor.enviar({ tipo: "abrir" });
      else if (paso === "resultado") siguiente();
      return;
    }
    if (fase === "jugando" && !conModificador && evento.key.toLowerCase() === "n" && !evento.repeat) {
      motor.enviar({ tipo: "nadie" });
      return;
    }
    const accion = accionDeTecla(evento, fase);
    if (!accion || evento.repeat) return;
    evento.preventDefault();
    if (accion.tipo === "deshacer") motor.enviar({ tipo: "corregir" });
    else if (accion.tipo === "acierto" || accion.tipo === "fallo" || accion.tipo === "pausar" || accion.tipo === "reanudar") {
      motor.enviar({ tipo: accion.tipo });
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

{#if enJuego}
  <MesaPulsadores
    partida={enJuego}
    fase={fase as FasePulsadores}
    secreto={fase !== "fin" && $partida.paso !== "resultado" ? pregunta : undefined}
    teclas={jueganConTeclas ? TECLAS : undefined}
    quitar={jueganConTeclas ? undefined : (sitio) => puente?.quitarJugador($partida.jugadores[sitio]!.id)}
  />
  <div class="controles" role="group" aria-label="Controles del presentador">
    <div class="controles__fila controles__fila--principal">
      {#if fase === "fin"}
        {#if noche}
          {@render boton("Ver el recuento de la noche", "", "btn--acierto", acabarNoche)}
        {:else}
          {@render boton("Jugar otra vez", "", "btn--acierto", empezar, sePuede)}
        {/if}
      {:else if fase === "pausa"}
        {@render boton("Continuar", "P", "btn--acierto", () => motor.enviar({ tipo: "reanudar" }))}
      {:else if $partida.paso === "leyendo"}
        {@render boton("Abrir los pulsadores", "Espacio", "btn--pasar", () => motor.enviar({ tipo: "abrir" }))}
      {:else if $partida.paso === "abierto"}
        {@render boton("Nadie la sabe", "N", "btn--menor", () => motor.enviar({ tipo: "nadie" }))}
      {:else if $partida.paso === "responde"}
        {@render boton("Fallo", "F  ←", "btn--fallo", () => motor.enviar({ tipo: "fallo" }))}
        {@render boton("Acierto", "A  →", "btn--acierto", () => motor.enviar({ tipo: "acierto" }))}
      {:else}
        {@render boton("Siguiente", "Intro", "btn--acierto", siguiente)}
      {/if}
    </div>
    <div class="controles__fila">
      {@render boton("Corregir la última", "Ctrl+Z", "btn--menor", () => motor.enviar({ tipo: "corregir" }), $partida.antes !== null)}
      {#if fase === "jugando"}
        {@render boton("Pausa", "P", "btn--menor", () => motor.enviar({ tipo: "pausar" }))}
      {:else}
        {@render boton(pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande", "", "btn--menor", alternarPantalla)}
        {@render boton(jueganConTeclas ? "Volver al inicio" : "Volver a la sala", "", "btn--menor", () => motor.enviar({ tipo: "volver" }))}
      {/if}
    </div>
  </div>
{:else}
  <section class="inicio inicio--sala">
    <h1 class="inicio__titulo inicio__titulo--largo">Pulsadores</h1>

    <div class="opciones" role="radiogroup" aria-label="Con qué se pulsa">
      {#each [{ valor: "moviles", texto: "Con los móviles", detalle: "Hasta 8 jugadores" }, { valor: "teclas", texto: "Con el teclado", detalle: "Hasta 4, sin wifi" }] as const as { valor, texto, detalle } (valor)}
        <label class="opcion">
          <input class="visually-hidden" type="radio" name="con" value={valor} bind:group={elegidos.con} />
          {texto}
          <span class="opcion__detalle">{detalle}</span>
        </label>
      {/each}
    </div>

    {#if !conMoviles}
      <div class="inicio__equipos">
        {#each { length: elegidos.cuantos }, i (i)}
          <label class="con-tecla">
            <kbd class="atril__tecla">{TECLAS[i]}</kbd>
            <input
              class="campo__entrada"
              type="text"
              maxlength={MAX_NOMBRE}
              spellcheck="false"
              placeholder="Jugador {i + 1}"
              aria-label="Nombre del jugador {i + 1}, que pulsa con el {TECLAS[i]}"
              bind:value={elegidos.nombres[i]}
            />
          </label>
        {/each}
      </div>
      <Guardados guardados={[...grupo.jugadores, ...grupo.equipos]} {esElegido} pulsar={elegirGuardado} />
      {#if repetido}<p class="campo__ayuda" role="alert">Hay dos jugadores con el mismo nombre.</p>{/if}
    {:else if vista?.sala && sala}
      <SalaMoviles sala={vista.sala} quitar={(sitio) => puente?.quitarJugador(sala!.jugadores[sitio]!.id)} />
    {:else if sala?.error}
      <p class="sala__aviso" role="alert">No se ha podido abrir la sala. Cierra otras copias del juego y vuelve a probar.</p>
      <button class="btn btn--menor" type="button" onclick={() => puente?.abrirSala()}>Volver a probar</button>
    {:else if sala?.abierta}
      <p class="sala__aviso" role="alert">Este ordenador no está conectado a ninguna red. Conéctalo al wifi o jugad con el teclado.</p>
    {:else}
      <p class="sala__aviso">Abriendo la sala…</p>
    {/if}

    <div class="sala__ajustes" data-cuantos={conMoviles ? 4 : 5}>
      {#if !conMoviles}
        <label class="campo">
          <span class="campo__nombre">Jugadores</span>
          <select class="campo__entrada" bind:value={elegidos.cuantos}>
            {#each [2, 3, 4] as n (n)}<option value={n}>{n}</option>{/each}
          </select>
        </label>
      {/if}
      <label class="campo">
        <span class="campo__nombre">Temática</span>
        <select class="campo__entrada" bind:value={elegidos.tematica}>
          {#each tematicas as tematica (tematica)}<option value={tematica}>{conMayuscula(tematica)}</option>{/each}
        </select>
      </label>
      {#if contenidos}<AccesosContenido {...contenidos} />{/if}
      <label class="campo">
        <span class="campo__nombre">Dificultad</span>
        <select class="campo__entrada" bind:value={elegidos.nivel}>
          <option value="facil">Fácil</option>
          <option value="mezclado">Mezclado</option>
          <option value="dificil">Difícil</option>
        </select>
      </label>
      <label class="campo">
        <span class="campo__nombre">Preguntas</span>
        <select class="campo__entrada" bind:value={elegidos.preguntas}>
          {#each [10, 15, 20] as n (n)}<option value={n}>{n}</option>{/each}
        </select>
      </label>
      <label class="campo">
        <span class="campo__nombre">Al fallar</span>
        <select class="campo__entrada" bind:value={elegidos.resta}>
          <option value={true}>Resta 1</option>
          <option value={false}>No resta</option>
        </select>
      </label>
    </div>

    <button class="btn btn--acierto" type="button" disabled={!sePuede} onclick={empezar}>
      {faltan > 0 ? `Falta el móvil de ${faltan === 1 ? "un equipo" : `${faltan} equipos`}` : listos < MIN_PULSADORES ? "Faltan jugadores" : "Empezar"}
    </button>
    {#if conMoviles && sala?.abierta && sala.jugadores.length === 0}
      <p class="campo__ayuda">
        ¿No se abre en el móvil? Comprueba que está en este mismo wifi y que Windows tiene permiso para la red.
        {#if sala.direcciones.length > 1}
          <button class="enlace" type="button" onclick={() => elegida++}>Probar con otra dirección</button>
        {/if}
      </p>
    {/if}

    <div class="sala__botones">
      <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
        {pantalla.abierta ? "Cerrar pantalla grande" : "Abrir en la tele"}
      </button>
      <!-- Sin sala, ya está el botón de arriba -->
      {#if conMoviles}<button class="btn btn--menor" type="button" onclick={volver}>Volver</button>{/if}
    </div>
  </section>
{/if}
