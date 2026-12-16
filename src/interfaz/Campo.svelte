<script lang="ts">
  import { untrack } from "svelte";
  import { detectarSucesos, SEGUNDOS_AVISO, type Suceso } from "../compartido/sucesos";
  import type { VistaPublica } from "../compartido/vista";
  import { esPosicion, FORMACIONES, nombreDePosicion, type Formacion } from "../datos/formaciones";
  import { contarLetras } from "../motor/partida";
  import { movimientoReducido } from "./movimiento";
  import { ALTO, ANCHO, arco, proyectar, trazar } from "./perspectiva";
  import { contar } from "./texto";

  interface Props {
    vista: VistaPublica;
    formacion: Formacion;
    /** Solo para quien presenta o juega en esta misma pantalla. */
    definicion?: string | undefined;
    /** Solo para quien presenta: la ve siempre, para saber si el concursante acierta. */
    respuesta?: string | undefined;
    /** Pantalla del concursante: el campo ocupa casi todo y no hay pista. */
    enGrande?: boolean;
    /** En un duelo: ya ha cedido el turno y se ve un momento cómo ha quedado. */
    despedida?: boolean;
  }
  const { vista, formacion, definicion = "", respuesta, enGrande = false, despedida = false }: Props = $props();

  const ESTADOS = { pendiente: "pendiente", acierto: "acertada", fallo: "fallada" };
  const CAMISETA =
    "M-5 -9L-10.5 -5.5L-8.5 .5L-5.8 -.8L-5.8 9.5L5.8 9.5L5.8 -.8L8.5 .5L10.5 -5.5L5 -9Q0 -5.6 -5 -9Z";

  const FRANJAS = [0, 2, 4, 6, 8].map((n) =>
    trazar([[-1, n / 10], [1, n / 10], [1, (n + 1) / 10], [-1, (n + 1) / 10]], true)
  );
  const LINEAS = [
    trazar([[-1, 0], [1, 0], [1, 1], [-1, 1]], true),
    trazar([[-1, 0.5], [1, 0.5]]),
    trazar(arco(0, 0.5, 0.27, 0.09), true),
    ...[0, 1].flatMap((fondo) => {
      const y = (d: number) => Math.abs(fondo - d);
      return [
        trazar([[-0.59, y(0)], [-0.59, y(0.157)], [0.59, y(0.157)], [0.59, y(0)]]),
        trazar([[-0.27, y(0)], [-0.27, y(0.052)], [0.27, y(0.052)], [0.27, y(0)]]),
        trazar(arco(0, 0.157, 0.21, 0.045, 0, 180).map(([x, d]) => [x, y(d)] as const))
      ];
    })
  ];

  const sitios = $derived(FORMACIONES[formacion].map(({ x, y }) => proyectar(x, y)));
  // Primero las del fondo, para que las de delante queden por encima
  const orden = $derived(sitios.map((_, i) => i).sort((a, b) => sitios[a]!.y - sitios[b]!.y));

  const total = $derived(contarLetras(vista.rosco));
  const enJuego = $derived(vista.fase === "jugando" || vista.fase === "pausa");
  const casilla = $derived(vista.actual === null ? undefined : vista.rosco[vista.actual]?.letra);
  const nombre = $derived(casilla && esPosicion(casilla) ? nombreDePosicion(casilla) : "");

  const titulo = $derived.by(() => {
    if (vista.fase === "listo") return vista.nombre ? `¿Todo listo, ${vista.nombre}?` : "¿Todo listo?";
    if (despedida) {
      if (vista.segundos === 0) return "¡Tiempo!";
      if (vista.actual === null) return "¡Once completado!";
      return vista.ultimaJugada?.tipo === "fallo" ? "Fallo" : "Pasa palabra";
    }
    if (vista.duelo?.cambio) return `Turno de ${vista.nombre}`;
    if (vista.fase === "pausa") return "En pausa";
    if (vista.record) return "¡Nuevo récord!";
    if (vista.fase === "fin") return vista.motivoFin === "tiempo" ? "¡Tiempo!" : "¡Once completado!";
    return nombre;
  });

  const texto = $derived.by(() => {
    if (vista.fase === "listo") {
      return enGrande ? "El tiempo está a punto de empezar." : "Pulsa Empezar para poner el tiempo en marcha.";
    }
    if (despedida) return `${vista.nombre}: ${contar(total.acierto, "acierto")}`;
    if (vista.fase === "pausa") return `Al continuar, sigue: ${nombre.toLowerCase()}.`;
    if (vista.fase === "fin") {
      const aciertos = contar(total.acierto, "acierto");
      return vista.nombre ? `${vista.nombre}: ${aciertos}` : aciertos;
    }
    return definicion;
  });

  // El concursante no tiene una pista que leer: ve el campo casi entero
  const plano = $derived(!enJuego ? "fija" : vista.camara === "cerca" && enGrande ? "inclina" : vista.camara);

  // La cámara se queda en la última jugada al acabar y al ceder el turno
  let foco = $state.raw({ x: ANCHO / 2, y: ALTO / 2 });
  $effect.pre(() => {
    if (vista.actual !== null && !despedida) foco = sitios[vista.actual]!;
  });

  const camisetas: SVGElement[] = $state([]);
  let previa: VistaPublica | null = null;
  $effect(() => {
    const ahora = vista;
    untrack(() => detectarSucesos(previa, ahora).forEach(animar));
    previa = ahora;
  });

  function animar(suceso: Suceso) {
    if (movimientoReducido()) return;
    const mover = (i: number, pasos: Keyframe | PropertyIndexedKeyframes, opciones: KeyframeAnimationOptions) =>
      camisetas[i]?.animate(pasos as PropertyIndexedKeyframes, { easing: "ease-in-out", ...opciones });

    switch (suceso.tipo) {
      case "acierto":
        mover(suceso.indice, { translate: ["0 0", "0 -9px", "0 0", "0 -3px", "0 0"] }, { duration: 550 });
        break;
      case "fallo":
        mover(suceso.indice, { translate: ["0 0", "-4px 0", "3.5px 0", "-2px 0", "0 0"] }, { duration: 450 });
        break;
      case "pasar":
        mover(suceso.indice, { scale: ["1 1", "-1 1", "1 1"] }, { duration: 450 });
        break;
      case "completado":
        camisetas.forEach((_, i) =>
          mover(i, { translate: ["0 0", "0 -9px", "0 0"] }, {
            duration: 500,
            delay: 400 + i * 80,
            iterations: suceso.pleno ? 2 : 1
          })
        );
        break;
    }
  }
</script>

<section class="cancha" data-fase={vista.fase} data-plano={plano} data-grande={enGrande} aria-label="Campo de fútbol">
  <div class="cancha__vista">
    <svg
      class="cancha__plano"
      viewBox="0 0 {ANCHO} {ALTO}"
      aria-hidden="true"
      style:--x="{(foco.x / ANCHO) * 100}%"
      style:--y="{(foco.y / ALTO) * 100}%"
    >
      <path class="cancha__cesped" d={LINEAS[0]} />
      {#each FRANJAS as franja (franja)}<path class="cancha__franja" d={franja} />{/each}
      {#each LINEAS as linea (linea)}<path class="cancha__linea" d={linea} />{/each}
      {#each orden as i (i)}
        {@const sitio = sitios[i]!}
        <g transform="translate({sitio.x} {sitio.y}) scale({sitio.escala})">
          <g
            class="camiseta"
            data-estado={vista.rosco[i]?.estado}
            data-actual={i === vista.actual && !despedida}
            style:--i={i}
          >
            <ellipse class="camiseta__suelo" cy="11" rx="11" ry="3.6" />
            <g class="camiseta__cuerpo" bind:this={camisetas[i]}>
              <path d={CAMISETA} />
              <text y="5">{i + 1}</text>
            </g>
          </g>
        </g>
      {/each}
    </svg>
    <ol class="visually-hidden">
      {#each vista.rosco as { letra, estado } (letra)}
        <li>{esPosicion(letra) ? nombreDePosicion(letra) : letra}, {ESTADOS[estado]}</li>
      {/each}
    </ol>
  </div>

  <div class="cancha__textos">
    <div aria-live="polite">
      <p class="clue__hint">{titulo}</p>
      {#if texto}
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
</section>
