<script lang="ts">
  import { untrack } from "svelte";
  import { detectarSucesos, SEGUNDOS_AVISO, type Suceso } from "../compartido/sucesos";
  import type { VistaPublica } from "../compartido/vista";
  import { contarLetras } from "../motor/partida";
  import type { EstadoLetra } from "../motor/tipos";
  import { movimientoReducido } from "./movimiento";

  interface Props {
    vista: VistaPublica;
    /** Solo para quien presenta o juega en esta misma pantalla. */
    definicion?: string | undefined;
    /** Solo para quien presenta: sin ella no se dibuja la caja de la respuesta. */
    respuesta?: { texto: string; visible: boolean } | null;
    /** Pantalla del concursante: la letra ocupa el sitio de la definición. */
    enGrande?: boolean;
  }
  const { vista, definicion = "", respuesta = null, enGrande = false }: Props = $props();

  const NOMBRES: Record<EstadoLetra, string> = {
    pendiente: "pendiente",
    acierto: "acertada",
    fallo: "fallada"
  };

  const paso = $derived(360 / vista.rosco.length);
  const letra = $derived(vista.actual === null ? null : vista.rosco[vista.actual]?.letra);
  const total = $derived(contarLetras(vista.rosco));
  const enJuego = $derived(vista.fase === "jugando" || vista.fase === "pausa");
  const letraGrande = $derived(enGrande && vista.fase === "jugando");

  const titulo = $derived.by(() => {
    if (vista.fase === "listo") return vista.nombre ? `¿Todo listo, ${vista.nombre}?` : "¿Todo listo?";
    if (vista.fase === "pausa") return "En pausa";
    if (vista.fase === "fin") return vista.motivoFin === "tiempo" ? "¡Tiempo!" : "¡Rosco completado!";

    const pista = vista.tipoPista === "contiene" ? "Contiene la" : "Empieza por";
    return letraGrande ? pista : `${pista} ${letra}`;
  });

  const texto = $derived.by(() => {
    if (vista.fase === "listo") {
      return enGrande ? "El tiempo está a punto de empezar." : "Pulsa Empezar para poner el tiempo en marcha.";
    }
    if (vista.fase === "pausa") return `Al continuar, sigue la letra ${letra}.`;
    if (vista.fase === "fin") {
      const aciertos = `${total.acierto} ${total.acierto === 1 ? "acierto" : "aciertos"}`;
      return vista.nombre ? `${vista.nombre}: ${aciertos}` : aciertos;
    }
    return definicion;
  });

  // Animaciones de cada jugada, en esta pantalla y en la del concursante
  const discos: HTMLElement[] = $state([]);
  let previa: VistaPublica | null = null;

  $effect(() => {
    const ahora = vista;
    untrack(() => detectarSucesos(previa, ahora).forEach(animar));
    previa = ahora;
  });

  function animar(suceso: Suceso) {
    if (movimientoReducido()) return;

    switch (suceso.tipo) {
      case "acierto":
        discos[suceso.indice]?.animate(
          { translate: ["0 0", "0 -45%", "0 0", "0 -12%", "0 0"] },
          { duration: 550, easing: "ease-out" }
        );
        break;
      case "fallo":
        discos[suceso.indice]?.animate(
          { translate: ["0 0", "-18% 0", "16% 0", "-11% 0", "6% 0", "0 0"] },
          { duration: 450, easing: "ease-in-out" }
        );
        break;
      case "pasar":
        discos[suceso.indice]?.animate({ rotate: ["0deg", "360deg"] }, { duration: 450, easing: "ease-in-out" });
        break;
      case "completado":
        discos.forEach((disco, i) =>
          disco.animate(
            { translate: ["0 0", "0 -55%", "0 0"] },
            { duration: 500, delay: 400 + i * 45, iterations: suceso.pleno ? 2 : 1, easing: "ease-in-out" }
          )
        );
        break;
    }
  }
</script>

<section class="rosco" data-fase={vista.fase} aria-label="Rosco de letras">
  <ol class="rosco__letters">
    {#each vista.rosco as casilla, i (casilla.letra)}
      <li class="letter" style:--angle="{i * paso}deg">
        <span
          class="letter__disc"
          bind:this={discos[i]}
          style:--i={i}
          data-estado={casilla.estado}
          aria-current={i === vista.actual ? "true" : undefined}
        >
          {casilla.letra}<span class="visually-hidden">, {NOMBRES[casilla.estado]}</span>
        </span>
      </li>
    {/each}
  </ol>

  <div class="rosco__center">
    <div aria-live="polite">
      <p class="clue__hint">{titulo}</p>
      {#if letraGrande}
        <p class="clue__letter">{letra}</p>
      {:else}
        <p class="clue__text" class:clue__text--definicion={vista.fase === "jugando"}>{texto}</p>
      {/if}
    </div>
    {#if vista.fase === "jugando" && respuesta}
      <!-- La respuesta no está en la página mientras está oculta -->
      <p class="clue__answer" data-visible={respuesta.visible}>
        {respuesta.visible ? respuesta.texto : "Respuesta oculta"}
      </p>
    {/if}
  </div>

  <div class="counter counter--time" data-aviso={enJuego && vista.segundos <= SEGUNDOS_AVISO}>
    <span class="counter__value">{vista.segundos}</span>
    <span class="counter__label">{vista.fase === "pausa" ? "en pausa" : "segundos"}</span>
  </div>
  <div class="counter counter--hits">
    <span class="counter__value">{total.acierto}</span>
    <span class="counter__label">aciertos</span>
  </div>
</section>
