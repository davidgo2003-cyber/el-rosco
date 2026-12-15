<script lang="ts">
  import { onDestroy } from "svelte";
  import type { Nivel } from "../datos/banco";
  import { unificarTematica } from "../datos/coleccion";
  import { costeDe, generarRosco, type Edad, type ErrorIA, type RoscoGenerado } from "../datos/generacion";
  import { LETRAS } from "../datos/letras";
  import { LIMITES } from "../datos/validacion";
  import type { Biblioteca } from "./biblioteca";
  import { conMayuscula, contar } from "./texto";

  interface Props {
    biblioteca: Biblioteca;
    volver: () => void;
    /** Va al inicio con la temática nueva elegida. */
    jugar: (tematica: string) => void;
    revisar: (tematica: string) => void;
  }
  const { biblioteca, volver, jugar, revisar }: Props = $props();

  // La biblioteca no cambia mientras la app está abierta
  // svelte-ignore state_referenced_locally
  const { fichas } = biblioteca;
  const puente = window.presentador;

  const ERRORES: Record<ErrorIA, string> = {
    formato: "Eso no parece una clave. Empieza por sk-ant- y se copia entera.",
    cifrado: "No se ha podido guardar la clave cifrada en este ordenador.",
    clave: "La clave no es válida o se ha borrado en la consola. Pon otra.",
    saldo: "No queda saldo o has llegado a tu límite de gasto. Revísalo en la consola de Claude.",
    permiso: "Tu clave no tiene acceso a este modelo. Revísala en la consola de Claude.",
    limite: "Demasiadas peticiones seguidas. Espera un minuto y prueba otra vez.",
    conexion: "No hay conexión con la IA. Comprueba internet. Puedes jugar con las preguntas que ya tienes.",
    servicio: "El servicio de IA no responde ahora mismo. Prueba dentro de un rato.",
    peticion: "La IA no ha aceptado la petición. Comprueba en la consola que tienes saldo y prueba con otra temática.",
    rechazo: "La IA no ha querido escribir sobre esa temática. Prueba con otra.",
    respuesta: "La respuesta ha llegado incompleta. Prueba otra vez.",
    ocupado: "Ya se está creando otro rosco.",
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

  type Paso = "cargando" | "clave" | "encargo" | "creando" | "hecho";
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
  let tematica = $state("");
  let edad = $state<Edad>("todos");
  let nivel = $state<Nivel>("mezclado");
  let llegadas = $state.raw<ReadonlySet<string>>(new Set());
  let resultado = $state.raw<(RoscoGenerado & { tematica: string }) | null>(null);

  const dejarDeEscuchar = puente?.alAvanzarIA((letras) => (llegadas = new Set([...llegadas, ...letras])));
  onDestroy(() => {
    dejarDeEscuchar?.();
    puente?.cancelarIA();
  });

  async function crear(evento: SubmitEvent) {
    evento.preventDefault();
    if (!puente || tematica.trim() === "" || paso === "creando") return;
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

  const enDolares = new Intl.NumberFormat("es", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
</script>

<section class="inicio ia" aria-labelledby="titulo-ia">
  <h1 class="inicio__titulo ia__titulo" id="titulo-ia">Crear con IA</h1>

  {#if paso === "clave"}
    <form class="ia__pasos" autocomplete="off" onsubmit={guardarClave}>
      <p class="ia__texto">
        Para crear preguntas hace falta una clave de la API de Claude. Se paga por uso, aparte de cualquier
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
      <div class="campo">
        <label class="campo__nombre" for="tema-ia">¿De qué quieres las preguntas?</label>
        <input
          class="campo__entrada"
          id="tema-ia"
          type="text"
          maxlength={LIMITES.tematica}
          placeholder="Dinosaurios, los años 80, cocina..."
          bind:value={tematica}
          {@attach (entrada) => entrada.focus()}
        />
      </div>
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
        Crea una pregunta por letra. Si la temática ya existe, se añaden a las que tienes. A la IA solo se le envían
        la temática, la edad, la dificultad y las respuestas que ya hay.
      </p>
      <p class="ia__error" role="alert">{error}</p>
      <button class="btn btn--acierto" type="submit" disabled={tematica.trim() === ""}>Crear rosco</button>
      <button class="btn btn--menor" type="button" onclick={quitarClave}>Quitar mi clave</button>
    </form>
  {:else if paso === "creando"}
    <div class="ia__pasos">
      <p class="ia__texto" role="status">
        {llegadas.size === 0 ? "Pensando las preguntas..." : `Escribiendo: ${llegadas.size} de ${LETRAS.length} letras`}
      </p>
      <div class="letras ia__letras" aria-hidden="true">
        {#each LETRAS as letra (letra)}
          <span class="letras__letra ia__letra" data-lista={llegadas.has(letra)}>{letra}</span>
        {/each}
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
        Ha costado unos {enDolares.format(Math.max(0.01, costeDe(uso)))} $. La IA puede equivocarse: si ves un dato malo,
        corrígelo en Preguntas.
      </p>
      <p class="ia__error" role="alert">{error}</p>
      <button class="btn btn--acierto" type="button" onclick={() => jugar(tema)}>Jugar con esta temática</button>
      <button class="btn btn--menor" type="button" onclick={() => revisar(tema)}>Revisarlas (verás las respuestas)</button>
      <button
        class="btn btn--menor"
        type="button"
        onclick={() => {
          tematica = "";
          error = "";
          paso = "encargo";
        }}
      >
        Crear otro rosco
      </button>
    </div>
  {/if}

  {#if paso !== "creando"}
    <button class="btn btn--menor" type="button" onclick={volver}>Volver al inicio</button>
  {/if}
</section>
