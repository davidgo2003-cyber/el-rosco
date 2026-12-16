<script lang="ts">
  import type { Accion, EstadoPartida } from "../motor/tipos";
  import { sePuedeDeshacer } from "../motor/partida";
  import { accionDeTecla, esTeclaSilencio } from "./teclado";

  interface Props {
    partida: EstadoPartida;
    enviar: (accion: Accion) => void;
    jugarOtraVez: () => void;
    pantallaAbierta: boolean;
    alternarPantalla: () => void;
    alternarSilencio: () => void;
  }
  const {
    partida,
    enviar,
    jugarOtraVez,
    pantallaAbierta,
    alternarPantalla,
    alternarSilencio
  }: Props = $props();

  const hayQueDeshacer = $derived(sePuedeDeshacer(partida));

  function alPulsarTecla(evento: KeyboardEvent) {
    // Intro sobre un botón enfocado ya lo pulsa el navegador
    if (evento.key === "Enter" && evento.target instanceof HTMLButtonElement) return;

    if (esTeclaSilencio(evento)) {
      if (!evento.repeat) alternarSilencio();
      return;
    }

    const accion = accionDeTecla(evento, partida.fase);
    if (!accion) return;
    evento.preventDefault();
    // Mantener una tecla pulsada no repite la jugada
    if (!evento.repeat) enviar(accion);
  }

  // Con el ratón, los botones no se quedan con el foco del teclado
  const noEnfocar = (evento: MouseEvent) => evento.preventDefault();
</script>

<svelte:window onkeydown={alPulsarTecla} />

{#snippet boton(texto: string, tecla: string, clase: string, alPulsar: () => void, activo = true)}
  <button
    class="btn {clase}"
    type="button"
    disabled={!activo}
    onmousedown={noEnfocar}
    onclick={alPulsar}
  >
    {texto}
    {#if tecla}<kbd class="btn__tecla">{tecla}</kbd>{/if}
  </button>
{/snippet}

<div class="controles" role="group" aria-label="Controles del presentador">
  <div class="controles__fila controles__fila--principal">
    {#if partida.fase === "listo"}
      {@render boton("Empezar", "Intro", "btn--acierto", () => enviar({ tipo: "empezar" }))}
    {:else if partida.fase === "jugando"}
      {@render boton("Fallo", "F  ←", "btn--fallo", () => enviar({ tipo: "fallo" }))}
      {@render boton("Pasar palabra", "Espacio", "btn--pasar", () => enviar({ tipo: "pasar" }))}
      {@render boton("Acierto", "A  →", "btn--acierto", () => enviar({ tipo: "acierto" }))}
    {:else if partida.fase === "pausa"}
      {@render boton("Continuar", "P", "btn--acierto", () => enviar({ tipo: "reanudar" }))}
    {:else if partida.fase === "fin"}
      {@render boton(partida.duelo ? "Revancha" : "Jugar otra vez", "", "btn--acierto", jugarOtraVez)}
    {/if}
  </div>

  <div class="controles__fila">
    {#if partida.fase !== "listo"}
      {@render boton("Deshacer", "Ctrl+Z", "btn--menor", () => enviar({ tipo: "deshacer" }), hayQueDeshacer)}
    {/if}
    {#if partida.fase === "jugando"}
      {@render boton("Pausa", "P", "btn--menor", () => enviar({ tipo: "pausar" }))}
    {:else}
      {@render boton(
        pantallaAbierta ? "Cerrar pantalla del concursante" : "Abrir pantalla del concursante",
        "",
        "btn--menor",
        alternarPantalla
      )}
      {@render boton("Volver al inicio", "", "btn--menor", () => enviar({ tipo: "volver" }))}
    {/if}
  </div>
</div>
