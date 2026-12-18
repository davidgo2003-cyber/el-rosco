<script lang="ts">
  import { onDestroy } from "svelte";
  import type { ErrorEntrar, MensajeMovil } from "../compartido/moviles";
  import PartidaMovil from "./PartidaMovil.svelte";
  import PulsadorMovil from "./PulsadorMovil.svelte";

  const SENAL_MS = 4000;

  const TEXTOS: Record<ErrorEntrar, string> = {
    codigo: "Ese código no es. Míralo en la pantalla grande.",
    nombre: "Escribe tu nombre.",
    equipo: "Elige tu equipo.",
    repetido: "Ya hay alguien con ese nombre. Prueba con otro.",
    llena: "La sala está llena.",
    empezada: "La partida ya ha empezado. Espera a la siguiente.",
    espera: "Demasiados intentos. Espera un minuto.",
    red: "No hay conexión con el juego. ¿Estás en el wifi de casa?"
  };

  let etapa = $state<"cargando" | "puerta" | "sala">("cargando");
  let sala = $state.raw<Extract<MensajeMovil, { tipo: "sala" }> | null>(null);
  let partida = $state.raw<Extract<MensajeMovil, { tipo: "partida" | "pulsadores" }> | null>(null);
  let codigo = $state(/^#\d{4}$/.test(location.hash) ? location.hash.slice(1) : "");
  let nombre = $state("");
  let aviso = $state("");
  let enviando = $state(false);
  let cortado = $state(false);
  /** En la Noche de concurso, en vez de escribir el nombre se elige el equipo. */
  let equipos = $state.raw<string[] | null>(null);

  // Con el código completo, se mira si hay que elegir equipo
  $effect(() => {
    const puesto = codigo.trim();
    if (etapa !== "puerta" || !/^\d{4}$/.test(puesto)) {
      equipos = null;
      return;
    }
    void mandar("/puerta", { codigo: puesto }).then(({ estado, dato }) => {
      if (codigo.trim() !== puesto) return;
      if (estado === 200) equipos = dato.equipos ?? null;
      else if (dato.error) aviso = TEXTOS[dato.error];
    });
  });

  function elegirEquipo(equipo: string) {
    nombre = equipo;
    void entrar();
  }

  const yo = $derived(sala?.jugadores.find((j) => j.id === sala?.yo));

  async function mandar(ruta: string, dato: object = {}): Promise<{ estado: number; dato: { error?: ErrorEntrar; conFlujo?: boolean; equipos?: string[] | null } }> {
    try {
      const respuesta = await fetch(ruta, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dato),
        signal: AbortSignal.timeout(5000)
      });
      return { estado: respuesta.status, dato: await respuesta.json() };
    } catch {
      return { estado: 0, dato: {} };
    }
  }

  let flujo: EventSource | undefined;
  function irALaPuerta(texto = "") {
    flujo?.close();
    flujo = undefined;
    sala = null;
    partida = null;
    document.documentElement.dataset.decorado = "plato";
    cortado = false;
    aviso = texto;
    etapa = "puerta";
  }

  function conectar() {
    flujo?.close();
    const nuevo = new EventSource("/eventos");
    flujo = nuevo;
    nuevo.onmessage = (evento) => {
      if (flujo !== nuevo) return;
      const mensaje = JSON.parse(evento.data) as MensajeMovil;
      if (mensaje.tipo === "fuera" || mensaje.tipo === "cerrada") {
        return irALaPuerta(mensaje.tipo === "fuera" ? "Te han sacado de la sala." : "La sala se ha cerrado.");
      }
      if (mensaje.tipo === "partida" || mensaje.tipo === "pulsadores") {
        partida = mensaje;
        document.documentElement.dataset.decorado = mensaje.decorado;
      } else {
        sala = mensaje;
        partida = null;
      }
      cortado = false;
      etapa = "sala";
    };
    nuevo.onerror = () => {
      if (flujo !== nuevo) return;
      // Cerrado del todo: el juego no nos conoce. Si no, el navegador lo vuelve a intentar solo.
      if (nuevo.readyState === EventSource.CLOSED && etapa === "cargando") irALaPuerta();
      else cortado = true;
    };
  }

  async function darSenal() {
    if (etapa !== "sala") return;
    const { estado, dato } = await mandar("/sigo");
    if (etapa !== "sala") return;
    if (estado === 401) irALaPuerta("La sala ha cambiado. Vuelve a entrar.");
    else if (estado === 0) cortado = true;
    else if (cortado || dato.conFlujo === false) conectar();
  }
  const senales = setInterval(darSenal, SENAL_MS);
  // Al volver a encender la pantalla, la conexión puede estar rota sin que el móvil lo sepa
  const alVolver = () => {
    if (document.visibilityState === "visible" && etapa === "sala") conectar();
  };
  document.addEventListener("visibilitychange", alVolver);
  onDestroy(() => {
    clearInterval(senales);
    document.removeEventListener("visibilitychange", alVolver);
    flujo?.close();
  });

  async function entrar(evento?: SubmitEvent) {
    evento?.preventDefault();
    if (enviando) return;
    if (nombre.trim() === "") {
      aviso = TEXTOS.nombre;
      return;
    }
    enviando = true;
    aviso = "";
    const { estado, dato } = await mandar("/entrar", { codigo: codigo.trim(), nombre });
    enviando = false;
    if (estado === 200) conectar();
    else {
      aviso = TEXTOS[dato.error ?? "red"];
      // El equipo lo ha cogido otro móvil: se vuelve a mirar cuáles quedan
      if (equipos) {
        const respuesta = await mandar("/puerta", { codigo: codigo.trim() });
        equipos = respuesta.dato.equipos ?? null;
      }
    }
  }

  async function salir() {
    await mandar("/salir");
    irALaPuerta();
  }

  conectar();
</script>

<main class="movil">
  {#if etapa === "cargando"}
    <p class="movil__texto">Conectando…</p>
  {:else if etapa === "puerta"}
    <form class="movil__caja" autocomplete="off" onsubmit={entrar}>
      <h1 class="movil__titulo movil__titulo--largo">Sabelotodo</h1>
      <div class="campo">
        <label class="campo__nombre" for="codigo">Código de la pantalla</label>
        <input
          class="campo__entrada movil__codigo"
          id="codigo"
          type="text"
          inputmode="numeric"
          maxlength="4"
          bind:value={codigo}
        />
      </div>
      {#if equipos}
        <div class="campo">
          <span class="campo__nombre">Elige tu equipo</span>
          <div class="movil__equipos">
            {#each equipos as equipo (equipo)}
              <button class="btn btn--menor" type="button" disabled={enviando} onclick={() => elegirEquipo(equipo)}>{equipo}</button>
            {:else}
              <p class="movil__texto">Todos los equipos tienen ya su móvil.</p>
            {/each}
          </div>
        </div>
        <p class="movil__aviso" role="alert">{aviso}</p>
      {:else}
        <div class="campo">
          <label class="campo__nombre" for="nombre">Tu nombre</label>
          <input
            class="campo__entrada"
            id="nombre"
            type="text"
            maxlength="16"
            autocapitalize="words"
            spellcheck="false"
            enterkeyhint="go"
            bind:value={nombre}
          />
        </div>
        <p class="movil__aviso" role="alert">{aviso}</p>
        <button class="btn btn--acierto" type="submit" disabled={enviando}>Entrar</button>
      {/if}
    </form>
  {:else if partida?.tipo === "pulsadores"}
    <PulsadorMovil mensaje={partida} pulsar={(numero) => void mandar("/pulsar", { numero })} />
  {:else if partida}
    <PartidaMovil
      mensaje={partida}
      responder={async (numero, texto) => {
        const { estado } = await mandar("/responder", { numero, texto });
        // 409: ha llegado, pero la pregunta ya había pasado
        return estado === 200 || estado === 409;
      }}
    />
  {:else if sala && yo}
    <div class="movil__caja">
      <p class="movil__texto">Estás dentro</p>
      <h1 class="movil__titulo">{yo.nombre}</h1>
      <button class="btn movil__saludo" type="button" onclick={() => mandar("/saludar")}>¡Hola!</button>
      <p class="movil__texto">Púlsalo y mira la pantalla grande.</p>
      <ul class="movil__lista" aria-label="Jugadores">
        {#each sala.jugadores as jugador (jugador.id)}
          <li data-conectado={jugador.conectado}>{jugador.nombre}</li>
        {/each}
      </ul>
      <button class="enlace" type="button" onclick={salir}>Salir de la sala</button>
    </div>
  {/if}
  {#if cortado}<p class="movil__corte" role="status">Sin conexión. Volviendo a entrar…</p>{/if}
</main>
