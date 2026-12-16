<script lang="ts">
  import { estadisticasDe, flojasDe, juegosDe, MINIMO_FLOJAS, porcentaje, type Grupo } from "../datos/estadisticas";
  import { claveDe, listarJugadores, type Juego, type Puntuacion } from "../datos/puntuaciones";
  import MapaAciertos from "./MapaAciertos.svelte";
  import { contar } from "./texto";

  interface Props {
    partidas: readonly Puntuacion[];
    /** Jugador con el que se abre. */
    inicial?: string | undefined;
    volver: () => void;
  }
  const { partidas, inicial, volver }: Props = $props();

  const NOMBRES: Record<Juego, string> = { rosco: "El rosco", futbol: "Fútbol" };
  const TOTAL: Record<Juego, number> = { rosco: 25, futbol: 11 };
  const MODOS = { familiar: "familiar", individual: "individual", duelo: "1 contra 1" };
  const fecha = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });
  const decimal = new Intl.NumberFormat("es", { maximumFractionDigits: 1 });

  const jugadores = $derived(listarJugadores(partidas));
  // Solo se usa para abrir la pantalla: después manda lo que se elija aquí
  // svelte-ignore state_referenced_locally
  let clave = $state(claveDe(inicial ?? ""));
  const jugador = $derived(jugadores.find((j) => claveDe(j) === clave) ?? jugadores[0] ?? "");

  let pedido = $state<Juego | null>(null);
  const juegos = $derived(juegosDe(partidas, jugador));
  const juego = $derived(pedido && juegos.includes(pedido) ? pedido : (juegos[0] ?? "rosco"));
  const datos = $derived(estadisticasDe(partidas, jugador, juego));

  const PLURAL: Partial<Record<Grupo, string>> = { portero: "portería", central: "centrales", medio: "medios", delantero: "delantera" };
  const flojas = $derived(datos ? flojasDe(datos.grupos) : []);
  const textoFlojas = $derived.by(() => {
    if (!datos) return "";
    const cosa = juego === "rosco" ? "letra" : "puesto";
    if (datos.grupos.size === 0) return `Juega una partida y aquí verás cómo se te da cada ${cosa}.`;
    if (flojas.length > 0) {
      const lista = flojas.map((g) => `${PLURAL[g] ?? g} (${porcentaje(datos.grupos.get(g)!)} %)`).join(", ");
      return `Lo que peor se te da: ${lista}.`;
    }
    const suficientes = [...datos.grupos.values()].some((c) => c.bien + c.mal >= MINIMO_FLOJAS);
    return suficientes ? "No tienes ningún punto flojo." : `Con ${MINIMO_FLOJAS} respuestas en cada ${cosa} sabrás cuáles se te dan peor.`;
  });

  let senalada = $state<string | null>(null);
  const partida = $derived(datos?.evolucion.find((p) => p.id === senalada) ?? datos?.evolucion.at(-1));
</script>

<section class="editor" aria-labelledby="titulo-estadisticas">
  <header class="editor__cabecera">
    <h1 class="editor__titulo" id="titulo-estadisticas">Estadísticas</h1>
    <button class="btn btn--menor" type="button" onclick={volver} {@attach (boton) => boton.focus()}>
      Volver a Puntuaciones
    </button>
  </header>

  <div class="estadisticas__filtros">
    <label class="visually-hidden" for="jugador">Jugador</label>
    <select class="campo__entrada" id="jugador" value={claveDe(jugador)} onchange={(e) => (clave = e.currentTarget.value)}>
      {#each jugadores as j (claveDe(j))}<option value={claveDe(j)}>{j}</option>{/each}
    </select>
    {#if juegos.length > 1}
      <fieldset class="opciones estadisticas__juegos">
        <legend class="visually-hidden">Juego</legend>
        {#each ["rosco", "futbol"] as const as j (j)}
          <label class="opcion">
            <input class="visually-hidden" type="radio" name="juego" checked={juego === j} onchange={() => (pedido = j)} />
            {NOMBRES[j]}
          </label>
        {/each}
      </fieldset>
    {:else}
      <p class="estadisticas__juego">{NOMBRES[juego]}</p>
    {/if}
  </div>

  {#if datos}
    <div class="estadisticas">
      <section class="estadisticas__mapa" aria-labelledby="titulo-mapa">
        <h2 class="editor__subtitulo" id="titulo-mapa">Aciertos por {juego === "rosco" ? "letra" : "puesto"}</h2>
        <MapaAciertos {juego} grupos={datos.grupos} />
        <p class="estadisticas__leyenda" aria-hidden="true">
          <span data-valor="buena">75 % o más</span>
          <span data-valor="regular">50 a 74 %</span>
          <span data-valor="floja">menos de 50 %</span>
        </p>
        <p class="estadisticas__flojas">{textoFlojas}</p>
      </section>

      <div class="estadisticas__datos">
        <dl class="estadisticas__fichas">
          <div>
            <dt>Partidas</dt>
            <dd>{datos.partidas}</dd>
          </div>
          <div>
            <dt>Aciertos</dt>
            <dd>{porcentaje({ bien: datos.aciertos, mal: datos.fallos })} %</dd>
            <dd class="estadisticas__nota">de lo que contestas</dd>
          </div>
          <div>
            <dt>Media</dt>
            <dd>{decimal.format(datos.media)}</dd>
            <dd class="estadisticas__nota">
              {datos.mediaReciente === null ? "aciertos por partida" : `últimas 5: ${decimal.format(datos.mediaReciente)}`}
            </dd>
          </div>
          <div>
            <dt>Mejor partida</dt>
            <dd>{datos.mejor.aciertos}</dd>
            <dd class="estadisticas__nota">de {TOTAL[juego]} aciertos</dd>
          </div>
          <div>
            <dt>Mejor racha</dt>
            <dd>{contar(datos.racha, "día")}</dd>
            <dd class="estadisticas__nota">{datos.racha === 1 ? "jugando" : "seguidos jugando"}</dd>
          </div>
          <div>
            <dt>1 contra 1</dt>
            <dd>{datos.duelos.ganados}</dd>
            <dd class="estadisticas__nota">
              {datos.duelos.jugados === 0
                ? "sin jugar todavía"
                : `${datos.duelos.ganados === 1 ? "ganado" : "ganados"} de ${datos.duelos.jugados}`}
            </dd>
          </div>
        </dl>

        <section class="evolucion" aria-labelledby="titulo-evolucion">
          <h2 class="editor__subtitulo" id="titulo-evolucion">
            {datos.evolucion.length === 1 ? "Aciertos en la última partida" : `Aciertos en las ${datos.evolucion.length} últimas partidas`}
          </h2>
          <!-- Las mismas partidas se pueden leer una a una en Puntuaciones -->
          <div class="evolucion__grafico" role="presentation" onpointerleave={() => (senalada = null)}>
            <span class="evolucion__tope" aria-hidden="true">{TOTAL[juego]}</span>
            <ol class="evolucion__barras">
              {#each datos.evolucion as p (p.id)}
                <li class="evolucion__hueco" data-senalada={p === partida} onpointerenter={() => (senalada = p.id)}>
                  <span class="evolucion__barra" style:height="{(p.aciertos / TOTAL[juego]) * 100}%"></span>
                  <span class="visually-hidden">{fecha.format(new Date(p.fecha))}: {contar(p.aciertos, "acierto")}</span>
                </li>
              {/each}
            </ol>
          </div>
          {#if partida}
            <p class="evolucion__detalle" aria-hidden="true">
              <strong>{contar(partida.aciertos, "acierto")}</strong>, {contar(partida.fallos, "fallo")} ·
              {fecha.format(new Date(partida.fecha))} · {MODOS[partida.modo]}
            </p>
          {/if}
        </section>
      </div>
    </div>
  {/if}
</section>
