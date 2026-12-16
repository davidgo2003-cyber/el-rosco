<script lang="ts">
  import { untrack } from "svelte";
  import { detectarSucesos, SEGUNDOS_AVISO, type Suceso } from "../compartido/sucesos";
  import type { VistaPublica } from "../compartido/vista";
  import { contarLetras } from "../motor/partida";
  import type { EstadoLetra } from "../motor/tipos";
  import Guirnalda from "./Guirnalda.svelte";
  import { caminoCorto, movimientoReducido } from "./movimiento";
  import { contar } from "./texto";

  interface Props {
    vista: VistaPublica;
    /** Solo para quien presenta o juega en esta misma pantalla. */
    definicion?: string | undefined;
    /** Solo para quien presenta: la ve siempre, para saber si el concursante acierta. */
    respuesta?: string | undefined;
    /** Pantalla del concursante: la letra ocupa el sitio de la definición. */
    enGrande?: boolean;
    /** En un duelo: ya ha cedido el turno y se ve un momento cómo ha quedado. */
    despedida?: boolean;
  }
  const { vista, definicion = "", respuesta, enGrande = false, despedida = false }: Props = $props();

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
    if (despedida) {
      if (vista.segundos === 0) return "¡Tiempo!";
      if (vista.actual === null) return "¡Rosco completado!";
      return vista.ultimaJugada?.tipo === "fallo" ? "Fallo" : "Pasa palabra";
    }
    if (vista.duelo?.cambio) return `Turno de ${vista.nombre}`;
    if (vista.fase === "pausa") return "En pausa";
    if (vista.record) return "¡Nuevo récord!";
    if (vista.fase === "fin") return vista.motivoFin === "tiempo" ? "¡Tiempo!" : "¡Rosco completado!";

    const pista = vista.tipoPista === "contiene" ? "Contiene la" : "Empieza por";
    return letraGrande ? pista : `${pista} ${letra}`;
  });

  const texto = $derived.by(() => {
    if (vista.fase === "listo") {
      return enGrande ? "El tiempo está a punto de empezar." : "Pulsa Empezar para poner el tiempo en marcha.";
    }
    if (despedida) return `${vista.nombre}: ${contar(total.acierto, "acierto")}`;
    if (vista.fase === "pausa") return `Al continuar, sigue la letra ${letra}.`;
    if (vista.fase === "fin") {
      const aciertos = contar(total.acierto, "acierto");
      return vista.nombre ? `${vista.nombre}: ${aciertos}` : aciertos;
    }
    return definicion;
  });

  // El primer plano es solo para jugar: antes de empezar y al final se ve el rosco entero.
  // El concursante no tiene una definición que leer, así que también lo ve entero.
  const camara = $derived(vista.camara === "cerca" && (enGrande || !enJuego) ? "inclina" : vista.camara);

  // En primer plano gira el rosco; en las demás cámaras, solo se mueve el foco
  let giro = $state(0);
  let atencion = $state(0);
  $effect.pre(() => {
    // La cámara se queda en la letra que acaba de jugar
    if (despedida) return;
    const angulo = (vista.actual ?? 0) * paso;
    giro = caminoCorto(giro, camara === "cerca" ? 90 - angulo : 0);
    atencion = caminoCorto(atencion, angulo);
  });

  let plano: HTMLElement;
  let destello: HTMLElement;

  /** Luz de color que sale de la letra. Con la cámara fija no hay. */
  function iluminar(indice: number, color: string) {
    const disco = discos[indice]?.getBoundingClientRect();
    if (!disco || camara === "fija") return;
    destello.style.setProperty("--x", `${disco.x + disco.width / 2}px`);
    destello.style.setProperty("--y", `${disco.y + disco.height / 2}px`);
    destello.style.setProperty("--color", color);
    destello.animate({ opacity: [0, 0.7, 0] }, { duration: 650, easing: "ease-out" });
  }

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
        iluminar(suceso.indice, "var(--green)");
        discos[suceso.indice]?.animate(
          { translate: ["0 0", "0 -45%", "0 0", "0 -12%", "0 0"] },
          { duration: 550, easing: "ease-out" }
        );
        break;
      case "fallo":
        iluminar(suceso.indice, "var(--red)");
        if (camara !== "fija") {
          // Se suma a la posición de la cámara
          plano.animate(
            { translate: ["0 0", "-9px 0", "8px 0", "-5px 0", "3px 0", "0 0"] },
            { duration: 340, composite: "add" }
          );
        }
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

<section
  class="rosco"
  data-fase={vista.fase}
  data-camara={camara}
  aria-label="Rosco de letras"
  style:--giro="{giro}deg"
  style:--atencion="{atencion}deg"
>
  <div class="rosco__destello" bind:this={destello}></div>
  <div class="rosco__plano" bind:this={plano}>
    <div class="rosco__foco"></div>
    {#if vista.decorado === "navidad"}
      <Guirnalda
        prisa={vista.motivoFin === "completado" || (enJuego && vista.segundos <= SEGUNDOS_AVISO)}
        quieta={vista.fase === "pausa"}
      />
    {/if}
    <div class="rosco__fondo"></div>
    <ol class="rosco__letters">
      {#each vista.rosco as casilla, i (casilla.letra)}
        <li class="letter" style:--angle="{i * paso}deg">
          <span
            class="letter__disc"
            bind:this={discos[i]}
            style:--i={i}
            data-estado={casilla.estado}
            aria-current={i === vista.actual && !despedida ? "true" : undefined}
          >
            {casilla.letra}<span class="visually-hidden">, {NOMBRES[casilla.estado]}</span>
          </span>
        </li>
      {/each}
    </ol>
  </div>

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
      <p class="clue__answer"><span class="visually-hidden">Respuesta: </span>{respuesta}</p>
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

  {#if camara === "cerca"}
    <!-- En primer plano no caben todas las letras: esta tira las resume -->
    <div class="rosco__tira" aria-hidden="true">
      {#each vista.rosco as casilla, i (casilla.letra)}
        <span data-estado={casilla.estado} data-actual={i === vista.actual}>{casilla.letra}</span>
      {/each}
    </div>
  {/if}
</section>
