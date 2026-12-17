<script lang="ts">
  import type { VistaDesactiva } from "../compartido/desactiva";
  import Avatar from "./Avatar.svelte";
  import BombaCables from "./BombaCables.svelte";
  import { contar } from "./texto";

  interface Props {
    vista: VistaDesactiva;
  }
  const { vista }: Props = $props();

  const LISTA = new Intl.ListFormat("es", { type: "conjunction" });
  const nombre = (sitio: number | null | undefined) => (sitio == null ? "" : (vista.equipos[sitio]?.nombre ?? ""));

  const acabada = $derived(vista.fase === "fin");
  const ganadores = $derived(vista.ganadores ?? []);
  const maximo = $derived(Math.max(1, ...vista.equipos.map((e) => e.puntos)));
  const alturaDe = (puntos: number) => Math.max(0, puntos) / maximo;
  const valor = $derived(vista.bomba + 1);

  function luzDe(sitio: number) {
    if (acabada) return ganadores.includes(sitio) ? "gana" : undefined;
    if (sitio !== vista.enJuego) return undefined;
    return vista.paso === "desactivada" ? "bien" : "responde";
  }

  const titular = $derived.by(() => {
    if (acabada) {
      if (vista.equipos.length === 1) return `${nombre(0)}: ${contar(vista.equipos[0]!.puntos, "punto")}`;
      if (ganadores.length > 1) return `¡Empate entre ${LISTA.format(ganadores.map(nombre))}!`;
      return `¡Gana ${nombre(ganadores[0])}!`;
    }
    if (vista.fase === "pausa") return "En pausa";
    switch (vista.paso) {
      case "preparada":
        return `Bomba ${vista.bomba + 1} para ${nombre(vista.enJuego)}`;
      case "desactivando":
        return `Quedan ${contar(vista.cables - vista.cortados, "cable")}`;
      case "desactivada":
        return `¡Desactivada! +${valor}`;
      case "explotada":
        return "¡BUM!";
    }
  });

  const nota = $derived.by(() => {
    if (acabada) return vista.equipos.length === 1 ? "¿Lo superáis en la próxima?" : `${contar(maximo, "punto")} el que más.`;
    switch (vista.paso) {
      case "preparada":
        return `${contar(vista.cables, "cable")}, ${contar(vista.duracion, "segundo")} y vale ${contar(valor, "punto")}. Cada acierto corta uno; cada fallo quita 10 segundos.`;
      case "desactivando":
        return vista.ultima === "fallo" ? "¡Fallo! −10 segundos" : "Cada acierto corta un cable.";
      case "desactivada":
        return vista.bomba + 1 < vista.bombas ? "La siguiente es más difícil." : "¡Todas las bombas desactivadas!";
      case "explotada":
        return `Se acaba el turno de ${nombre(vista.enJuego)}.`;
    }
  });
</script>

<div class="desactiva subasta" data-paso={vista.paso} data-fase={vista.fase}>
  {#if !acabada}
    <header class="subasta__cabecera">
      <span>Turno {vista.turno + 1} de {vista.turnos}</span>
      <strong class="subasta__tema">Bomba {vista.bomba + 1} de {vista.bombas}</strong>
    </header>
  {/if}

  <div class="desactiva__centro">
    {#if acabada && ganadores[0] !== undefined}
      <span class="desactiva__ganador"><Avatar cara={vista.equipos[ganadores[0]]!.cara} /></span>
    {:else}
      <BombaCables
        cables={vista.cables}
        cortados={vista.cortados}
        segundos={vista.segundos}
        paso={vista.paso}
        ultima={vista.ultima}
        jugada={vista.jugada}
      />
    {/if}
    <div class="subasta__texto">
      <h1 class="subasta__titular desactiva__titular" data-paso={vista.paso} aria-live="polite">{titular}</h1>
      <p class="subasta__nota" data-ultima={vista.paso === "desactivando" ? vista.ultima : null}>{nota}</p>
      {#if !acabada}
        <ol class="desactiva__bombas" aria-label="Bombas del turno">
          {#each { length: vista.bombas }, i (i)}
            <li
              data-estado={i < vista.bomba || (i === vista.bomba && vista.paso === "desactivada")
                ? "bien"
                : i === vista.bomba && vista.paso === "explotada"
                  ? "mal"
                  : i === vista.bomba
                    ? "actual"
                    : "pendiente"}
            >
              {i + 1}
            </li>
          {/each}
        </ol>
      {/if}
    </div>
  </div>

  <ul class="atriles" aria-label="Equipos">
    {#each vista.equipos as equipo, i (i)}
      <li class="atril" data-color={equipo.cara.color} data-luz={luzDe(i)} data-estado="libre" style:--alto={alturaDe(equipo.puntos)}>
        <span class="atril__cara"><Avatar cara={equipo.cara} /></span>
        <span class="atril__nombre">{equipo.nombre}</span>
        <span class="atril__pie">
          {#key equipo.puntos}<strong class="atril__puntos">{equipo.puntos}</strong>{/key}
        </span>
      </li>
    {/each}
  </ul>
</div>
