<script lang="ts">
  import { untrack } from "svelte";
  import { TEMATICA_GENERAL } from "../datos/banco";
  import {
    analizarImportacion,
    borrarPropia,
    guardarPregunta,
    mostrar,
    ocultar,
    restaurar,
    type Coleccion,
    type Importacion,
    type Origen
  } from "../datos/coleccion";
  import { LETRAS, type Letra } from "../datos/letras";
  import type { Pregunta } from "../datos/pregunta";
  import { normalizar } from "../datos/validacion";
  import type { Biblioteca } from "./biblioteca";
  import FormularioPregunta from "./FormularioPregunta.svelte";
  import { conMayuscula, contar } from "./texto";

  interface Props {
    biblioteca: Biblioteca;
    volver: () => void;
    /** Temática que se enseña al abrir. */
    inicial?: string;
  }
  const { biblioteca, volver, inicial = "" }: Props = $props();

  // La biblioteca no cambia mientras la app está abierta
  // svelte-ignore state_referenced_locally
  const { base, fichas, aviso } = biblioteca;

  /** Filas que se dibujan como mucho; para ver más, se afina la búsqueda. */
  const MAX_FILAS = 200;
  const ETIQUETAS: Record<Origen, string> = { juego: "", corregida: "Corregida", oculta: "Oculta", propia: "Tuya" };

  const nuevoId = () => `propia-${crypto.randomUUID()}`;

  // --- Lista y filtros ---
  let tematica = $state(untrack(() => inicial));
  let letra = $state<Letra | "">("");
  let busqueda = $state("");

  const tematicas = $derived(
    [...new Set($fichas.map((f) => f.pregunta.tematica))].sort((a, b) => a.localeCompare(b, "es"))
  );
  // Si se borra la última pregunta de la temática elegida, se vuelven a ver todas
  const tematicaActiva = $derived(tematicas.includes(tematica) ? tematica : "");

  const deTematica = $derived(
    $fichas.filter((f) => tematicaActiva === "" || f.pregunta.tematica === tematicaActiva)
  );
  const porLetra = $derived.by(() => {
    const cuenta = new Map<Letra, number>(LETRAS.map((l) => [l, 0]));
    for (const { pregunta, origen } of deTematica) {
      if (origen !== "oculta") cuenta.set(pregunta.letra, cuenta.get(pregunta.letra)! + 1);
    }
    return cuenta;
  });
  const faltan = $derived(LETRAS.filter((l) => porLetra.get(l) === 0));

  const visibles = $derived.by(() => {
    const texto = normalizar(busqueda);
    return deTematica
      .filter(
        ({ pregunta: p }) =>
          (letra === "" || p.letra === letra) &&
          (texto === "" || [p.respuesta, p.definicion, ...p.alternativas].some((t) => normalizar(t).includes(texto)))
      )
      .sort((a, b) => LETRAS.indexOf(a.pregunta.letra) - LETRAS.indexOf(b.pregunta.letra));
  });

  // --- Pregunta abierta ---
  type Abierta = { pregunta: Pregunta; nueva: boolean };
  let abierta = $state.raw<Abierta | null>(null);
  let sucio = $state(false);
  let borrando = $state(false);
  let mensaje = $state("");
  /** Lo que se iba a hacer cuando había cambios sin guardar. */
  let pendiente = $state.raw<(() => void) | null>(null);

  const origen = $derived(
    abierta && !abierta.nueva ? $fichas.find((f) => f.pregunta.id === abierta?.pregunta.id)?.origen : undefined
  );

  function siNoHayCambios(accion: () => void) {
    if (sucio) pendiente = accion;
    else accion();
  }

  function abrir(pregunta: Pregunta | null, nueva = false) {
    abierta = pregunta && { pregunta, nueva };
    sucio = false;
    borrando = false;
    pendiente = null;
    mensaje = "";
    importacion = null;
  }

  function crear(tema: string) {
    // Empieza por la letra elegida o por la primera que falta en la temática
    const primera =
      letra || LETRAS.find((l) => !$fichas.some((f) => f.pregunta.letra === l && f.pregunta.tematica === tema)) || "A";
    const tipo = primera === "Ñ" || primera === "Q" || primera === "X" || primera === "Y" ? "contiene" : "empieza";
    abrir(
      {
        id: nuevoId(),
        letra: primera,
        tipo,
        definicion: "",
        respuesta: "",
        alternativas: [],
        dificultad: 1,
        tematica: tema
      },
      true
    );
  }

  async function aplicar(cambio: (c: Coleccion) => Coleccion): Promise<boolean> {
    const bien = await biblioteca.cambiar(cambio);
    if (!bien) mensaje = "No se ha podido guardar. No se ha cambiado nada.";
    return bien;
  }

  async function guardar(pregunta: Pregunta) {
    const nueva = abierta?.nueva ?? false;
    if (!(await aplicar((c) => guardarPregunta(base, c, pregunta)))) return;
    // Al añadir, deja lista la siguiente para escribir varias seguidas
    if (nueva) crear(pregunta.tematica);
    else abrir(pregunta);
    mensaje = nueva ? `Añadida: ${pregunta.respuesta}. Ya puedes escribir otra.` : "Cambios guardados.";
  }

  async function cambiarEstado(cambio: (c: Coleccion, id: string) => Coleccion, texto: string, cerrar = false) {
    if (!abierta) return;
    const { id } = abierta.pregunta;
    if (!(await aplicar((c) => cambio(c, id)))) return;
    abrir(cerrar ? null : ($fichas.find((f) => f.pregunta.id === id)?.pregunta ?? null));
    mensaje = texto;
  }

  // --- Importar y exportar ---
  let importacion = $state.raw<{ archivo: string; resultado: Importacion } | null>(null);

  async function importar() {
    const leido = await window.presentador?.importarPreguntas();
    if (!leido) return;
    const existentes = $fichas.map((f) => f.pregunta);
    const resultado = analizarImportacion(leido.datos, existentes, nuevoId);
    abrir(null);
    if (resultado) importacion = { archivo: leido.archivo, resultado };
    else mensaje = `"${leido.archivo}" no es un archivo de preguntas válido.`;
  }

  async function aceptarImportacion() {
    if (!importacion) return;
    const { validas } = importacion.resultado;
    if (!(await aplicar((c) => ({ ...c, propias: [...validas, ...c.propias] })))) return;
    abrir(null);
    const temas = new Set(validas.map((p) => p.tematica));
    tematica = temas.size === 1 ? [...temas][0]! : "";
    letra = "";
    busqueda = "";
    mensaje = `Importadas: ${contar(validas.length, "pregunta")}.`;
  }

  async function exportar() {
    const elegidas = deTematica.filter((f) => f.origen !== "oculta").map((f) => f.pregunta);
    const nombre = tematicaActiva ? conMayuscula(tematicaActiva) : "todas las preguntas";
    const resultado = await window.presentador?.exportarPreguntas(nombre, elegidas);
    if (resultado === "guardado") mensaje = `Exportadas: ${contar(elegidas.length, "pregunta")}.`;
    if (resultado === "error") mensaje = "No se ha podido guardar el archivo.";
  }
</script>

<section class="editor" aria-labelledby="titulo-editor">
  <header class="editor__cabecera">
    <h1 class="editor__titulo" id="titulo-editor">Preguntas</h1>
    <button class="btn btn--menor" type="button" onclick={() => siNoHayCambios(importar)}>Importar</button>
    <button class="btn btn--menor" type="button" onclick={exportar}>
      Exportar {tematicaActiva ? conMayuscula(tematicaActiva) : "todas"}
    </button>
    <button class="btn btn--menor" type="button" onclick={() => siNoHayCambios(volver)}>Volver al inicio</button>
  </header>

  {#if $aviso}
    <p class="editor__aviso">{$aviso}</p>
  {/if}

  <div class="editor__cuerpo">
    <div class="editor__lista">
      <div class="editor__filtros">
        <label class="visually-hidden" for="buscar">Buscar</label>
        <input
          class="campo__entrada"
          id="buscar"
          type="search"
          placeholder="Buscar"
          bind:value={busqueda}
        />
        <label class="visually-hidden" for="filtro-tematica">Temática</label>
        <select
          class="campo__entrada"
          id="filtro-tematica"
          value={tematicaActiva}
          onchange={(evento) => (tematica = evento.currentTarget.value)}
        >
          <option value="">Todas las temáticas</option>
          {#each tematicas as tema (tema)}
            <option value={tema}>{conMayuscula(tema)}</option>
          {/each}
        </select>
      </div>

      <div class="letras" role="group" aria-label="Filtrar por letra">
        {#each LETRAS as l (l)}
          <button
            class="letras__letra"
            type="button"
            data-vacia={porLetra.get(l) === 0}
            aria-pressed={letra === l}
            aria-label="{l}: {contar(porLetra.get(l) ?? 0, 'pregunta')}"
            title={contar(porLetra.get(l) ?? 0, "pregunta")}
            onclick={() => (letra = letra === l ? "" : l)}
          >
            {l}
          </button>
        {/each}
      </div>
      <p class="editor__resumen">
        {contar(visibles.length, "pregunta")}.
        {#if tematicaActiva && faltan.length > 0}
          {faltan.length === 1 ? "Falta la" : "Faltan"} {faltan.join(", ")}: se usará General.
        {/if}
      </p>

      <ul class="filas">
        {#each visibles.slice(0, MAX_FILAS) as { pregunta: p, origen: procedencia } (p.id)}
          <li>
            <button
              class="fila"
              type="button"
              data-origen={procedencia}
              aria-current={abierta?.pregunta.id === p.id}
              onclick={() => siNoHayCambios(() => abrir(p))}
            >
              <span class="fila__letra">{p.letra}</span>
              <span class="fila__texto">
                <strong>{p.respuesta}</strong>
                <span class="fila__definicion">{p.definicion}</span>
              </span>
              {#if ETIQUETAS[procedencia]}
                <span class="fila__etiqueta">{ETIQUETAS[procedencia]}</span>
              {/if}
            </button>
          </li>
        {:else}
          <li class="editor__vacio">No hay preguntas con estos filtros.</li>
        {/each}
        {#if visibles.length > MAX_FILAS}
          <li class="editor__vacio">Se ven las {MAX_FILAS} primeras. Busca o filtra para ver las demás.</li>
        {/if}
      </ul>
    </div>

    <div class="editor__panel">
      <p class="editor__mensaje" role="status">{mensaje}</p>

      {#if pendiente}
        <div class="editor__pregunta" role="alert">
          <p>Hay cambios sin guardar.</p>
          <button class="btn btn--menor" type="button" onclick={() => (pendiente = null)}>Seguir editando</button>
          <button
            class="btn btn--menor btn--peligro"
            type="button"
            onclick={() => {
              const seguir = pendiente;
              abrir(null);
              seguir?.();
            }}
          >
            Descartarlos
          </button>
        </div>
      {/if}

      {#if importacion}
        {@const { validas, repetidas, erroneas } = importacion.resultado}
        <h2 class="editor__subtitulo">{importacion.archivo}</h2>
        <ul class="importacion">
          <li>Se añadirán: <strong>{contar(validas.length, "pregunta")}</strong></li>
          <li>Repetidas, no se añaden: <strong>{repetidas}</strong></li>
          <li>Con errores, no se añaden: <strong>{erroneas.length}</strong></li>
        </ul>
        {#if erroneas.length > 0}
          <ul class="importacion importacion--errores">
            {#each erroneas.slice(0, 50) as error (error.numero)}
              <li>Pregunta {error.numero}: {error.problema}</li>
            {/each}
          </ul>
        {/if}
        <div class="editor__acciones">
          <button class="btn btn--menor" type="button" onclick={() => (importacion = null)}>Cancelar</button>
          <button
            class="btn btn--menor btn--destacado"
            type="button"
            disabled={validas.length === 0}
            onclick={aceptarImportacion}
          >
            Añadir {contar(validas.length, "pregunta")}
          </button>
        </div>
      {:else if abierta}
        <h2 class="editor__subtitulo">
          {#if abierta.nueva}
            Pregunta nueva
          {:else if origen === "propia"}
            Pregunta tuya
          {:else}
            Pregunta del juego
          {/if}
        </h2>
        {#key abierta}
          <FormularioPregunta
            inicial={abierta.pregunta}
            nueva={abierta.nueva}
            {tematicas}
            {guardar}
            bind:sucio
          />
        {/key}
        <div class="editor__acciones">
          {#if abierta.nueva}
            <button class="btn btn--menor" type="button" onclick={() => siNoHayCambios(() => abrir(null))}>
              Cancelar
            </button>
          {:else if origen === "propia"}
            {#if borrando}
              <button class="btn btn--menor" type="button" onclick={() => (borrando = false)}>No borrar</button>
              <button
                class="btn btn--menor btn--peligro"
                type="button"
                onclick={() => cambiarEstado(borrarPropia, "Pregunta borrada.", true)}
              >
                Sí, borrarla
              </button>
            {:else}
              <button class="btn btn--menor" type="button" onclick={() => (borrando = true)}>Borrar</button>
            {/if}
          {:else if origen === "oculta"}
            <button class="btn btn--menor" type="button" onclick={() => cambiarEstado(mostrar, "Vuelve a usarse.")}>
              Volver a usarla
            </button>
          {:else}
            {#if origen === "corregida"}
              <button
                class="btn btn--menor"
                type="button"
                onclick={() => cambiarEstado(restaurar, "Has vuelto a la original.")}
              >
                Volver a la original
              </button>
            {/if}
            <button
              class="btn btn--menor"
              type="button"
              onclick={() => cambiarEstado(ocultar, "Oculta: no saldrá en las partidas.")}
            >
              No usarla
            </button>
          {/if}
        </div>
      {:else}
        <div class="editor__invitacion">
          <p>Elige una pregunta para verla o corregirla, o escribe las tuyas.</p>
          <p>Si a una temática le faltan letras, el juego las completa con General.</p>
        </div>
      {/if}

      {#if !importacion && !abierta}
        <button
          class="btn btn--acierto ficha__guardar"
          type="button"
          onclick={() => crear(tematicaActiva || TEMATICA_GENERAL)}
        >
          Pregunta nueva
        </button>
      {/if}
    </div>
  </div>
</section>
