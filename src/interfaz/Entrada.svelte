<script lang="ts">
  import { onMount } from "svelte";
  import type { Efecto } from "./sonidos";

  interface Props {
    /** Abre el sonido. Para la página un momento, así que se llama con el telón en negro. */
    preparar: () => void;
    sonar: (efecto: Efecto) => void;
    /** Las fichas ya se van: es el momento de que entre el menú. */
    abrirMenu: () => void;
    terminar: () => void;
  }
  const { preparar, sonar, abrirMenu, terminar }: Props = $props();

  const FICHAS = [
    ["S", "#ffc53a"],
    ["A", "#ff6b7f"],
    ["B", "#3ddc84"],
    ["E", "#62e0ff"],
    ["L", "#b79bff"],
    ["O", "#ff9f5a"],
    ["T", "#ffc53a"],
    ["O", "#ff6b7f"],
    ["D", "#3ddc84"],
    ["O", "#62e0ff"]
  ] as const;

  // Milisegundos
  const ESPERA = 200;
  const ENTRE_FICHAS = 100;
  const CAIDA = 450;
  const OLA = 2050;
  const FIN = 3050;

  let telon: HTMLElement;
  const fichas: HTMLElement[] = $state([]);
  let relojes: ReturnType<typeof setTimeout>[] = [];
  let saliendo = false;

  const tras = (ms: number, hacer: () => void) => relojes.push(setTimeout(hacer, ms));
  function pararRelojes() {
    relojes.forEach(clearTimeout);
    relojes = [];
  }

  onMount(() => {
    let viva = true;
    void document.fonts.ready.then(() => {
      if (!viva || saliendo) return;
      // Da tiempo a que la ventana se vea
      tras(ESPERA, () => {
        preparar();
        // Otro turno: la parada no debe comerse el principio de la caída
        tras(50, caer);
      });
    });
    return () => {
      viva = false;
      pararRelojes();
    };
  });

  function caer() {
    telon.animate({ opacity: [1, 1, 0] }, { duration: 1500, easing: "ease-in", fill: "both" });

    fichas.forEach((ficha, i) => {
      const delay = i * ENTRE_FICHAS;
      const lado = i % 2 ? 1 : -1;
      ficha.animate(
        [
          {
            opacity: 0,
            transform: `translate(${lado * 16}vw, -70vh) scale(3.6) rotate(${lado * 200}deg)`,
            filter: "blur(10px)",
            easing: "cubic-bezier(0.5, 0, 0.9, 0.6)"
          },
          { opacity: 1, transform: "none", filter: "blur(0)", offset: 0.5, easing: "ease-out" },
          { transform: "translateY(-16%) scale(0.97, 1.05)", offset: 0.7, easing: "ease-in" },
          { transform: "scale(1.06, 0.95)", offset: 0.86 },
          { opacity: 1, transform: "none", filter: "blur(0)" }
        ],
        { duration: CAIDA * 2, delay, fill: "both" }
      );
      ficha.children[0]?.animate(
        { opacity: [0.9, 0], scale: [0.9, 2.3] },
        { duration: 650, delay: delay + CAIDA, easing: "ease-out" }
      );
      ficha.children[1]?.animate(
        { translate: ["0 0", "0 -28%", "0 0"] },
        { duration: 480, delay: OLA + i * 70, easing: "ease-in-out" }
      );
      tras(delay + CAIDA, () => sonar({ tipo: "ficha", indice: i }));
    });
    tras(OLA, () => sonar({ tipo: "ola" }));
    tras(FIN, salir);
  }

  function salir() {
    if (saliendo) return;
    saliendo = true;
    pararRelojes();
    // Parte de donde esté cada ficha, por si se salta a medias
    fichas.forEach((ficha, i) => {
      const { transform, opacity } = getComputedStyle(ficha);
      ficha.animate(
        {
          transform: [transform, `translate(-${35 + i * 8}vw, ${(i - 4.5) * 15}vh) scale(1.7)`],
          opacity: [opacity, opacity, "0"]
        },
        { duration: 750, delay: i * 25, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)", fill: "both" }
      );
    });
    telon.animate({ opacity: [getComputedStyle(telon).opacity, "0"] }, { duration: 300, fill: "both" });
    tras(480, abrirMenu);
    tras(1000, terminar);
  }

  function alPulsarTecla(evento: KeyboardEvent) {
    // F11 y los atajos siguen a lo suyo
    if (evento.ctrlKey || evento.altKey || evento.metaKey || /^F\d+$/.test(evento.key) || saliendo) return;
    evento.preventDefault();
    salir();
  }
</script>

<svelte:window onkeydown={alPulsarTecla} onpointerdown={salir} />

<div class="entrada" aria-hidden="true">
  <div class="entrada__telon" bind:this={telon}></div>
  {#each FICHAS as [letra, color], i (i)}
    <div class="entrada__ficha" bind:this={fichas[i]} style:--suyo={color}>
      <span class="entrada__onda"></span>
      <span class="entrada__disco">{letra}</span>
    </div>
  {/each}
</div>
