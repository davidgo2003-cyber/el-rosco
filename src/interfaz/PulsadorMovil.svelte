<script lang="ts">
  import type { MensajeMovil } from "../compartido/moviles";
  import Avatar from "./Avatar.svelte";
  import { contar } from "./texto";

  interface Props {
    mensaje: Extract<MensajeMovil, { tipo: "pulsadores" }>;
    pulsar: (numero: number) => void;
  }
  const { mensaje, pulsar }: Props = $props();

  const partida = $derived(mensaje.partida);
  const yo = $derived(partida.jugadores[mensaje.yo]!);
  const nombre = (sitio: number | null | undefined) => (sitio == null ? "" : (partida.jugadores[sitio]?.nombre ?? ""));
  const mio = $derived(partida.quien === mensaje.yo && partida.paso === "responde");
  const puede = $derived(mensaje.fase === "jugando" && yo.estado === "libre" && (partida.paso === "leyendo" || partida.paso === "abierto"));
  const situacion = $derived(
    mio ? "mio" : partida.paso === "abierto" && puede ? "abierto" : partida.paso === "leyendo" && puede ? "leyendo" : "cerrado"
  );

  const textos = $derived.by((): [string, string] => {
    if (mensaje.fase === "pausa") return ["En pausa", ""];
    if (mio) return ["¡Responde!", `${partida.segundos}`];
    if (yo.estado === "castigado") return ["Te has adelantado", partida.paso === "leyendo" ? "Espera a que se abra" : "Dos segundos…"];
    if (yo.estado === "fuera") return partida.desempate && !partida.rebote ? ["No juegas el desempate", ""] : ["Esta ya no", "Espera a la siguiente"];
    if (partida.paso === "responde") return [nombre(partida.quien), "ha sido más rápido. ¡Atención al rebote!"];
    return partida.paso === "abierto" ? ["¡PULSA!", ""] : ["Espera…", "Escucha la pregunta"];
  });

  // El navegador no deja vibrar hasta que se toca la página. El iPhone no vibra nunca.
  $effect(() => {
    if (mio && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([80]);
  });
</script>

<div class="movil__caja" data-color={yo.cara.color}>
  <header class="movil__cabecera">
    <span class="movil__yo final__quien"><Avatar cara={yo.cara} />{yo.nombre}</span>
    <strong class="movil__puntos">{contar(yo.puntos, "punto")}</strong>
  </header>

  {#if mensaje.fase === "fin"}
    <h1 class="movil__titulo">
      {partida.ganadores?.includes(mensaje.yo) ? "¡Has ganado!" : `Gana ${nombre(partida.ganadores?.[0])}`}
    </h1>
    <p class="movil__texto">Espera aquí, por si jugáis otra.</p>
  {:else if partida.ultima && mensaje.fase === "jugando"}
    <h1 class="movil__titulo">
      {partida.ultima.jugador === null ? "Nadie se la lleva" : partida.ultima.jugador === mensaje.yo ? "¡Bien!" : `¡${nombre(partida.ultima.jugador)}!`}
    </h1>
    <p class="movil__texto">Era <strong>{partida.ultima.respuesta}</strong>.</p>
    <p class="movil__texto">Prepárate para la siguiente.</p>
  {:else}
    <!-- Al apoyar el dedo, no al levantarlo: aquí cuentan las décimas -->
    <button
      class="gran-pulsador"
      type="button"
      data-situacion={situacion}
      disabled={!puede}
      onpointerdown={() => pulsar(partida.numero)}
      onkeydown={(evento) => {
        if (!evento.repeat && (evento.key === "Enter" || evento.key === " ")) pulsar(partida.numero);
      }}
    >
      <strong>{textos[0]}</strong>
      {#if textos[1]}<span class:gran-pulsador__segundos={mio}>{textos[1]}</span>{/if}
    </button>
  {/if}
</div>
