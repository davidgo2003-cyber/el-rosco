<script module lang="ts">
  import type { Filtro } from "../datos/banco";

  // Se conservan al salir y volver, hasta que se cierra la app
  const elegidos = $state<Filtro & { vidas: number; segundos: number }>({
    tematica: "general",
    nivel: "mezclado",
    vidas: 3,
    segundos: 20
  });
</script>

<script lang="ts">
  import AccesosContenido from "./AccesosContenido.svelte";
  import { onDestroy } from "svelte";
  import { readable } from "svelte/store";
  import { crearPartidaMecha, type FaseMecha, type Intento } from "../compartido/mecha";
  import type { VistaMecha } from "../compartido/minijuegos";
  import type { SalaMoviles as EstadoSala } from "../compartido/moviles";
  import type { EstadoPantalla } from "../compartido/puente";
  import type { Cara } from "../datos/grupo";
  import type { Decorado } from "../compartido/vista";
  import { TEMATICA_GENERAL } from "../datos/banco";
  import { esCorrecta } from "../datos/correccion";
  import type { Pregunta } from "../datos/pregunta";
  import { MAX_JUGADORES, mechaInicial, MIN_JUGADORES, reducirMecha } from "../motor/mecha";
  import { crearMotorDe } from "../motor/motor";
  import { efectosDeMecha } from "./mechas";
  import MesaMecha from "./MesaMecha.svelte";
  import { conectarReloj } from "./reloj";
  import SalaMoviles from "./SalaMoviles.svelte";
  import type { Sesion } from "./sesion";
  import type { Sonidos } from "./sonidos";
  import { accionDeTecla, esTeclaSilencio } from "./teclado";
  import { conMayuscula } from "./texto";

  interface Props {
    /** Abrir el editor de su contenido o crearlo con IA. */
    contenidos?: { editar: () => void; crearConIA: () => void };
    sesion: Pick<Sesion, "sortearRapidas" | "apuntarVistas">;
    tematicas: readonly string[];
    decorado: Decorado;
    /** Avatar de quien entra con el nombre de un jugador guardado. */
    caraDe: (nombre: string) => Cara | null;
    sonar: Sonidos["tocar"];
    publicar: (vista: VistaMecha | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
    volver: () => void;
  }
  const { contenidos, sesion, tematicas, decorado, caraDe, sonar, publicar, pantalla, alternarPantalla, alternarSilencio, volver }: Props =
    $props();

  const TANDA = 10;

  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = TEMATICA_GENERAL;
  });

  // ---- La sala ----
  let sala = $state.raw<EstadoSala | null>(null);
  /** Si el ordenador tiene varias redes, cuál se enseña. */
  let elegida = $state(0);
  const puente = window.presentador;
  const direccion = $derived(sala?.direcciones[elegida % Math.max(1, sala.direcciones.length)]);

  // ---- La partida ----
  const motor = crearMotorDe(mechaInicial(), reducirMecha, () => performance.now());
  let preguntas = $state.raw<readonly Pregunta[]>([]);
  let intento = $state.raw<Intento | null>(null);
  /** Quien se va a media partida sigue saliendo en la mesa con su nombre. */
  let nombres = $state.raw<ReadonlyMap<string, string>>(new Map());
  /** Con los que se empezó, aunque después se cambien los ajustes. */
  let vidas = $state(elegidos.vidas);

  /** No se sabe cuántas harán falta: se sortean por tandas, siempre una por delante. */
  function asegurar(numero: number) {
    while (preguntas.length <= numero + 1) {
      const usadas = new Set(preguntas.map((p) => p.id));
      const tanda = sesion.sortearRapidas(TANDA, $state.snapshot(elegidos));
      const nuevas = tanda.filter((p) => !usadas.has(p.id));
      preguntas = [...preguntas, ...(nuevas.length > 0 ? nuevas : tanda)];
    }
  }
  let apuntada = -1;
  const dejarDePreparar = motor.suscribir(({ fase, pregunta }) => {
    if (fase !== "jugando") return;
    asegurar(pregunta);
    if (pregunta === apuntada) return;
    apuntada = pregunta;
    sesion.apuntarVistas([preguntas[pregunta]!.id]);
  });
  const partida = readable(motor.obtenerEstado(), (avisar) => motor.suscribir(avisar));
  const fase = $derived($partida.fase);
  const enMarcha = $derived(fase === "jugando" || fase === "pausa");

  function empezar() {
    const participantes = sala?.jugadores ?? [];
    if (participantes.length < MIN_JUGADORES) return;
    // Un orden distinto cada vez, para que no empiece siempre el mismo
    const ids = participantes
      .map(({ id }) => ({ id, orden: Math.random() }))
      .sort((a, b) => a.orden - b.orden)
      .map(({ id }) => id);
    nombres = new Map(participantes.map((j) => [j.id, j.nombre]));
    vidas = elegidos.vidas;
    preguntas = [];
    intento = null;
    apuntada = -1;
    motor.enviar({ tipo: "configurar", jugadores: ids, vidas, duracionMs: elegidos.segundos * 1000 });
    motor.enviar({ tipo: "empezar" });
  }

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
    puente?.alResponderMovil(({ id, numero, texto }) => {
      motor.enviar({ tipo: "tick" });
      const { fase, turno, jugadores, pregunta, esperaMs } = motor.obtenerEstado();
      const vale = fase === "jugando" && turno !== null && jugadores[turno]?.id === id && pregunta === numero && esperaMs <= 0;
      if (!vale) return;
      if (esCorrecta(texto, preguntas[pregunta]!)) motor.enviar({ tipo: "acierto", jugador: id, pregunta });
      else intento = { pregunta, numero: (intento?.numero ?? 0) + 1, texto };
    })
  ];
  puente?.abrirSala();

  const desconectar = conectarReloj(motor);
  onDestroy(() => {
    desconectar();
    dejarDePreparar();
    for (const baja of bajas) baja?.();
    puente?.cerrarSala();
    publicar(null);
  });

  // ---- Lo que se ve ----
  const enJuego = $derived.by(() => {
    if (fase === "configuracion") return null;
    const conectados = new Set(sala?.jugadores.filter((j) => j.conectado).map((j) => j.id));
    return crearPartidaMecha(
      $partida,
      vidas,
      preguntas,
      (id) => ({ nombre: nombres.get(id) ?? "", cara: caraDe(nombres.get(id) ?? ""), conectado: conectados.has(id) }),
      intento
    );
  });
  const vista = $derived.by((): VistaMecha | null => {
    if (enJuego) return { minijuego: "mecha", decorado, fase: fase as FaseMecha, sala: null, partida: enJuego };
    if (!sala?.abierta || !direccion) return null;
    const jugadores = sala.jugadores.map(({ nombre, conectado, saludos }) => ({ nombre, cara: caraDe(nombre), conectado, saludos }));
    return { minijuego: "mecha", decorado, fase: "listo", sala: { direccion, codigo: sala.codigo, plazas: sala.plazas, jugadores }, partida: null };
  });

  // El motor avisa diez veces por segundo: solo se publica si cambia algo de lo que se ve
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaMecha | null = null;
  $effect(() => {
    const actual = JSON.parse(enTexto) as VistaMecha | null;
    publicar(actual);
    if (actual) for (const efecto of efectosDeMecha(previa, actual)) sonar(efecto);
    previa = actual;
  });
  const envio = $derived(
    JSON.stringify(
      enJuego && {
        decorado,
        fase,
        ids: $partida.jugadores.map((j) => j.id),
        partida: enJuego,
        definicion: enJuego.pista ? preguntas[$partida.pregunta]!.definicion : null
      }
    )
  );
  $effect(() => puente?.publicarPartida(JSON.parse(envio)));

  function alPulsarTecla(evento: KeyboardEvent) {
    if (evento.target instanceof HTMLSelectElement) return;
    if (evento.key === "Enter" && evento.target instanceof HTMLButtonElement) return;
    if (esTeclaSilencio(evento)) {
      if (!evento.repeat) alternarSilencio();
      return;
    }
    const accion = accionDeTecla(evento, fase);
    if (!accion || evento.repeat || fase === "configuracion") return;
    if (accion.tipo === "deshacer") motor.enviar({ tipo: "perdonar" });
    else if (accion.tipo === "pausar" || accion.tipo === "reanudar") motor.enviar({ tipo: accion.tipo });
    else return;
    evento.preventDefault();
  }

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
  <MesaMecha
    partida={enJuego}
    fase={fase as FaseMecha}
    quitar={(sitio) => puente?.quitarJugador($partida.jugadores[sitio]!.id)}
  />
  <div class="controles" role="group" aria-label="Controles de la partida">
    {#if fase === "fin"}
      <div class="controles__fila controles__fila--principal">
        {@render boton("Jugar otra vez", "", "btn--acierto", empezar, (sala?.jugadores.length ?? 0) >= MIN_JUGADORES)}
      </div>
    {/if}
    <div class="controles__fila">
      {#if enMarcha}
        {@render boton(fase === "pausa" ? "Continuar" : "Pausa", "P", "btn--menor", () =>
          motor.enviar({ tipo: fase === "pausa" ? "reanudar" : "pausar" })
        )}
      {/if}
      {@render boton(
        "Era buena: devolver la vida",
        "Ctrl+Z",
        "btn--menor",
        () => motor.enviar({ tipo: "perdonar" }),
        $partida.ultima?.tipo === "explosion"
      )}
      {#if fase !== "jugando"}
        {@render boton("Volver a la sala", "", "btn--menor", () => motor.enviar({ tipo: "volver" }))}
      {/if}
    </div>
  </div>
{:else}
  <section class="inicio inicio--sala">
    <h1 class="inicio__titulo inicio__titulo--largo">Mecha corta</h1>

    {#if vista?.sala && sala}
      <SalaMoviles
        sala={vista.sala}
        quitar={(sitio) => puente?.quitarJugador(sala!.jugadores[sitio]!.id)}
      />

      <div class="sala__ajustes">
        <div class="campo" role="group" aria-label="Número de jugadores">
          <span class="campo__nombre">Jugadores</span>
          <div class="sala__plazas">
            <button
              type="button"
              aria-label="Un jugador menos"
              disabled={sala.plazas <= Math.max(MIN_JUGADORES, sala.jugadores.length)}
              onclick={() => puente?.cambiarPlazas(sala!.plazas - 1)}>−</button
            >
            <strong aria-live="polite">{sala.plazas}</strong>
            <button
              type="button"
              aria-label="Un jugador más"
              disabled={sala.plazas >= MAX_JUGADORES}
              onclick={() => puente?.cambiarPlazas(sala!.plazas + 1)}>+</button
            >
          </div>
        </div>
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
          <span class="campo__nombre">Vidas</span>
          <select class="campo__entrada" bind:value={elegidos.vidas}>
            {#each [1, 2, 3, 4, 5] as n (n)}<option value={n}>{n}</option>{/each}
          </select>
        </label>
        <label class="campo">
          <span class="campo__nombre">Mecha</span>
          <select class="campo__entrada" bind:value={elegidos.segundos}>
            {#each [10, 15, 20, 25, 30, 40] as n (n)}<option value={n}>{n} s</option>{/each}
          </select>
        </label>
      </div>

      <button class="btn btn--acierto" type="button" disabled={sala.jugadores.length < MIN_JUGADORES} onclick={empezar}>
        {sala.jugadores.length < MIN_JUGADORES ? "Faltan jugadores" : "Empezar"}
      </button>
      {#if sala.jugadores.length === 0}
        <p class="campo__ayuda">
          ¿No se abre en el móvil? Comprueba que está en este mismo wifi y que Windows tiene permiso para la red.
          {#if sala.direcciones.length > 1}
            <button class="enlace" type="button" onclick={() => elegida++}>Probar con otra dirección</button>
          {/if}
        </p>
      {/if}
    {:else if sala?.error}
      <p class="sala__aviso" role="alert">No se ha podido abrir la sala. Cierra otras copias del juego y vuelve a probar.</p>
      <button class="btn btn--acierto" type="button" onclick={() => puente?.abrirSala()}>Volver a probar</button>
    {:else if sala?.abierta}
      <p class="sala__aviso" role="alert">Este ordenador no está conectado a ninguna red. Conéctalo al wifi de casa.</p>
    {:else}
      <p class="sala__aviso">Abriendo la sala…</p>
    {/if}

    <div class="sala__botones">
      <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
        {pantalla.abierta ? "Cerrar pantalla grande" : "Abrir en la tele"}
      </button>
      <button class="btn btn--menor" type="button" onclick={volver}>Cerrar la sala</button>
    </div>
  </section>
{/if}
