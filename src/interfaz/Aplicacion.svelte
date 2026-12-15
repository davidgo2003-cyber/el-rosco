<script lang="ts">
  import { readable } from "svelte/store";
  import type { Motor } from "../motor/motor";
  import Escenario from "./Escenario.svelte";
  import Rosco from "./Rosco.svelte";

  const { motor }: { motor: Motor } = $props();

  // El motor no cambia mientras la app está abierta
  // svelte-ignore state_referenced_locally
  const partida = readable(motor.obtenerEstado(), (avisar) => motor.suscribir(avisar));
</script>

<Escenario />

<main class="game">
  <Rosco partida={$partida} />

  <!-- Los controles se activan en la Fase 1 -->
  <form class="answer" autocomplete="off">
    <label class="visually-hidden" for="respuesta">Tu respuesta</label>
    <input class="answer__input" id="respuesta" type="text" placeholder="Escribe tu respuesta" disabled />
    <button class="btn btn--answer" type="submit" disabled>Responder</button>
    <button class="btn btn--pass" type="button" disabled>Pasar palabra</button>
  </form>
</main>
