<script lang="ts">
  import { problemasDeFutbolista } from "../datos/futbol";
  import { LISTA_FORMACIONES } from "../datos/formaciones";
  import { cuantosFaltan, delTema, importarPlantilla, temasDe, type FutbolistaPropio } from "../datos/plantilla";
  import { normalizar } from "../datos/validacion";
  import type { PuentePresentador } from "../compartido/puente";
  import RevisarFutbolistas from "./RevisarFutbolistas.svelte";
  import FutbolistasDelJuego from "./FutbolistasDelJuego.svelte";
  import { FUTBOLISTAS } from "../datos/futbol";
  import { conMayuscula, contar } from "./texto";
  import type { Vestuario } from "./vestuario";

  /** Los futbolistas propios, por temas: crear, corregir, importar y exportar. */
  interface Props {
    vestuario: Vestuario;
    puente: Pick<PuentePresentador, "importarContenido" | "exportarContenido"> | undefined;
    crearConIA: () => void;
    volver: () => void;
  }
  const { vestuario, puente, crearConIA, volver }: Props = $props();
  const { propios, aviso } = $derived(vestuario);

  const temas = $derived(temasDe($propios));
  let abierto = $state<string | null>(null);
  let delJuego = $state(false);
  let nuevo = $state("");
  let mensaje = $state("");

  /** Para qué formaciones llega un tema sin tirar de los del juego. */
  function completas(suyos: readonly FutbolistaPropio[]) {
    const llegan = LISTA_FORMACIONES.filter((f) => cuantosFaltan(suyos, f) === 0);
    return llegan.length > 0 ? `Completo para ${llegan.join(", ")}` : "Los puestos que falten se completan con los del juego";
  }

  function crear(evento: SubmitEvent) {
    evento.preventDefault();
    const tema = nuevo.trim().slice(0, 60);
    if (!tema) return;
    if (temas.some((t) => normalizar(t) === normalizar(tema))) {
      mensaje = `Ya tienes un tema que se llama «${tema}».`;
      return;
    }
    nuevo = "";
    mensaje = "";
    abierto = tema;
  }

  async function exportar(tema: string) {
    if (!puente) return;
    const resultado = await puente.exportarContenido("futbolistas", tema, { futbolistas: delTema($propios, tema) });
    mensaje = resultado === "guardado" ? `«${conMayuscula(tema)}» exportado.` : resultado === "error" ? "No se ha podido exportar." : "";
  }

  async function importar() {
    if (!puente) return;
    const leido = await puente.importarContenido("futbolistas");
    if (!leido) return;
    const r = importarPlantilla(
      $propios,
      leido.datos,
      (f) => problemasDeFutbolista(f).length === 0,
      () => `propio-${crypto.randomUUID()}`
    );
    if (!r || r.futbolistas.length === 0) {
      mensaje = `«${leido.archivo}» no tiene futbolistas que se puedan usar.`;
      return;
    }
    for (const tema of r.temas) {
      if (!(await vestuario.guardar(tema, r.futbolistas.filter((f) => f.tema === tema)))) {
        mensaje = "No se ha podido guardar lo importado.";
        return;
      }
    }
    const fuera = r.descartados > 0 ? ` ${contar(r.descartados, "no valía", "no valían")} y se ha quedado fuera.` : "";
    mensaje = `Importados ${contar(r.futbolistas.length, "futbolista")} en ${r.temas.map((t) => `«${t}»`).join(", ")}.${fuera}`;
  }
</script>

{#if delJuego}
  <FutbolistasDelJuego {vestuario} salir={() => (delJuego = false)} />
{:else if abierto !== null}
  {@const tema = abierto}
  <RevisarFutbolistas
    {tema}
    futbolistas={delTema($propios, tema)}
    nuevos={new Set()}
    resumen={completas(delTema($propios, tema))}
    aviso="Cada futbolista necesita su puesto, su nombre y una pista que no diga el nombre. Puede ser tu familia o tus amigos."
    guardar={async (lista) => {
      const bien = await vestuario.guardar(tema, lista);
      if (bien) abierto = null;
      return bien;
    }}
    salir={() => (abierto = null)}
  />
{:else}
  <section class="editor" aria-labelledby="titulo-vestuario">
    <header class="editor__cabecera">
      <h1 class="editor__titulo" id="titulo-vestuario">Vestuario</h1>
      <button class="btn btn--menor" type="button" onclick={importar} disabled={!puente}>Importar</button>
      <button class="btn btn--menor" type="button" onclick={crearConIA}>Crear con IA</button>
      <button class="btn btn--menor" type="button" onclick={volver}>Volver al menú</button>
    </header>

    {#if $aviso}
      <p class="editor__aviso">{$aviso}</p>
    {/if}
    <p class="revisar__aviso">
      Tus futbolistas, por temas. Al preparar una partida de fútbol eliges el tema, y los puestos que no cubra salen de los
      del juego.
    </p>

    <form class="vestuario__nuevo" autocomplete="off" onsubmit={crear}>
      <label class="visually-hidden" for="tema-nuevo">Nombre del tema nuevo</label>
      <input class="campo__entrada" id="tema-nuevo" maxlength="60" placeholder="Tema nuevo: «Mi familia», «Leyendas del 2000»…" bind:value={nuevo} />
      <button class="btn btn--menor" type="submit" disabled={!nuevo.trim()}>Crear tema</button>
    </form>
    <p class="editor__mensaje" role="status">{mensaje}</p>

    <ul class="filas">
      {#each temas as tema (tema)}
        {@const suyos = delTema($propios, tema)}
        <li class="fila fila--partida">
          <span class="fila__texto">
            <strong>{conMayuscula(tema)}</strong>
            <span>{contar(suyos.length, "futbolista")} · {completas(suyos)}</span>
          </span>
          <button class="enlace" type="button" onclick={() => (abierto = tema)}>Editar</button>
          <button class="enlace" type="button" onclick={() => exportar(tema)} disabled={!puente}>Exportar</button>
        </li>
      {:else}
        <li class="editor__vacio">Todavía no tienes temas. Crea uno, impórtalo o pídeselo a la IA.</li>
      {/each}
      <li class="fila fila--partida">
        <span class="fila__texto">
          <strong>Futbolistas del juego</strong>
          <span>{contar(FUTBOLISTAS.length, "futbolista")} · Corrige sus datos u oculta a quien no quieras que salga</span>
        </span>
        <button class="enlace" type="button" onclick={() => (delJuego = true)}>Corregir u ocultar</button>
      </li>
    </ul>
  </section>
{/if}
