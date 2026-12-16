<script lang="ts">
  import type { Cara } from "../datos/grupo";
  import Avatar from "./Avatar.svelte";
  import {
    claveCategoria,
    claveDe,
    clasificar,
    listarCategorias,
    type Categoria,
    type Puntuacion
  } from "../datos/puntuaciones";
  import type { Marcador } from "./marcador";
  import { conMayuscula, contar } from "./texto";

  interface Props {
    marcador: Marcador;
    volver: () => void;
    verEstadisticas: (jugador: string) => void;
    caraDe: (nombre: string) => Cara | null;
  }
  const { marcador, volver, verEstadisticas, caraDe }: Props = $props();

  // El marcador no cambia mientras la app está abierta
  // svelte-ignore state_referenced_locally
  const { partidas, aviso } = marcador;

  /** Partidas que se dibujan como mucho a la derecha. */
  const MAX_FILAS = 100;
  const NIVELES = { facil: "Fácil", mezclado: "Mezclado", dificil: "Difícil" };
  const MODOS = { familiar: "Familiar", individual: "Individual", duelo: "1 contra 1" };
  const RESULTADOS = { gana: "ganó a", pierde: "perdió contra", empata: "empató con" };
  const enTexto = ({ juego, modo, nivel, segundos }: Categoria) =>
    `${juego ? "Fútbol · " : ""}${MODOS[modo]} · ${NIVELES[nivel]} · ${segundos} s`;

  const fecha = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });
  const hora = new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" });
  const sobra = (p: Puntuacion) => (p.restanteMs > 0 ? ` · sobraron ${Math.ceil(p.restanteMs / 1000)} s` : "");

  const categorias = $derived(listarCategorias($partidas));
  let elegida = $state("");
  // Si no se ha elegido o se ha quedado vacía, se enseña la última que se ha jugado
  const categoria = $derived(categorias.find((c) => claveCategoria(c) === elegida) ?? categorias[0]);
  const puestos = $derived(categoria ? clasificar($partidas, categoria) : []);

  let jugador = $state<string | null>(null);
  const puesto = $derived(puestos.find((p) => claveDe(p.jugador) === jugador));
  const suyas = $derived(
    categoria
      ? $partidas.filter(
          (p) =>
            claveCategoria(p) === claveCategoria(categoria) && (!puesto || claveDe(p.jugador) === claveDe(puesto.jugador))
        )
      : []
  );

  let borrando = $state<string | null>(null);
  let mensaje = $state("");

  async function borrar(id: string) {
    const bien = await marcador.borrar(id).catch(() => false);
    borrando = null;
    mensaje = bien ? "Partida borrada." : "No se ha podido borrar. No se ha cambiado nada.";
  }
</script>

<section class="editor" aria-labelledby="titulo-puntuaciones">
  <header class="editor__cabecera">
    <h1 class="editor__titulo" id="titulo-puntuaciones">Puntuaciones</h1>
    {#if suyas[0]}
      {@const elegido = puesto?.jugador ?? suyas[0].jugador}
      <button class="btn btn--menor" type="button" onclick={() => verEstadisticas(elegido)}>
        Estadísticas de {elegido}
      </button>
    {/if}
    <button class="btn btn--menor" type="button" onclick={volver} {@attach (boton) => boton.focus()}>
      Volver al menú
    </button>
  </header>

  {#if $aviso}
    <p class="editor__aviso">{$aviso}</p>
  {/if}

  {#if !categoria}
    <div class="editor__invitacion">
      <p>Todavía no hay partidas guardadas.</p>
      <p>Escribe un nombre antes de jugar y aparecerá aquí al terminar.</p>
    </div>
  {:else}
    <div class="editor__cuerpo">
      <div class="editor__lista">
        <label class="visually-hidden" for="categoria">Juego, modo, dificultad y tiempo</label>
        <select
          class="campo__entrada"
          id="categoria"
          value={claveCategoria(categoria)}
          onchange={(evento) => {
            elegida = evento.currentTarget.value;
            borrando = null;
            mensaje = "";
          }}
        >
          {#each categorias as c (claveCategoria(c))}
            <option value={claveCategoria(c)}>{enTexto(c)}</option>
          {/each}
        </select>
        <p class="editor__resumen">La mejor partida de cada jugador con estas condiciones.</p>

        <ol class="filas">
          {#each puestos as p (claveDe(p.jugador))}
            {@const clave = claveDe(p.jugador)}
            {@const cara = caraDe(p.jugador)}
            <li>
              <button
                class="fila fila--puesto"
                type="button"
                data-puesto={p.puesto}
                aria-pressed={puesto === p}
                onclick={() => {
                  jugador = puesto === p ? null : clave;
                  borrando = null;
                  mensaje = "";
                }}
              >
                <span class="fila__puesto">{p.puesto}</span>
                <span class="fila__texto">
                  <strong>{#if cara}<Avatar {cara} />{/if}{p.jugador}</strong>
                  <span class="fila__definicion">
                    {contar(p.mejor.fallos, "fallo")}{sobra(p.mejor)} · {contar(p.partidas, "partida")}{categoria.modo === "duelo"
                      ? ` · ${contar(p.victorias, "victoria")}`
                      : ""}
                  </span>
                </span>
                <span class="fila__aciertos">
                  {p.mejor.aciertos}<span class="visually-hidden"> aciertos</span>
                </span>
              </button>
            </li>
          {/each}
        </ol>
      </div>

      <div class="editor__panel">
        <h2 class="editor__subtitulo">{puesto ? `Partidas de ${puesto.jugador}` : "Últimas partidas"}</h2>
        <p class="editor__mensaje" role="status">{mensaje}</p>
        <ul class="filas">
          {#each suyas.slice(0, MAX_FILAS) as p (p.id)}
            {@const dia = new Date(p.fecha)}
            <li class="fila fila--partida">
              <span class="fila__texto">
                <strong>
                  {puesto ? "" : `${p.jugador}: `}{contar(p.aciertos, "acierto")}, {contar(p.fallos, "fallo")}
                </strong>
                <span class="fila__definicion">
                  {fecha.format(dia)}, {hora.format(dia)} · {conMayuscula(p.tematica)}{p.duelo
                    ? ` · ${RESULTADOS[p.duelo.resultado]} ${p.duelo.rival}`
                    : ""}
                </span>
              </span>
              {#if borrando === p.id}
                <button class="btn btn--menor" type="button" onclick={() => (borrando = null)}>No</button>
                <button class="btn btn--menor btn--peligro" type="button" onclick={() => borrar(p.id)}>Sí, borrar</button>
              {:else}
                <button
                  class="enlace"
                  type="button"
                  aria-label="Borrar la partida de {p.jugador} del {fecha.format(dia)}"
                  onclick={() => {
                    borrando = p.id;
                    mensaje = "";
                  }}
                >
                  Borrar
                </button>
              {/if}
            </li>
          {/each}
          {#if suyas.length > MAX_FILAS}
            <li class="editor__vacio">Se ven las {MAX_FILAS} últimas.</li>
          {/if}
        </ul>
      </div>
    </div>
  {/if}
</section>
