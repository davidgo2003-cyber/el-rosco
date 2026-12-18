<script lang="ts">
  // La noche en la pantalla grande entre prueba y prueba (sencilla: el diseño llega en la Etapa B)
  import type { VistaNoche } from "../compartido/noche";
  import Avatar from "./Avatar.svelte";

  const NOMBRES: Record<VistaNoche["pruebas"][number], string> = {
    pulsadores: "Pulsadores",
    subasta: "La Subasta",
    mimica: "Mímica Contrarreloj",
    desactiva: "Desactiva la Bomba",
    enigma: "Enigma",
    alturas: "Cinco alturas",
    arbol: "El árbol",
    vetadas: "Palabras vetadas",
    precio: "Sin pasarse"
  };

  const { vista }: { vista: VistaNoche } = $props();
  const tabla = $derived(
    vista.equipos.map((e, i) => ({ ...e, i })).sort((a, b) => Number(a.eliminado) - Number(b.eliminado) || a.puesto - b.puesto)
  );
  const prueba = $derived(NOMBRES[vista.pruebas[vista.numero]!]);
</script>

<section class="inicio noche" aria-label="Noche de concurso">
  <h1 class="inicio__titulo">Noche de concurso</h1>
  <p class="noche__titular">
    {#if vista.fase === "presentacion"}
      Prueba {vista.numero + 1} de {vista.pruebas.length}: <strong>{prueba}</strong>{vista.doble ? " · ¡vale doble!" : ""}
    {:else if vista.fase === "recuento"}
      Recuento tras {prueba}
    {:else}
      {vista.ganadores.length > 1 ? "¡Empate! Ganan " : "¡Gana la noche "}<strong
        >{vista.ganadores.map((i) => vista.equipos[i]!.nombre).join(" y ")}</strong
      >!
    {/if}
  </p>
  <ol class="filas noche__tabla">
    {#each tabla as e (e.i)}
      <li class="fila fila--partida" data-origen={e.eliminado ? "oculta" : "juego"}>
        <Avatar cara={e.cara} />
        <span class="fila__texto">
          <strong>{e.puesto}.º {e.nombre}</strong>
          {#if e.puestoPrueba !== null}
            <span>{e.puestoPrueba}.º en la prueba · +{e.ganados}{vista.eliminadoAhora === e.i ? " · Eliminado" : ""}</span>
          {:else if e.eliminado}
            <span>Eliminado</span>
          {/if}
        </span>
        <strong class="noche__puntos">{e.puntos}</strong>
      </li>
    {/each}
  </ol>
</section>
