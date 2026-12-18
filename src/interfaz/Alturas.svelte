<script module lang="ts">
  // Se conservan al salir y volver, hasta que se cierra la app
  const elegidos = $state({ tematica: "general", rondas: 5, segundos: 30, cuantos: 2, nombres: ["", "", "", ""] });
</script>

<script lang="ts">
  import { resultadoDeJuego } from "../motor/noche";
  import AccesosContenido from "./AccesosContenido.svelte";
  import { onDestroy, untrack } from "svelte";
  import { readable } from "svelte/store";
  import { crearVistaAlturas, type VistaAlturas } from "../compartido/alturas";
  import type { EstadoPantalla } from "../compartido/puente";
  import type { Decorado } from "../compartido/vista";
  import { type Tablero } from "../datos/alturas";
  import { alternarNombre, MAX_NOMBRE, repartirCaras, type Cara, type Grupo } from "../datos/grupo";
  import { claveDe } from "../datos/puntuaciones";
  import {
    alturasInicial,
    equipoDeAlturas,
    MAX_ALTURAS,
    MAX_SEGUNDOS_ALTURAS,
    maxRondas,
    MIN_RONDAS_ALTURAS,
    MIN_SEGUNDOS_ALTURAS,
    reducirAlturas,
    turnosDeAlturas
  } from "../motor/alturas";
  import { crearMotorDe } from "../motor/motor";
  import { efectosDeAlturas } from "./escalones";
  import Guardados from "./Guardados.svelte";
  import MesaAlturas from "./MesaAlturas.svelte";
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
    sesion: Pick<Sesion, "sortearAlturas" | "apuntarVistas">;
    /** Las del juego más las propias. */
    tematicas: readonly string[];
    grupo: Grupo;
    decorado: Decorado;
    sonar: Sonidos["tocar"];
    /** Lo que debe ver la pantalla grande, o null si no hay partida. */
    publicar: (vista: VistaAlturas | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
  }
  const { noche, contenidos, sesion, tematicas, grupo, decorado, sonar, publicar, pantalla, alternarPantalla, alternarSilencio }: Props = $props();

  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = tematicas[0]!;
  });
  const tope = $derived(maxRondas(elegidos.cuantos));
  $effect.pre(() => {
    if (elegidos.rondas > tope) elegidos.rondas = tope;
  });

  const motor = crearMotorDe(alturasInicial(), reducirAlturas, () => performance.now());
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
  let tablero = $state.raw<Tablero>([]);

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
    tablero = sesion.sortearAlturas(elegidos.tematica);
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
  const actua = $derived(equipos.find((e) => e.id === equipoDeAlturas($partida)) ?? null);
  const carta = $derived($partida.carta === null ? null : (tablero[Math.floor($partida.carta / 5)]?.cartas[$partida.carta % 5] ?? null));
  const responde = $derived(fase === "jugando" && paso === "respondiendo");
  const corre = $derived(fase === "jugando" && (paso === "respondiendo" || paso === "robo"));
  const ultimo = $derived($partida.turno + 1 >= turnosDeAlturas($partida) || $partida.cartas.filter((c) => c === null).length === 0);

  function elegir(n: number) {
    const elegida = tablero[Math.floor(n / 5)]?.cartas[n % 5];
    if (elegida) sesion.apuntarVistas([elegida.id]);
    motor.enviar({ tipo: "elegir", carta: n });
  }

  // ---- Lo que se ve ----
  const vista = $derived(crearVistaAlturas($partida, equipos, tablero, decorado));
  // El motor avisa diez veces por segundo: solo se publica si cambia algo de lo que se ve
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaAlturas | null = null;
  $effect(() => {
    const ahora = JSON.parse(enTexto) as VistaAlturas | null;
    untrack(() => publicar(ahora));
    if (ahora) for (const efecto of efectosDeAlturas(previa, ahora)) sonar(efecto);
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
    } else if (responde && (tecla === "a" || tecla === "arrowright")) motor.enviar({ tipo: "acierto" });
    else if (corre && (tecla === "f" || tecla === "arrowleft")) motor.enviar({ tipo: "fallo" });
    else if (tecla !== "enter") return;
    else if (fase === "listo") motor.enviar({ tipo: "empezar" });
    else if (fase === "pausa") motor.enviar({ tipo: "reanudar" });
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
      <h1 class="inicio__titulo inicio__titulo--largo">Cinco alturas</h1>
      <p class="inicio__modo">Elige categoría y altura: cuanto más alto, más vale</p>
    </header>

    <fieldset class="campo">
      <legend class="campo__nombre">Equipos</legend>
      <div class="opciones">
        {#each { length: MAX_ALTURAS }, i (i)}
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
        <label class="campo__nombre" for="tematica-alturas">Categorías</label>
        <select class="campo__entrada" id="tematica-alturas" bind:value={elegidos.tematica}>
          {#each tematicas as tematica (tematica)}
            <option value={tematica}>{conMayuscula(tematica)}</option>
          {/each}
        </select>
      </div>
      {#if contenidos}<AccesosContenido {...contenidos} que="tus categorías" />{/if}
      <div class="campo">
        <label class="campo__nombre" for="rondas-alturas">
          Cartas de cada equipo
          <span class="campo__valor">{elegidos.rondas}</span>
        </label>
        <input class="campo__deslizador" id="rondas-alturas" type="range" min={MIN_RONDAS_ALTURAS} max={tope} bind:value={elegidos.rondas} />
      </div>
      <div class="campo">
        <label class="campo__nombre" for="tiempo-alturas">
          Tiempo para contestar
          <span class="campo__valor">{elegidos.segundos} s</span>
        </label>
        <input
          class="campo__deslizador"
          id="tiempo-alturas"
          type="range"
          min={MIN_SEGUNDOS_ALTURAS}
          max={MAX_SEGUNDOS_ALTURAS}
          step="5"
          bind:value={elegidos.segundos}
        />
      </div>
    </div>
    <p class="campo__ayuda">Fácil vale 1 y extremo, 5. Si un equipo falla, los demás pueden robarla por la mitad.</p>

    <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
      {pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande"}
    </button>
    <button class="btn btn--acierto" type="submit" disabled={repetido}>Jugar</button>
  </form>
{:else if vista}
  <div class="mimica__panel">
    <MesaAlturas {vista} elegir={fase === "jugando" && paso === "eligiendo" ? elegir : undefined} />

    {#if carta && fase !== "fin" && paso !== "resultado"}
      <section class="tarjeta-mimica tarjeta-bomba" data-paso="actuando" data-color={actua?.cara.color}>
        <span class="tarjeta-mimica__categoria">Respuesta</span>
        <strong class="tarjeta-bomba__respuesta">{carta.respuesta}</strong>
      </section>
    {:else if paso === "eligiendo" && fase === "jugando"}
      <p class="campo__ayuda alturas__ayuda">Toca la carta que elija {actua?.nombre}.</p>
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
      {:else if paso === "respondiendo"}
        {@render boton("Fallo", "F", "btn--fallo", () => motor.enviar({ tipo: "fallo" }))}
        {@render boton("Acierto", "A", "btn--acierto", () => motor.enviar({ tipo: "acierto" }))}
      {:else if paso === "robo"}
        {@render boton("Nadie", "F", "btn--fallo", () => motor.enviar({ tipo: "fallo" }))}
        {#each equipos as e (e.id)}
          {#if e.id !== actua?.id}
            {@render boton(`La roba ${e.nombre}`, "", "btn--acierto", () => motor.enviar({ tipo: "acierto", equipo: e.id }))}
          {/if}
        {/each}
      {:else if paso === "resultado"}
        {@render boton(ultimo ? "Ver el resultado" : "Siguiente equipo", "Intro", "btn--acierto", () => motor.enviar({ tipo: "siguiente" }))}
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
