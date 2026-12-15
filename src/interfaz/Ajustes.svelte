<script lang="ts">
  interface Props {
    silencio: boolean;
    alternarSilencio: () => void;
    entrada: boolean;
    alternarEntrada: () => void;
    verEntrada: () => void;
  }
  const { silencio, alternarSilencio, entrada, alternarEntrada, verEntrada }: Props = $props();

  const puente = window.presentador;
  let hayClave = $state<boolean | null>(null);
  void puente?.estadoIA().then((estado) => (hayClave = estado.hayClave));

  async function quitarClave() {
    await puente?.borrarClaveIA();
    hayClave = false;
  }
</script>

<section class="inicio inicio--ajustes" aria-labelledby="titulo-ajustes">
  <h1 class="inicio__titulo" id="titulo-ajustes">Ajustes</h1>

  <label class="interruptor">
    Sonido
    <input type="checkbox" role="switch" checked={!silencio} onchange={alternarSilencio} />
  </label>

  <label class="interruptor">
    Animación al abrir el juego
    <input type="checkbox" role="switch" checked={entrada} onchange={alternarEntrada} />
  </label>
  <button class="btn btn--menor" type="button" onclick={verEntrada}>Ver la animación</button>

  {#if hayClave !== null}
    <div class="campo">
      <p class="interruptor">Clave de la IA</p>
      {#if hayClave}
        <p class="campo__ayuda">Hay una clave guardada y cifrada en este ordenador.</p>
        <button class="btn btn--menor" type="button" onclick={quitarClave}>Quitar mi clave</button>
      {:else}
        <p class="campo__ayuda">No hay ninguna. El juego te la pedirá al crear un rosco con IA.</p>
      {/if}
    </div>
  {/if}

  <p class="campo__ayuda">Pulsa F11 para poner o quitar la pantalla completa.</p>
</section>
