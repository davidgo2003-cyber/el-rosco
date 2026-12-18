<script lang="ts">
  import { FUTBOLISTAS, problemasDeFutbolista, type Futbolista } from "../datos/futbol";
  import { PUESTOS } from "../datos/formaciones";
  import { CORREGIDOS, delTema, OCULTOS, type FutbolistaPropio } from "../datos/plantilla";
  import type { Dificultad } from "../datos/pregunta";
  import { LIMITES, normalizar } from "../datos/validacion";
  import { conMayuscula, contar } from "./texto";
  import type { Vestuario } from "./vestuario";

  /** Los futbolistas del juego: corregir su pista o su nombre, u ocultarlos para que no salgan. */
  interface Props {
    vestuario: Vestuario;
    salir: () => void;
  }
  const { vestuario, salir }: Props = $props();
  const { propios } = $derived(vestuario);

  const NIVELES = { 1: "Fácil", 2: "Media", 3: "Difícil" };
  let busqueda = $state("");
  let puesto = $state("");
  let mensaje = $state("");

  const corregidos = $derived(new Map(delTema($propios, CORREGIDOS).map((f) => [f.id, f])));
  const ocultos = $derived(new Set(delTema($propios, OCULTOS).map((f) => f.id)));

  const lista = $derived(
    FUTBOLISTAS.map((f) => corregidos.get(f.id) ?? f).filter(
      (f) =>
        (!puesto || f.puesto === puesto) &&
        (!busqueda.trim() || normalizar(`${f.nombre} ${f.pista}`).includes(normalizar(busqueda.trim())))
    )
  );

  let editando = $state<{ id: string; nombre: string; alternativas: string; pista: string; dificultad: Dificultad } | null>(null);
  let problema = $state("");

  function editar(f: Futbolista) {
    editando = { id: f.id, nombre: f.nombre, alternativas: f.alternativas.join(", "), pista: f.pista, dificultad: f.dificultad };
    problema = "";
  }

  /** Guarda una lista reservada entera. */
  async function guardarEn(tema: string, suyos: readonly FutbolistaPropio[], aviso: string) {
    mensaje = (await vestuario.guardar(tema, suyos)) ? aviso : "No se ha podido guardar. Prueba otra vez.";
  }

  async function aplicar(evento: SubmitEvent, original: Futbolista) {
    evento.preventDefault();
    if (!editando) return;
    const alternativas = editando.alternativas.split(",").map((a) => a.trim()).filter((a) => a !== "");
    const corregido: FutbolistaPropio = {
      ...original,
      nombre: editando.nombre.trim(),
      pista: editando.pista.trim(),
      alternativas,
      dificultad: editando.dificultad,
      tema: CORREGIDOS
    };
    const [primero] = problemasDeFutbolista(corregido);
    if (primero) {
      problema = `${conMayuscula(primero)}.`;
      return;
    }
    editando = null;
    const resto = delTema($propios, CORREGIDOS).filter((f) => f.id !== original.id);
    await guardarEn(CORREGIDOS, [...resto, corregido], `${corregido.nombre}, corregido.`);
  }

  const deshacer = (f: Futbolista) =>
    guardarEn(
      CORREGIDOS,
      delTema($propios, CORREGIDOS).filter((x) => x.id !== f.id),
      `${f.nombre} vuelve a estar como en el juego.`
    );

  function ocultar(f: Futbolista) {
    const suyos = delTema($propios, OCULTOS);
    return ocultos.has(f.id)
      ? guardarEn(OCULTOS, suyos.filter((x) => x.id !== f.id), `${f.nombre} vuelve a salir.`)
      : guardarEn(OCULTOS, [...suyos, { ...f, tema: OCULTOS }], `${f.nombre} ya no saldrá.`);
  }
</script>

<section class="editor" aria-labelledby="titulo-del-juego">
  <header class="editor__cabecera">
    <h1 class="editor__titulo" id="titulo-del-juego">Futbolistas del juego</h1>
    <button class="btn btn--menor" type="button" onclick={salir}>Volver</button>
  </header>
  <p class="revisar__aviso">
    Corrige un dato o oculta a quien no quieras que salga. {contar(ocultos.size, "oculto")} y {contar(
      corregidos.size,
      "corregido"
    )}. Si en un puesto los ocultas a todos, salen igual para poder completar el once.
  </p>

  <div class="editor__filtros">
    <label class="visually-hidden" for="buscar-futbolista">Buscar</label>
    <input class="campo__entrada" id="buscar-futbolista" type="search" placeholder="Buscar" bind:value={busqueda} />
    <label class="visually-hidden" for="filtro-puesto">Puesto</label>
    <select class="campo__entrada" id="filtro-puesto" bind:value={puesto}>
      <option value="">Todos los puestos</option>
      {#each PUESTOS as p (p)}
        <option value={p}>{conMayuscula(p)}</option>
      {/each}
    </select>
  </div>
  <p class="editor__mensaje" role="status">{mensaje}</p>

  <ul class="filas">
    {#each lista as f (f.id)}
      <li class="fila fila--partida revisar__fila" data-origen={ocultos.has(f.id) ? "oculta" : "juego"}>
        {#if editando?.id === f.id}
          <form class="revisar__formulario" autocomplete="off" onsubmit={(evento) => aplicar(evento, f)}>
            <label>
              Nombre
              <input class="campo__entrada" maxlength={LIMITES.respuesta} bind:value={editando.nombre} {@attach (e) => e.focus()} />
            </label>
            <label>
              Dificultad
              <select class="campo__entrada" bind:value={editando.dificultad}>
                <option value={1}>Fácil</option>
                <option value={2}>Media</option>
                <option value={3}>Difícil</option>
              </select>
            </label>
            <label>
              También vale (separado por comas)
              <input class="campo__entrada" bind:value={editando.alternativas} />
            </label>
            <label class="revisar__pista">
              Pista
              <input class="campo__entrada" maxlength={LIMITES.definicion} bind:value={editando.pista} />
            </label>
            <p class="ia__error" role="alert">{problema}</p>
            <div class="revisar__botones">
              <button class="btn btn--menor" type="button" onclick={() => (editando = null)}>Cancelar</button>
              <button class="btn btn--menor" type="submit">Guardar</button>
            </div>
          </form>
        {:else}
          <span class="fila__texto">
            <span class="revisar__puesto">
              {conMayuscula(f.puesto)} · {NIVELES[f.dificultad]}{corregidos.has(f.id) ? " · Corregido" : ""}{ocultos.has(f.id)
                ? " · Oculto"
                : ""}
            </span>
            <strong>{f.nombre}</strong>
            <span>{f.pista}</span>
          </span>
          <button class="enlace" type="button" disabled={editando !== null} onclick={() => editar(f)}>Corregir</button>
          {#if corregidos.has(f.id)}
            <button class="enlace" type="button" disabled={editando !== null} onclick={() => deshacer(f)}>Deshacer</button>
          {/if}
          <button class="enlace" type="button" disabled={editando !== null} onclick={() => ocultar(f)}>
            {ocultos.has(f.id) ? "Mostrar" : "Ocultar"}
          </button>
        {/if}
      </li>
    {:else}
      <li class="editor__vacio">Nadie con ese nombre o esa pista.</li>
    {/each}
  </ul>
</section>
