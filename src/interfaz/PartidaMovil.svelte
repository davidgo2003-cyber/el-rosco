<script lang="ts">
  import type { MensajeMovil } from "../compartido/moviles";
  import Avatar from "./Avatar.svelte";
  import Vidas from "./Vidas.svelte";

  interface Props {
    mensaje: Extract<MensajeMovil, { tipo: "partida" }>;
    responder: (numero: number, texto: string) => Promise<boolean>;
  }
  const { mensaje, responder }: Props = $props();

  const partida = $derived(mensaje.partida);
  const yo = $derived(partida.jugadores[mensaje.yo]!);
  const miTurno = $derived(partida.turno === mensaje.yo && mensaje.fase !== "fin");
  const arde = $derived(partida.espera === 0);
  const nombre = (sitio: number | null) => (sitio === null ? "" : (partida.jugadores[sitio]?.nombre ?? ""));
  const meHaExplotado = $derived(partida.ultima?.tipo === "explosion" && partida.ultima.jugador === mensaje.yo);

  let texto = $state("");
  let enviando = $state(false);
  let sinEnviar = $state(false);

  // Cada pregunta empieza con la caja vacía
  const numero = $derived(partida.numero);
  $effect(() => {
    numero;
    texto = "";
    sinEnviar = false;
  });

  // El navegador no deja vibrar hasta que se toca la página. El iPhone no vibra nunca.
  const vibrar = (patron: number[]) => {
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(patron);
  };
  $effect(() => {
    if (miTurno) vibrar([200]);
  });
  $effect(() => {
    if (meHaExplotado) vibrar([120, 60, 400]);
  });

  async function enviar(evento: SubmitEvent) {
    evento.preventDefault();
    const escrito = texto.trim();
    if (escrito === "" || enviando) return;
    enviando = true;
    const llega = await responder(numero, escrito);
    enviando = false;
    sinEnviar = !llega;
    // Si era otra, se escribe de nuevo desde cero
    if (llega && texto.trim() === escrito) texto = "";
  }
</script>

<div class="movil__caja" data-turno={miTurno}>
  <header class="movil__cabecera">
    <span class="movil__yo final__quien">{#if yo.cara}<Avatar cara={yo.cara} />{/if}{yo.nombre}</span>
    {#if yo.vidas > 0}<Vidas vidas={yo.vidas} total={partida.vidas} />{:else}<span>Fuera</span>{/if}
  </header>

  {#if mensaje.fase === "fin"}
    <h1 class="movil__titulo">{partida.ganador === mensaje.yo ? "¡Has ganado!" : `Gana ${nombre(partida.ganador)}`}</h1>
    {#if partida.ultima}<p class="movil__texto">La última era <strong>{partida.ultima.respuesta}</strong>.</p>{/if}
    <p class="movil__texto">Espera aquí, por si jugáis otra.</p>
  {:else if mensaje.fase === "pausa"}
    <h1 class="movil__titulo">En pausa</h1>
  {:else if miTurno && arde && mensaje.definicion !== null}
    <div class="movil__tiempo" data-apura={partida.segundos <= 5}>
      <span class="movil__segundos">{partida.segundos}</span>
      <span class="movil__barra"><span style:scale="{partida.segundos / partida.duracion} 1"></span></span>
    </div>
    <p class="movil__pista">
      {partida.pista?.tipo === "empieza" ? "Empieza por" : "Contiene la"} {partida.pista?.letra}
    </p>
    <p class="movil__pregunta">{mensaje.definicion}</p>
    <form class="movil__respuesta" autocomplete="off" onsubmit={enviar}>
      <input
        class="campo__entrada"
        type="text"
        maxlength="60"
        autocapitalize="none"
        autocorrect="off"
        spellcheck="false"
        enterkeyhint="send"
        aria-label="Tu respuesta"
        placeholder="Tu respuesta"
        bind:value={texto}
        {@attach (caja) => caja.focus()}
      />
      <button class="btn btn--acierto" type="submit" disabled={enviando}>Enviar</button>
    </form>
    <p class="movil__aviso" role="status">
      {#if sinEnviar}
        No ha llegado. Prueba otra vez.
      {:else if partida.intento}
        «{partida.intento.texto}» no es. ¡Sigue!
      {/if}
    </p>
  {:else}
    {#if partida.ultima}
      <p class="movil__texto">
        {#if partida.ultima.tipo === "acierto"}
          {partida.ultima.jugador === mensaje.yo ? "¡Bien! La has pasado." : `${nombre(partida.ultima.jugador)} ha acertado.`}
        {:else}
          {meHaExplotado ? "¡Te ha explotado!" : `¡Le ha explotado a ${nombre(partida.ultima.jugador)}!`}
        {/if}
        Era <strong>{partida.ultima.respuesta}</strong>.
      </p>
    {/if}
    {#if miTurno}
      <h1 class="movil__titulo">¡Te llega la bomba!</h1>
      <p class="movil__espera">{partida.espera}</p>
    {:else if yo.vidas === 0}
      <h1 class="movil__titulo">Estás fuera</h1>
      <p class="movil__texto">Sigue la partida en la pantalla grande.</p>
    {:else}
      <h1 class="movil__titulo">La tiene {nombre(partida.turno)}</h1>
      <p class="movil__texto">Prepárate, que te puede tocar.</p>
    {/if}
  {/if}
</div>
