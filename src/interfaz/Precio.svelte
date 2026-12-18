<script module lang="ts">
  // Se conservan al salir y volver, hasta que se cierra la app
  const elegidos = $state({ tematica: "general", rondas: 8, segundos: 30, cuantos: 2, nombres: ["", "", "", ""] });
</script>

<script lang="ts">
  import { onDestroy, untrack } from "svelte";
  import { readable } from "svelte/store";
  import { conUnidad, crearVistaPrecio, type VistaPrecio } from "../compartido/precio";
  import type { EstadoPantalla } from "../compartido/puente";
  import type { Decorado } from "../compartido/vista";
  import { alternarNombre, MAX_NOMBRE, repartirCaras, type Cara, type Grupo } from "../datos/grupo";
  import { leerApuesta, type ObjetoPrecio } from "../datos/precios";
  import { claveDe } from "../datos/puntuaciones";
  import { crearMotorDe } from "../motor/motor";
  import { resultadoDeJuego } from "../motor/noche";
  import {
    enRonda,
    MAX_EQUIPOS_PRECIO,
    MAX_RONDAS_PRECIO,
    MAX_SEGUNDOS_PRECIO,
    MIN_EQUIPOS_PRECIO,
    MIN_RONDAS_PRECIO,
    MIN_SEGUNDOS_PRECIO,
    precioInicial,
    reducirPrecio
  } from "../motor/precio";
  import AccesosContenido from "./AccesosContenido.svelte";
  import { efectosDePrecio } from "./etiquetas";
  import Guardados from "./Guardados.svelte";
  import MesaPrecio from "./MesaPrecio.svelte";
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
    sesion: Pick<Sesion, "barajarPrecios" | "apuntarVistas">;
    /** Las del juego más las propias. */
    tematicas: readonly string[];
    grupo: Grupo;
    decorado: Decorado;
    sonar: Sonidos["tocar"];
    /** Lo que debe ver la pantalla grande, o null si no hay partida. */
    publicar: (vista: VistaPrecio | null) => void;
    pantalla: EstadoPantalla;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
  }
  const { noche, contenidos, sesion, tematicas, grupo, decorado, sonar, publicar, pantalla, alternarPantalla, alternarSilencio }: Props = $props();

  $effect.pre(() => {
    if (!tematicas.includes(elegidos.tematica)) elegidos.tematica = tematicas[0]!;
  });

  const motor = crearMotorDe(precioInicial(), reducirPrecio, () => performance.now());
  const partida = readable(motor.obtenerEstado(), (avisar) => motor.suscribir(avisar));

  // En la Noche de concurso, los equipos llegan ya puestos y al acabar se apunta el resultado
  untrack(() => {
    if (!noche) return;
    elegidos.cuantos = noche.equipos.length;
    elegidos.nombres = [...noche.equipos, "", "", "", ""].slice(0, Math.max(4, noche.equipos.length));
  });
  $effect(() => {
    if (noche && elegidos.cuantos !== noche.equipos.length) elegidos.cuantos = noche.equipos.length;
  });

  function acabarNoche() {
    const resultado = resultadoDeJuego($partida, nombres.map((n) => equipos.find((x) => x.nombre === n)?.id ?? ""));
    if (resultado) noche?.terminar(resultado);
  }

  let equipos = $state.raw<{ id: string; nombre: string; cara: Cara }[]>([]);
  let mazo = $state.raw<ObjetoPrecio[]>([]);
  /** Lo que se está escribiendo para cada equipo, antes de apuntarlo. */
  let escrito = $state<Record<string, string>>({});

  // ---- Preparar ----
  const escritos = $derived(elegidos.nombres.slice(0, elegidos.cuantos));
  const nombres = $derived(escritos.map((nombre, i) => nombre.trim().replace(/\s+/g, " ") || `Equipo ${i + 1}`));
  const repetido = $derived(new Set(nombres.map(claveDe)).size < nombres.length);
  const esElegido = (nombre: string) => escritos.some((n) => claveDe(n) === claveDe(nombre));

  function elegirGuardado(nombre: string) {
    elegidos.nombres = alternarNombre(elegidos.nombres, nombre);
    elegidos.cuantos = Math.max(elegidos.cuantos, elegidos.nombres.indexOf(nombre) + 1);
  }

  /** El objeto número n del mazo; si se acaba, se baraja otro detrás. */
  function objetoDe(n: number): ObjetoPrecio {
    if (n >= mazo.length - 2) mazo = [...mazo, ...sesion.barajarPrecios(elegidos.tematica)];
    return mazo[n]!;
  }

  function preparar() {
    if (repetido) return;
    const caras = repartirCaras(grupo, nombres);
    equipos = nombres.map((nombre, i) => ({ id: `e${i}`, nombre, cara: caras[i]! }));
    mazo = sesion.barajarPrecios(elegidos.tematica);
    escrito = {};
    const { rondas, segundos } = elegidos;
    motor.enviar({ tipo: "configurar", equipos: equipos.map((e) => e.id), rondas, segundos, precio: objetoDe(0).cifra });
  }

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    preparar();
  }

  // ---- La partida ----
  const fase = $derived($partida.fase);
  const paso = $derived($partida.paso);
  const objeto = $derived(mazo[$partida.objeto] ?? null);
  const pensando = $derived(fase === "jugando" && paso === "pensando");
  const juegan = $derived(equipos.filter((e) => enRonda($partida).includes(e.id)));

  /** Apunta lo escrito para un equipo; vacío lo quita. */
  function apuntar(id: string) {
    const texto = (escrito[id] ?? "").trim();
    if (texto === "") return motor.enviar({ tipo: "quitar", equipo: id });
    const cantidad = leerApuesta(texto);
    if (cantidad !== null) motor.enviar({ tipo: "apostar", equipo: id, cantidad });
  }

  function revelar() {
    for (const e of juegan) apuntar(e.id);
    motor.enviar({ tipo: "revelar" });
  }

  function siguiente() {
    escrito = {};
    motor.enviar({ tipo: "siguiente", precio: objetoDe($partida.objeto + 1).cifra });
  }

  // Cada objeto se apunta como visto cuando sale
  $effect(() => {
    const visto = mazo[$partida.objeto];
    if (visto && fase !== "configuracion" && fase !== "fin") untrack(() => sesion.apuntarVistas([visto.id]));
  });

  // Al corregir vuelve lo que estaba apuntado a las cajas
  $effect(() => {
    const apuestas = $partida.apuestas;
    if (paso !== "pensando") return;
    untrack(() => {
      for (const [id, cantidad] of Object.entries(apuestas)) {
        if (leerApuesta(escrito[id] ?? "") !== cantidad) escrito[id] = String(cantidad);
      }
    });
  });

  // ---- Lo que se ve ----
  const vista = $derived(crearVistaPrecio($partida, equipos, mazo, decorado));
  const enTexto = $derived(JSON.stringify(vista));
  let previa: VistaPrecio | null = null;
  $effect(() => {
    const ahora = JSON.parse(enTexto) as VistaPrecio | null;
    untrack(() => publicar(ahora));
    if (ahora) for (const efecto of efectosDePrecio(previa, ahora)) sonar(efecto);
    previa = ahora;
  });

  const desconectar = conectarReloj(motor);
  onDestroy(() => {
    desconectar();
    publicar(null);
  });

  const enCaja = (evento: KeyboardEvent) => evento.target instanceof HTMLInputElement;

  function alPulsarTecla(evento: KeyboardEvent) {
    if (fase === "configuracion" || evento.altKey || evento.metaKey) return;
    if (evento.key.toLowerCase() === "z" && evento.ctrlKey) {
      evento.preventDefault();
      if (!evento.repeat) motor.enviar({ tipo: "corregir" });
      return;
    }
    if (evento.ctrlKey || evento.repeat || evento.target instanceof HTMLButtonElement) return;
    // En las cajas de cifras, Intro apunta y pasa a la siguiente; las letras se escriben
    if (enCaja(evento)) return;
    if (esTeclaSilencio(evento)) return alternarSilencio();
    const tecla = evento.key.toLowerCase();
    if (tecla === "p" && (fase === "jugando" || fase === "pausa")) {
      motor.enviar({ tipo: fase === "jugando" ? "pausar" : "reanudar" });
    } else if (tecla !== "enter") return;
    else if (fase === "listo") motor.enviar({ tipo: "empezar" });
    else if (fase === "pausa") motor.enviar({ tipo: "reanudar" });
    else if (paso === "pensando") revelar();
    else if (paso === "resultado") siguiente();
    else return;
    evento.preventDefault();
  }

  function alEscribir(evento: KeyboardEvent, i: number, id: string) {
    if (evento.key !== "Enter") return;
    evento.preventDefault();
    apuntar(id);
    const cajas = [...document.querySelectorAll<HTMLInputElement>(".precio__apuntar input")];
    const otra = cajas[i + 1];
    if (otra) otra.focus();
    else (evento.target as HTMLInputElement).blur();
  }

  const noEnfocar = (evento: MouseEvent) => evento.preventDefault();
  const ultima = $derived(!$partida.empatados && $partida.ronda + 1 >= $partida.rondas);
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
      <h1 class="inicio__titulo inicio__titulo--largo">Sin pasarse</h1>
      <p class="inicio__modo">Precios y otras cifras: gana quien más se acerca sin pasarse</p>
    </header>

    <fieldset class="campo">
      <legend class="campo__nombre">Equipos</legend>
      <div class="opciones">
        {#each { length: MAX_EQUIPOS_PRECIO - MIN_EQUIPOS_PRECIO + 1 }, i (i)}
          <label class="opcion">
            <input class="visually-hidden" type="radio" name="cuantos" value={i + MIN_EQUIPOS_PRECIO} bind:group={elegidos.cuantos} />
            {i + MIN_EQUIPOS_PRECIO}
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
        <label class="campo__nombre" for="tematica-precio">Temática</label>
        <select class="campo__entrada" id="tematica-precio" bind:value={elegidos.tematica}>
          {#each tematicas as tematica (tematica)}
            <option value={tematica}>{conMayuscula(tematica)}</option>
          {/each}
        </select>
      </div>
      {#if contenidos}<AccesosContenido {...contenidos} que="tus cartas" />{/if}
      <div class="campo">
        <label class="campo__nombre" for="rondas-precio">
          Rondas
          <span class="campo__valor">{elegidos.rondas}</span>
        </label>
        <input class="campo__deslizador" id="rondas-precio" type="range" min={MIN_RONDAS_PRECIO} max={MAX_RONDAS_PRECIO} bind:value={elegidos.rondas} />
      </div>
      <div class="campo">
        <label class="campo__nombre" for="tiempo-precio">
          Tiempo para pensar
          <span class="campo__valor">{elegidos.segundos} s</span>
        </label>
        <input
          class="campo__deslizador"
          id="tiempo-precio"
          type="range"
          min={MIN_SEGUNDOS_PRECIO}
          max={MAX_SEGUNDOS_PRECIO}
          step="5"
          bind:value={elegidos.segundos}
        />
      </div>
    </div>
    <p class="campo__ayuda">
      Precios, años, medidas... El más cercano sin pasarse gana 1 punto; si lo clava, 3. Los precios son aproximados, de una tienda normal en España.
    </p>

    <button class="btn btn--menor" type="button" onclick={alternarPantalla}>
      {pantalla.abierta ? "Cerrar pantalla grande" : "Abrir pantalla grande"}
    </button>
    <button class="btn btn--acierto" type="submit" disabled={repetido}>Jugar</button>
  </form>
{:else if vista}
  <div class="mimica__panel">
    <MesaPrecio {vista} />

    {#if objeto && fase !== "fin"}
      {#if paso === "pensando"}
        <p class="precio__real">La cifra (solo la ves tú): <strong>{conUnidad(objeto.cifra, objeto.unidad)}</strong></p>
        <div class="precio__apuntar" role="group" aria-label="Lo que dice cada equipo">
          {#each juegan as e, i (e.id)}
            <label class="campo">
              <span class="campo__nombre">{e.nombre}{e.id in $partida.apuestas ? ` · ${conUnidad($partida.apuestas[e.id]!, objeto.unidad)}` : ""}</span>
              <input
                class="campo__entrada"
                type="text"
                inputmode="numeric"
                placeholder={objeto.unidad ? `Cifra en ${objeto.unidad}` : "Cifra"}
                disabled={fase !== "jugando"}
                bind:value={escrito[e.id]}
                onblur={() => apuntar(e.id)}
                onkeydown={(evento) => alEscribir(evento, i, e.id)}
              />
            </label>
          {/each}
        </div>
      {/if}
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
      {:else if pensando}
        {@render boton("Destapar la cifra", "Intro", "btn--acierto", revelar)}
      {:else if paso === "resultado"}
        {@render boton(ultima ? "Ver el resultado" : "Siguiente carta", "Intro", "btn--acierto", siguiente)}
      {/if}
    </div>
    <div class="controles__fila">
      {#if fase !== "listo" && fase !== "fin"}
        {@render boton("Corregir", "Ctrl+Z", "btn--menor", () => motor.enviar({ tipo: "corregir" }), paso === "resultado" && $partida.antes !== null)}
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
