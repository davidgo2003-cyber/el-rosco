<script lang="ts">
  import { onDestroy, untrack } from "svelte";
  import type { Nivel } from "../datos/banco";
  import { unificarTematica } from "../datos/coleccion";
  import { costeDe, generarRosco, type Edad, type ErrorIA, type RoscoGenerado } from "../datos/generacion";
  import { generarOnce, PLANTILLA } from "../datos/generacionFutbol";
  import { LETRAS } from "../datos/letras";
  import { delTema, temasDe, type FutbolistaPropio } from "../datos/plantilla";
  import type { Juego } from "../datos/puntuaciones";
  import { LIMITES } from "../datos/validacion";
  import type { Biblioteca } from "./biblioteca";
  import RevisarFutbolistas from "./RevisarFutbolistas.svelte";
  import { conMayuscula, contar } from "./texto";
  import type { Vestuario } from "./vestuario";

  interface Props {
    biblioteca: Biblioteca;
    vestuario: Vestuario;
    /** Juego con el que se abre. */
    inicial: Juego;
    volver: () => void;
    /** Va al inicio con la temática nueva elegida. */
    jugar: (tematica: string, juego: Juego) => void;
    revisar: (tematica: string) => void;
  }
  const { biblioteca, vestuario, inicial, volver, jugar, revisar }: Props = $props();

  // La biblioteca no cambia mientras la app está abierta
  // svelte-ignore state_referenced_locally
  const { fichas } = biblioteca;
  // svelte-ignore state_referenced_locally
  const { propios, aviso } = vestuario;
  const puente = window.presentador;

  const ERRORES: Record<ErrorIA, string> = {
    formato: "Eso no parece una clave. Empieza por sk-ant- y se copia entera.",
    cifrado: "No se ha podido guardar la clave cifrada en este ordenador.",
    clave: "La clave no es válida o se ha borrado en la consola. Pon otra.",
    saldo: "No queda saldo o has llegado a tu límite de gasto. Revísalo en la consola de Claude.",
    permiso: "Tu clave no tiene acceso a este modelo. Revísala en la consola de Claude.",
    limite: "Demasiadas peticiones seguidas. Espera un minuto y prueba otra vez.",
    conexion: "No hay conexión con la IA. Comprueba internet. Puedes jugar con lo que ya tienes.",
    servicio: "El servicio de IA no responde ahora mismo. Prueba dentro de un rato.",
    peticion: "La IA no ha aceptado la petición. Comprueba en la consola que tienes saldo y prueba con otra temática.",
    rechazo: "La IA no ha querido escribir sobre esa temática. Prueba con otra.",
    respuesta: "La respuesta ha llegado incompleta. Prueba otra vez.",
    ocupado: "La IA ya está con otro encargo.",
    cancelado: ""
  };
  const EDADES: { valor: Edad; texto: string }[] = [
    { valor: "infantil", texto: "6 a 9 años" },
    { valor: "jovenes", texto: "10 a 14 años" },
    { valor: "todos", texto: "Para todos" }
  ];
  const NIVELES: { valor: Nivel; texto: string }[] = [
    { valor: "facil", texto: "Fácil" },
    { valor: "mezclado", texto: "Mezclado" },
    { valor: "dificil", texto: "Difícil" }
  ];

  type Paso = "cargando" | "clave" | "encargo" | "creando" | "hecho" | "revisar" | "guardado";
  let paso = $state<Paso>("cargando");
  let error = $state("");

  puente?.estadoIA().then(({ hayClave }) => (paso = hayClave ? "encargo" : "clave"));

  // --- Clave ---
  let clave = $state("");
  let comprobando = $state(false);

  async function guardarClave(evento: SubmitEvent) {
    evento.preventDefault();
    if (!puente || comprobando) return;
    comprobando = true;
    error = "";
    const fallo = await puente.guardarClaveIA(clave).catch(() => "servicio" as const);
    comprobando = false;
    if (fallo) {
      error = ERRORES[fallo];
      return;
    }
    clave = "";
    paso = "encargo";
  }

  async function quitarClave() {
    await puente?.borrarClaveIA();
    error = "";
    paso = "clave";
  }

  // --- Encargo ---
  let juego = $state<Juego>(untrack(() => inicial));
  const futbol = $derived(juego === "futbol");
  let tematica = $state("");
  let edad = $state<Edad>("todos");
  let nivel = $state<Nivel>("mezclado");
  let llegadas = $state.raw<ReadonlySet<string>>(new Set());
  let resultado = $state.raw<(RoscoGenerado & { tematica: string }) | null>(null);

  // --- Fútbol: se revisa antes de guardar ---
  /** Futbolistas escritos, contando los que ya valían de intentos anteriores. */
  let escritos = $state(0);
  let anteriores = 0;
  let borrador = $state.raw<{ tema: string; futbolistas: FutbolistaPropio[]; nuevos: Set<string>; resumen: string } | null>(null);
  const temas = $derived(temasDe($propios));

  const dejarDeEscuchar = puente?.alAvanzarIA((nuevas) => {
    if (futbol) escritos = Math.min(PLANTILLA.length, anteriores + nuevas.length);
    else llegadas = new Set([...llegadas, ...nuevas]);
  });
  onDestroy(() => {
    dejarDeEscuchar?.();
    puente?.cancelarIA();
  });

  async function crear(evento: SubmitEvent) {
    evento.preventDefault();
    if (!puente || tematica.trim() === "" || paso === "creando") return;
    if (futbol) return crearOnce();
    const todas = $fichas.map((f) => f.pregunta);
    const tema = unificarTematica(tematica, [...new Set(todas.map((p) => p.tematica))]);

    paso = "creando";
    error = "";
    llegadas = new Set();
    const existentes = todas.filter((p) => p.tematica === tema);
    const rosco = await generarRosco(
      { tematica: tema, edad, nivel, existentes },
      (peticion) => puente.pedirPreguntasIA(peticion).catch(() => ({ bien: false, error: "servicio" })),
      () => `ia-${crypto.randomUUID()}`
    );

    if (rosco.error === "cancelado" || rosco.preguntas.length === 0) {
      error = rosco.error ? ERRORES[rosco.error] : "Ninguna pregunta ha pasado la revisión. Prueba con una temática más amplia.";
      paso = rosco.error === "clave" ? "clave" : "encargo";
      return;
    }
    if (!(await biblioteca.cambiar((c) => ({ ...c, propias: [...rosco.preguntas, ...c.propias] })))) {
      error = "Las preguntas se han creado, pero no se han podido guardar en el ordenador.";
      paso = "encargo";
      return;
    }
    if (rosco.error) error = ERRORES[rosco.error];
    resultado = { ...rosco, tematica: tema };
    paso = "hecho";
  }

  async function crearOnce() {
    if (!puente) return;
    const tema = unificarTematica(tematica, temas);
    const existentes = delTema($propios, tema);

    paso = "creando";
    error = "";
    escritos = 0;
    const once = await generarOnce(
      { tema, nivel, existentes },
      (peticion) => {
        anteriores = PLANTILLA.length - peticion.puestos.length;
        return puente.pedirFutbolistasIA(peticion).catch(() => ({ bien: false, error: "servicio" }));
      },
      () => `ia-${crypto.randomUUID()}`
    );

    if (once.error === "cancelado" || once.futbolistas.length === 0) {
      error = once.error ? ERRORES[once.error] : "Ningún futbolista ha pasado la revisión. Prueba con un tema más amplio.";
      paso = once.error === "clave" ? "clave" : "encargo";
      return;
    }
    const resumen = [
      `${contar(once.futbolistas.length, "futbolista nuevo", "futbolistas nuevos")}, por unos ${precio(once.uso)} $.`,
      once.error && ERRORES[once.error],
      once.faltan.length > 0 && `Sin cubrir: ${once.faltan.join(", ")}. Saldrán de los del juego.`
    ];
    borrador = {
      tema,
      futbolistas: [...once.futbolistas, ...existentes],
      nuevos: new Set(once.futbolistas.map((f) => f.id)),
      resumen: resumen.filter(Boolean).join(" ")
    };
    paso = "revisar";
  }

  function revisarTema(tema: string) {
    const futbolistas = delTema($propios, tema);
    borrador = { tema, futbolistas, nuevos: new Set(), resumen: `${contar(futbolistas.length, "futbolista")}.` };
    error = "";
    paso = "revisar";
  }

  async function guardarBorrador(futbolistas: readonly FutbolistaPropio[]) {
    if (!borrador || !(await vestuario.guardar(borrador.tema, futbolistas))) return false;
    paso = futbolistas.length > 0 ? "guardado" : "encargo";
    return true;
  }

  function empezarOtro() {
    tematica = "";
    error = "";
    paso = "encargo";
  }

  const precio = (uso: RoscoGenerado["uso"]) => enDolares.format(Math.max(0.01, costeDe(uso)));
  const enDolares = new Intl.NumberFormat("es", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
</script>

{#if paso === "revisar" && borrador}
  <RevisarFutbolistas {...borrador} guardar={guardarBorrador} salir={empezarOtro} />
{:else}
  <section class="inicio ia" aria-labelledby="titulo-ia">
    <h1 class="inicio__titulo ia__titulo" id="titulo-ia">Crear con IA</h1>

    {#if paso === "clave"}
      <form class="ia__pasos" autocomplete="off" onsubmit={guardarClave}>
        <p class="ia__texto">
          Para crear con IA hace falta una clave de la API de Claude. Se paga por uso, aparte de cualquier
          suscripción.
        </p>
        <button class="btn btn--menor" type="button" onclick={() => puente?.abrirConsolaIA()}>
          Abrir la consola de Claude
        </button>
        <div class="campo">
          <label class="campo__nombre" for="clave">Tu clave</label>
          <input
            class="campo__entrada"
            id="clave"
            type="password"
            placeholder="sk-ant-..."
            maxlength="320"
            spellcheck="false"
            bind:value={clave}
            {@attach (entrada) => entrada.focus()}
          />
          <p class="campo__ayuda">Se guarda cifrada en este ordenador y no se vuelve a mostrar.</p>
        </div>
        <p class="ia__error" role="alert">{error}</p>
        <button class="btn btn--acierto" type="submit" disabled={clave.trim() === "" || comprobando}>
          {comprobando ? "Comprobando..." : "Guardar clave"}
        </button>
      </form>
    {:else if paso === "encargo"}
      <form class="ia__pasos" autocomplete="off" onsubmit={crear}>
        <fieldset class="campo">
          <legend class="campo__nombre">Para jugar a</legend>
          <div class="opciones">
            <label class="opcion"><input class="visually-hidden" type="radio" value="rosco" bind:group={juego} />El rosco</label>
            <label class="opcion"><input class="visually-hidden" type="radio" value="futbol" bind:group={juego} />Fútbol</label>
          </div>
        </fieldset>
        <div class="campo">
          <label class="campo__nombre" for="tema-ia">
            {futbol ? "¿De qué quieres los futbolistas?" : "¿De qué quieres las preguntas?"}
          </label>
          <input
            class="campo__entrada"
            id="tema-ia"
            type="text"
            maxlength={LIMITES.tematica}
            placeholder={futbol ? "Mundiales, la Liga de los 90..." : "Dinosaurios, los años 80, cocina..."}
            bind:value={tematica}
            {@attach (entrada) => entrada.focus()}
          />
        </div>
        {#if !futbol}
          <fieldset class="campo">
            <legend class="campo__nombre">Edad</legend>
            <div class="opciones">
              {#each EDADES as opcion (opcion.valor)}
                <label class="opcion">
                  <input class="visually-hidden" type="radio" value={opcion.valor} bind:group={edad} />
                  {opcion.texto}
                </label>
              {/each}
            </div>
          </fieldset>
        {/if}
        <fieldset class="campo">
          <legend class="campo__nombre">Dificultad</legend>
          <div class="opciones">
            {#each NIVELES as opcion (opcion.valor)}
              <label class="opcion">
                <input class="visually-hidden" type="radio" value={opcion.valor} bind:group={nivel} />
                {opcion.texto}
              </label>
            {/each}
          </div>
        </fieldset>
        <p class="campo__ayuda">
          {#if futbol}
            Crea {PLANTILLA.length} futbolistas y los revisas antes de guardarlos. A la IA solo se le envían el tema, la
            dificultad y los nombres que ya hay.
          {:else}
            Crea una pregunta por letra. A la IA solo se le envían la temática, la edad, la dificultad y las respuestas que
            ya hay.
          {/if}
        </p>
        {#if futbol && temas.length > 0}
          <p class="campo__ayuda">
            Tus temas:
            {#each temas as tema (tema)}
              <button class="enlace ia__tema" type="button" onclick={() => revisarTema(tema)}>{conMayuscula(tema)}</button>
            {/each}
          </p>
        {/if}
        {#if futbol && $aviso}<p class="campo__ayuda">{$aviso}</p>{/if}
        <p class="ia__error" role="alert">{error}</p>
        <button class="btn btn--acierto" type="submit" disabled={tematica.trim() === ""}>{futbol ? "Crear futbolistas" : "Crear rosco"}</button>
      </form>
    {:else if paso === "creando"}
      <div class="ia__pasos">
        <p class="ia__texto" role="status">
          {#if futbol}
            {escritos === 0 ? "Pensando los futbolistas..." : `Escribiendo: ${escritos} de ${PLANTILLA.length} futbolistas`}
          {:else}
            {llegadas.size === 0 ? "Pensando las preguntas..." : `Escribiendo: ${llegadas.size} de ${LETRAS.length} letras`}
          {/if}
        </p>
        <div class="letras ia__letras" aria-hidden="true">
          {#if futbol}
            {#each PLANTILLA as _puesto, i (i)}
              <span class="letras__letra ia__letra" data-lista={i < escritos}>{i + 1}</span>
            {/each}
          {:else}
            {#each LETRAS as letra (letra)}
              <span class="letras__letra ia__letra" data-lista={llegadas.has(letra)}>{letra}</span>
            {/each}
          {/if}
        </div>
        <p class="campo__ayuda">Puede tardar uno o dos minutos.</p>
        <button class="btn btn--menor" type="button" onclick={() => puente?.cancelarIA()}>Cancelar</button>
      </div>
    {:else if paso === "hecho" && resultado}
      {@const { tematica: tema, preguntas, faltan, uso } = resultado}
      <div class="ia__pasos">
        <p class="ia__texto" role="status">
          <strong>{conMayuscula(tema)}</strong>: {contar(preguntas.length, "pregunta nueva", "preguntas nuevas")}.
          {#if faltan.length > 0}
            {faltan.length === 1 ? "La letra" : "Las letras"} {faltan.join(", ")} {faltan.length === 1 ? "saldrá" : "saldrán"}
            de General.
          {/if}
        </p>
        <p class="campo__ayuda">
          Ha costado unos {precio(uso)} $. La IA puede equivocarse: si ves un dato malo,
          corrígelo en Preguntas.
        </p>
        <p class="ia__error" role="alert">{error}</p>
        <button class="btn btn--acierto" type="button" onclick={() => jugar(tema, "rosco")}>Jugar con esta temática</button>
        <button class="btn btn--menor" type="button" onclick={() => revisar(tema)}>Revisarlas (verás las respuestas)</button>
        <button class="btn btn--menor" type="button" onclick={empezarOtro}>Crear otro rosco</button>
      </div>
    {:else if paso === "guardado" && borrador}
      {@const { tema } = borrador}
      <div class="ia__pasos">
        <p class="ia__texto" role="status"><strong>{conMayuscula(tema)}</strong> está guardado.</p>
        <button class="btn btn--acierto" type="button" onclick={() => jugar(tema, "futbol")}>Jugar con este tema</button>
        <button class="btn btn--menor" type="button" onclick={empezarOtro}>Crear otro</button>
      </div>
    {/if}

    {#if paso === "encargo"}
      <div class="ia__salida">
        <button class="btn btn--menor" type="button" onclick={volver}>Volver</button>
        <button class="btn btn--menor" type="button" onclick={quitarClave}>Quitar mi clave</button>
      </div>
    {:else if paso !== "creando"}
      <button class="btn btn--menor" type="button" onclick={volver}>Volver</button>
    {/if}
  </section>
{/if}
