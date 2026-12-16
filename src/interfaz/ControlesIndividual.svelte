<script lang="ts">
  import { onDestroy } from "svelte";
  import { esPosicion } from "../datos/formaciones";
  import type { Accion, EstadoPartida } from "../motor/tipos";
  import type { Resultado } from "./sesion";

  interface Props {
    partida: EstadoPartida;
    enviar: (accion: Accion) => void;
    responder: (texto: string) => Resultado | null;
    jugarOtraVez: () => void;
  }
  const { partida, enviar, responder, jugarOtraVez }: Props = $props();

  const AVISO_MS = 2500;

  let escrito = $state("");
  let aviso = $state.raw<Resultado | null>(null);
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(temporizador));

  function alResponder(evento: SubmitEvent) {
    evento.preventDefault();
    mandar(escrito);
  }

  function mandar(texto: string) {
    const resultado = responder(texto);
    if (!resultado) return;
    escrito = "";
    aviso = resultado.tipo === "pasar" ? null : resultado;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => (aviso = null), AVISO_MS);
  }

  function alPulsarTecla(evento: KeyboardEvent) {
    if (evento.key !== "Enter") return;
    // Mantener Intro pulsado no responde ni pasa las letras siguientes
    if (evento.repeat) {
      evento.preventDefault();
      return;
    }
    if (evento.target instanceof HTMLButtonElement) return;
    if (partida.fase === "listo") enviar({ tipo: "empezar" });
    else if (partida.fase === "pausa") enviar({ tipo: "reanudar" });
    // Con la caja vacía, "Responder" está desactivado y el formulario no se envía
    else if (partida.fase === "jugando" && escrito.trim() === "") mandar("");
    else return;
    // Si no, este mismo Intro llegaría a la caja recién creada
    evento.preventDefault();
  }

  // Al usar el ratón, el cursor sigue en la caja de respuesta
  const noEnfocar = (evento: MouseEvent) => evento.preventDefault();
</script>

<svelte:window onkeydown={alPulsarTecla} />

<div class="controles">
  <p class="resultado" data-tono={aviso?.tipo} role="status">
    {#if aviso?.tipo === "acierto"}
      ¡Correcto! {aviso.respuesta}
    {:else if aviso?.tipo === "fallo"}
      {esPosicion(aviso.letra) ? "Era" : `La ${aviso.letra} era`}: <strong>{aviso.respuesta}</strong>
    {/if}
  </p>

  <div class="controles__fila controles__fila--principal">
    {#if partida.fase === "listo"}
      <button class="btn btn--acierto" type="button" onclick={() => enviar({ tipo: "empezar" })}>
        Empezar <kbd class="btn__tecla">Intro</kbd>
      </button>
    {:else if partida.fase === "jugando"}
      <form class="respuesta" autocomplete="off" onsubmit={alResponder}>
        <label class="visually-hidden" for="respuesta">Tu respuesta</label>
        <input
          class="campo__entrada respuesta__entrada"
          id="respuesta"
          type="text"
          maxlength="40"
          placeholder="Escribe tu respuesta"
          autocapitalize="off"
          spellcheck="false"
          bind:value={escrito}
          {@attach (entrada) => entrada.focus()}
        />
        <button class="btn btn--acierto" type="submit" disabled={escrito.trim() === ""} onmousedown={noEnfocar}>
          Responder <kbd class="btn__tecla">Intro</kbd>
        </button>
        <button class="btn btn--pasar" type="button" onmousedown={noEnfocar} onclick={() => mandar("")}>
          Pasar palabra <kbd class="btn__tecla">Intro sin escribir</kbd>
        </button>
      </form>
    {:else if partida.fase === "pausa"}
      <button class="btn btn--acierto" type="button" onclick={() => enviar({ tipo: "reanudar" })}>
        Continuar <kbd class="btn__tecla">Intro</kbd>
      </button>
    {:else if partida.fase === "fin"}
      <button class="btn btn--acierto" type="button" onclick={jugarOtraVez}>Jugar otra vez</button>
    {/if}
  </div>

  <div class="controles__fila">
    {#if partida.fase === "jugando"}
      <button
        class="btn btn--menor"
        type="button"
        onmousedown={noEnfocar}
        onclick={() => enviar({ tipo: "pausar" })}
      >
        Pausa
      </button>
    {:else}
      <button class="btn btn--menor" type="button" onclick={() => enviar({ tipo: "volver" })}>
        Volver al inicio
      </button>
    {/if}
  </div>
</div>
