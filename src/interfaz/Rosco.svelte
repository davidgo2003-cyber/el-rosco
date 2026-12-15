<script lang="ts">
  import type { Pregunta } from "../datos/pregunta";
  import { contarLetras, segundosRestantes } from "../motor/partida";
  import type { EstadoLetra, EstadoPartida } from "../motor/tipos";

  interface Props {
    partida: EstadoPartida;
    nombre: string;
    pregunta: Pregunta | null;
    respuestaVisible: boolean;
  }
  const { partida, nombre, pregunta, respuestaVisible }: Props = $props();

  const NOMBRES: Record<EstadoLetra, string> = {
    pendiente: "pendiente",
    acierto: "acertada",
    fallo: "fallada"
  };

  const paso = $derived(360 / partida.rosco.length);
  const letra = $derived(partida.actual === null ? null : partida.rosco[partida.actual]?.letra);
  const total = $derived(contarLetras(partida));
  const segundos = $derived(segundosRestantes(partida));
  const enJuego = $derived(partida.fase === "jugando" || partida.fase === "pausa");

  const titulo = $derived.by(() => {
    if (partida.fase === "listo") return nombre ? `¿Todo listo, ${nombre}?` : "¿Todo listo?";
    if (partida.fase === "pausa") return "En pausa";
    if (partida.fase === "fin") {
      return partida.motivoFin === "tiempo" ? "¡Tiempo!" : "¡Rosco completado!";
    }
    return pregunta?.tipo === "contiene" ? `Contiene la ${letra}` : `Empieza por ${letra}`;
  });

  const texto = $derived.by(() => {
    if (partida.fase === "listo") return "Pulsa Empezar para poner el tiempo en marcha.";
    if (partida.fase === "pausa") return `Al continuar, sigue la letra ${letra}.`;
    if (partida.fase === "fin") {
      const aciertos = `${total.acierto} ${total.acierto === 1 ? "acierto" : "aciertos"}`;
      return nombre ? `${nombre}: ${aciertos}` : aciertos;
    }
    return pregunta?.definicion ?? "";
  });
</script>

<section class="rosco" data-fase={partida.fase} aria-label="Rosco de letras">
  <ol class="rosco__letters">
    {#each partida.rosco as casilla, i (casilla.letra)}
      <li class="letter" style:--angle="{i * paso}deg">
        <span
          class="letter__disc"
          style:--i={i}
          data-estado={casilla.estado}
          aria-current={i === partida.actual ? "true" : undefined}
        >
          {casilla.letra}<span class="visually-hidden">, {NOMBRES[casilla.estado]}</span>
        </span>
      </li>
    {/each}
  </ol>

  <div class="rosco__center">
    <div aria-live="polite">
      <p class="clue__hint">{titulo}</p>
      <p class="clue__text" class:clue__text--definicion={partida.fase === "jugando"}>{texto}</p>
    </div>
    {#if partida.fase === "jugando"}
      <!-- La respuesta no está en la página mientras está oculta -->
      <p class="clue__answer" data-visible={respuestaVisible}>
        {respuestaVisible ? pregunta?.respuesta : "Respuesta oculta"}
      </p>
    {/if}
  </div>

  <div class="counter counter--time" data-aviso={enJuego && segundos <= 10}>
    <span class="counter__value">{segundos}</span>
    <span class="counter__label">{partida.fase === "pausa" ? "en pausa" : "segundos"}</span>
  </div>
  <div class="counter counter--hits">
    <span class="counter__value">{total.acierto}</span>
    <span class="counter__label">aciertos</span>
  </div>
</section>
