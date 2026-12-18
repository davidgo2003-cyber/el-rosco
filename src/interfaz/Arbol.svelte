<script module lang="ts">
  import type { Filtro } from "../datos/banco";

  // Se conservan al salir y volver, hasta que se cierra la app
  const elegidos = $state<Filtro & { segundos: number; meta: number; cuantos: number; nombres: string[] }>({
    tematica: "navidad",
    nivel: "mezclado",
    segundos: 30,
    meta: 10,
    cuantos: 2,
    nombres: ["", "", "", ""]
  });
</script>

<script lang="ts">
  import { resultadoDeJuego } from "../motor/noche";
  import AccesosContenido from "./AccesosContenido.svelte";
  import { onDestroy, untrack } from "svelte";
  import { readable } from "svelte/store";
  import { crearVistaArbol, type Tarjeta, type VistaArbol } from "../compartido/arbol";
  import type { EstadoPantalla } from "../compartido/puente";
  import type { Decorado } from "../compartido/vista";
  import { TEMATICA_GENERAL, type Nivel } from "../datos/banco";
  import { alternarNombre, MAX_NOMBRE, repartirCaras, type Cara, type Grupo } from "../datos/grupo";
  import { claveDe } from "../datos/puntuaciones";
  import { arbolInicial, MAX_PISTAS, puedeIrPorLaEstrella, reducirArbol, type Reto } from "../motor/arbol";
  import { crearMotorDe } from "../motor/motor";
  import { efectosDeArbol } from "./arboles";
  import Guardados from "./Guardados.svelte";
  import MesaArbol from "./MesaArbol.svelte";
  import { conectarReloj } from "./reloj";
  import type { Sesion } from "./sesion";
  import type { Sonidos } from "./sonidos";
  import { accionDeTecla, esTeclaSilencio } from "./teclado";
  import { conMayuscula } from "./texto";

  interface Props {
    /** Dentro de la Noche de concurso: sus equipos y qué hacer al acabar. */
    noche?: { equipos: readonly string[]; terminar: (resultado: { marcas: number[]; ganadores: number[] }) => void };
    /** Abrir el editor de su contenido o crearlo con IA. */
    contenidos?: { editar: () => void; crearConIA: () => void };
    sesion: Pick<Sesion, "sacarTarjeta">;
    tematicas: readonly string[];
    grupo: Grupo;
    decorado: Decorado;
    sonar: Sonidos["tocar"];
    /** Lo que debe ver la pantalla grande, o null si no hay partida. */
    publicar: (vista: VistaArbol | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
  }
  const { noche, contenidos, sesion, tematicas, grupo, decorado, sonar, publicar, pantalla, alternarPantalla, alternarSilencio }: Props = $props();

  const NIVELES: { valor: Nivel; texto: string }[] = [
    { valor: "facil", texto: "Fácil" },
    { valor: "mezclado", texto: "Mezclado" },
    { valor: "dificil", texto: "Difícil" }
  ];
  const METAS = [
    { valor: 6, texto: "Corta" },
    { valor: 8, texto: "Media" },
    { valor: 10, texto: "Larga" }
  ];

  const motor = crearMotorDe(arbolInicial(), reducirArbol, () => performance.now());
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
    const resultado = resultadoDeJuego($partida, nombres.map((n) => String(equipos.findIndex((e) => e.nombre === n))));
    if (resultado) noche?.terminar(resultado);
  }
  let equipos = $state.raw<{ nombre: string; cara: Cara }[]>([]);
  let tarjeta = $state.raw<Tarjeta | null>(null);
  let usadas: string[] = [];

  // La temática puede haberse quedado sin preguntas
  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = TEMATICA_GENERAL;
  });

  const nombres = $derived(
    elegidos.nombres.slice(0, elegidos.cuantos).map((nombre, i) => nombre.trim().replace(/\s+/g, " ") || `Equipo ${i + 1}`)
  );
  const repetido = $derived(new Set(nombres.map(claveDe)).size < nombres.length);
  const guardados = $derived([...grupo.equipos, ...grupo.jugadores]);
  const sitioDe = (nombre: string) =>
    elegidos.nombres.slice(0, elegidos.cuantos).findIndex((n) => claveDe(n) === claveDe(nombre));

  /** Con un clic ocupa el primer hueco, o abre uno más si cabe. Con otro se quita. */
  function elegirGuardado(nombre: string) {
    elegidos.nombres = alternarNombre(elegidos.nombres, nombre);
    elegidos.cuantos = Math.max(elegidos.cuantos, elegidos.nombres.indexOf(nombre) + 1);
  }

  const vista = $derived(crearVistaArbol($partida, equipos, tarjeta, decorado));
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaArbol | null = null;
  $effect(() => {
    const actual = JSON.parse(enTexto) as VistaArbol;
    for (const efecto of efectosDeArbol(previa, actual)) sonar(efecto);
    previa = actual;
    publicar(actual.fase === "configuracion" ? null : actual);
  });

  const desconectar = conectarReloj(motor);
  onDestroy(() => {
    desconectar();
    publicar(null);
  });

  function preparar() {
    const caras = repartirCaras(grupo, nombres);
    equipos = nombres
      .map((nombre, i) => ({ nombre, cara: caras[i]! }))
      .map((equipo) => ({ equipo, orden: Math.random() }))
      .sort((a, b) => a.orden - b.orden)
      .map(({ equipo }) => equipo);
    tarjeta = null;
    usadas = [];
    motor.enviar({ tipo: "configurar", equipos: equipos.length, meta: elegidos.meta, duracionMs: elegidos.segundos * 1000 });
  }

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    if (!repetido) preparar();
  }

  function elegir(reto: Reto) {
    const estado = $partida;
    if (estado.fase !== "jugando" || estado.paso !== "eligiendo") return;
    if (reto === "estrella" && !puedeIrPorLaEstrella(estado)) return;
    tarjeta = sesion.sacarTarjeta(reto, $state.snapshot(elegidos), usadas);
    usadas.push(tarjeta.pregunta.id);
    motor.enviar({ tipo: "elegir", reto });
  }

  /** Corrige la opción que dice el equipo. */
  function marcar(opcion: number) {
    const elegida = tarjeta?.opciones?.[opcion];
    if (elegida === undefined || opcion === $partida.descartada) return;
    motor.enviar(elegida === tarjeta?.pregunta.respuesta ? { tipo: "acierto" } : { tipo: "fallo", opcion });
  }

  const enPregunta = $derived($partida.paso === "responde" || $partida.paso === "robo");
  const hayPistas = $derived($partida.paso === "responde" && $partida.reto === "letras" && $partida.pistas < MAX_PISTAS);
  // Se avisa a quien roba antes de poder marcar, por si la jugada anterior llega tarde
  const marcable = $derived($partida.paso !== "robo" || !vista.espera);

  function alPulsarTecla(evento: KeyboardEvent) {
    const { fase, paso } = $partida;
    if (fase === "configuracion") return;
    // Intro sobre un botón enfocado ya lo pulsa el navegador
    const enBoton = evento.target instanceof HTMLButtonElement;
    if (evento.key === "Enter" && enBoton) return;
    if (esTeclaSilencio(evento)) {
      if (!evento.repeat) alternarSilencio();
      return;
    }
    const numero = evento.ctrlKey || evento.altKey || evento.metaKey ? 0 : Number(evento.key);
    if (fase === "jugando" && numero >= 1 && numero <= 4) {
      evento.preventDefault();
      if (evento.repeat) return;
      if (paso === "eligiendo") elegir((["opciones", "definicion", "letras", "estrella"] as const)[numero - 1]!);
      else if (enPregunta) marcar(numero - 1);
      return;
    }
    if (fase === "jugando" && paso === "resultado" && (evento.key === "Enter" || evento.key === " ")) {
      evento.preventDefault();
      if (!evento.repeat) motor.enviar({ tipo: "siguiente" });
      return;
    }
    const accion = accionDeTecla(evento, fase);
    if (!accion) return;
    evento.preventDefault();
    if (evento.repeat) return;
    if (accion.tipo === "deshacer") motor.enviar({ tipo: "corregir" });
    else if (accion.tipo === "pasar") motor.enviar({ tipo: "pista" });
    else if (["acierto", "fallo", "pausar", "reanudar", "empezar"].includes(accion.tipo)) {
      motor.enviar({ tipo: accion.tipo as "acierto" | "fallo" | "pausar" | "reanudar" | "empezar" });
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

{#snippet opciones(titulo: string, lista: { valor: string | number; texto: string; detalle?: string }[], campo: "nivel" | "meta" | "cuantos")}
  <fieldset class="campo">
    <legend class="campo__nombre">{titulo}</legend>
    <div class="opciones">
      {#each lista as { valor, texto, detalle } (valor)}
        <label class="opcion">
          <input class="visually-hidden" type="radio" name={campo} value={valor} checked={elegidos[campo] === valor} onchange={() => Object.assign(elegidos, { [campo]: valor })} />
          {texto}
          {#if detalle}<span class="opcion__detalle">{detalle}</span>{/if}
        </label>
      {/each}
    </div>
  </fieldset>
{/snippet}

{#if $partida.fase === "configuracion"}
  <form class="inicio inicio--arbol" autocomplete="off" onsubmit={alEnviar}>
    <header>
      <h1 class="inicio__titulo inicio__titulo--largo">El árbol</h1>
      <p class="inicio__modo">Por equipos: gana adornos y ve a por la estrella</p>
    </header>

    {@render opciones("Equipos", [2, 3, 4].map((n) => ({ valor: n, texto: `${n}` })), "cuantos")}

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
    <Guardados {guardados} esElegido={(nombre) => sitioDe(nombre) >= 0} pulsar={elegirGuardado} />
    {#if repetido}<p class="campo__ayuda" role="alert">Hay dos equipos con el mismo nombre.</p>{/if}

    <div class="inicio__fila">
      <div class="campo">
        <label class="campo__nombre" for="tematica">Temática</label>
        <select class="campo__entrada" id="tematica" bind:value={elegidos.tematica}>
          {#each tematicas as tematica (tematica)}
            <option value={tematica}>{conMayuscula(tematica)}</option>
          {/each}
        </select>
      </div>
      {#if contenidos}<AccesosContenido {...contenidos} />{/if}
      <div class="campo">
        <label class="campo__nombre" for="tiempo">
          Tiempo
          <span class="campo__valor">{elegidos.segundos} s</span>
        </label>
        <input class="campo__deslizador" id="tiempo" type="range" min="15" max="60" step="5" bind:value={elegidos.segundos} />
      </div>
    </div>

    <div class="inicio__mitades">
      {@render opciones("Dificultad", NIVELES, "nivel")}
      {@render opciones("Partida", METAS.map((m) => ({ ...m, detalle: `${m.valor} adornos` })), "meta")}
    </div>

    <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
      {pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande"}
    </button>
    <button class="btn btn--acierto" type="submit" disabled={repetido}>Jugar</button>
  </form>
{:else}
  <MesaArbol {vista} secreto={enPregunta && $partida.fase !== "fin" ? tarjeta?.pregunta : undefined} {elegir} {marcar} />

  <div class="controles" role="group" aria-label="Controles del presentador">
    <div class="controles__fila controles__fila--principal">
      {#if $partida.fase === "listo"}
        {@render boton("Empezar", "Intro", "btn--acierto", () => motor.enviar({ tipo: "empezar" }))}
      {:else if $partida.fase === "pausa"}
        {@render boton("Continuar", "P", "btn--acierto", () => motor.enviar({ tipo: "reanudar" }))}
      {:else if $partida.fase === "fin"}
        {#if noche}
          {@render boton("Ver el recuento de la noche", "", "btn--acierto", acabarNoche)}
        {:else}
          {@render boton("Jugar otra vez", "", "btn--acierto", preparar)}
        {/if}
      {:else if $partida.paso === "resultado"}
        {@render boton("Siguiente", "Intro", "btn--acierto", () => motor.enviar({ tipo: "siguiente" }))}
      {:else if enPregunta}
        {@render boton("Fallo", "F  ←", "btn--fallo", () => motor.enviar({ tipo: "fallo" }), marcable)}
        {#if hayPistas}
          {@render boton("Otra pista", "Espacio", "btn--pasar", () => motor.enviar({ tipo: "pista" }))}
        {/if}
        {@render boton("Acierto", "A  →", "btn--acierto", () => motor.enviar({ tipo: "acierto" }), marcable)}
      {/if}
    </div>
    <div class="controles__fila">
      {#if $partida.fase !== "listo"}
        {@render boton("Corregir la última", "Ctrl+Z", "btn--menor", () => motor.enviar({ tipo: "corregir" }), $partida.antes !== null)}
      {/if}
      {#if $partida.fase === "jugando"}
        {@render boton("Pausa", "P", "btn--menor", () => motor.enviar({ tipo: "pausar" }))}
      {:else}
        {@render boton(pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande", "", "btn--menor", alternarPantalla)}
        {@render boton("Volver al inicio", "", "btn--menor", () => motor.enviar({ tipo: "volver" }))}
      {/if}
    </div>
  </div>
{/if}
