<script lang="ts">
  import type { VistaPublica } from "../compartido/vista";
  import { esPosicion, type Casilla } from "../datos/formaciones";
  import { contarLetras } from "../motor/partida";
  import type { Anotacion } from "./marcador";
  import { contar } from "./texto";

  interface Props {
    vista: Pick<VistaPublica, "rosco" | "repaso">;
    /** Solo letra y respuesta, para que quepa todo sin desplazar la lista. */
    compacto?: boolean;
    titulo?: string;
    /** Qué ha pasado con la puntuación. */
    anotacion?: Anotacion | null;
  }
  const { vista, compacto = false, titulo = "Para repasar juntos", anotacion = null }: Props = $props();

  const total = $derived(contarLetras(vista.rosco));
  const porRepasar = $derived(vista.repaso ?? []);

  // En el fútbol se ve el número de la camiseta
  const ficha = (casilla: Casilla) =>
    esPosicion(casilla) ? vista.rosco.findIndex((c) => c.letra === casilla) + 1 : casilla;

  const nota = $derived.by(() => {
    switch (anotacion?.tipo) {
      case "record":
        return "Es tu mejor partida con estas condiciones.";
      case "primera":
        return "Puntuación guardada: es tu primera marca.";
      case "guardada":
        return `Puntuación guardada. Tu récord: ${contar(anotacion.mejor, "acierto")}.`;
      case "sin-nombre":
        return "Sin nombre, la puntuación no se guarda.";
      case "error":
        return "No se ha podido guardar la puntuación.";
      default:
        return "";
    }
  });
</script>

<section class="repaso" class:repaso--once={esPosicion(vista.rosco[0]!.letra)} aria-label="Resultado de la partida">
  <dl class="repaso__totales">
    <div class="repaso__total" data-tono="acierto"><dt>Aciertos</dt><dd>{total.acierto}</dd></div>
    <div class="repaso__total" data-tono="fallo"><dt>Fallos</dt><dd>{total.fallo}</dd></div>
    <div class="repaso__total" data-tono="pendiente"><dt>Sin contestar</dt><dd>{total.pendiente}</dd></div>
  </dl>
  {#if nota}
    <p class="repaso__nota" data-tipo={anotacion?.tipo} role="status">{nota}</p>
  {/if}

  {#if porRepasar.length > 0}
    <h2 class="repaso__titulo">{titulo}</h2>
    <ul class="repaso__lista" class:repaso__lista--compacta={compacto}>
      {#each porRepasar as { letra, estado, respuesta, definicion } (letra)}
        <li class="repaso__item" data-tono={estado}>
          <span class="repaso__letra" aria-hidden="true">{ficha(letra)}</span>
          <div>
            <p class="repaso__respuesta">
              {respuesta}<span class="visually-hidden">
                ({estado === "fallo" ? "fallada" : "sin contestar"})</span>
            </p>
            {#if !compacto}<p class="repaso__definicion">{definicion}</p>{/if}
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <h2 class="repaso__titulo">¡Pleno! No queda nada que repasar.</h2>
  {/if}
</section>
