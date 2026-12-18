<script lang="ts">
  import { untrack } from "svelte";
  import { problemasDeFutbolista } from "../datos/futbol";
  import { PUESTOS, type Puesto } from "../datos/formaciones";
  import type { FutbolistaPropio } from "../datos/plantilla";
  import type { Dificultad } from "../datos/pregunta";
  import { LIMITES } from "../datos/validacion";
  import { conMayuscula, contar } from "./texto";

  interface Props {
    tema: string;
    futbolistas: readonly FutbolistaPropio[];
    /** Los recién creados, que todavía no están guardados. */
    nuevos: ReadonlySet<string>;
    /** Lo que conviene contar antes de empezar: coste, puestos que faltan... */
    resumen: string;
    /** Aviso de arriba. Por defecto, el de revisar lo que trae la IA. */
    aviso?: string;
    /** Devuelve false si no se ha podido guardar. Con una lista vacía, borra el tema. */
    guardar: (futbolistas: readonly FutbolistaPropio[]) => Promise<boolean>;
    salir: () => void;
  }
  const {
    tema,
    futbolistas,
    nuevos,
    resumen,
    aviso = "La IA puede equivocarse con un año o un equipo: lee las pistas y corrige o quita lo que no sea cierto. Mejor que lo haga quien vaya a presentar, porque se ven las respuestas.",
    guardar,
    salir
  }: Props = $props();

  const NIVELES = { 1: "Fácil", 2: "Media", 3: "Difícil" };

  // Copia de trabajo: nada cambia en el ordenador hasta pulsar Guardar
  let lista = $state.raw<readonly FutbolistaPropio[]>(untrack(() => futbolistas));
  let cambiado = $state(untrack(() => nuevos.size > 0));
  let mensaje = $state("");
  let saliendo = $state(false);
  let guardando = $state(false);

  interface Borrador {
    id: string;
    nombre: string;
    alternativas: string;
    pista: string;
    puesto: Puesto;
    dificultad: Dificultad;
  }
  let editando = $state<Borrador | null>(null);
  let problema = $state("");
  /** El que se acaba de añadir: si se cancela, desaparece. */
  let recien = $state<string | null>(null);

  function editar(f: FutbolistaPropio) {
    const { id, nombre, pista, puesto, dificultad } = f;
    editando = { id, nombre, pista, puesto, dificultad, alternativas: f.alternativas.join(", ") };
    problema = "";
  }

  function anadir() {
    const nuevo: FutbolistaPropio = {
      id: `propio-${crypto.randomUUID()}`,
      tema,
      puesto: "delantero",
      nombre: "",
      alternativas: [],
      pista: "",
      dificultad: 1
    };
    lista = [nuevo, ...lista];
    recien = nuevo.id;
    editar(nuevo);
  }

  function cancelar() {
    if (recien) lista = lista.filter((f) => f.id !== recien);
    recien = null;
    editando = null;
  }

  function aplicar(evento: SubmitEvent, original: FutbolistaPropio) {
    evento.preventDefault();
    if (!editando) return;
    const alternativas = editando.alternativas.split(",").map((a) => a.trim()).filter((a) => a !== "");
    const { puesto, dificultad } = editando;
    const corregido = { ...original, nombre: editando.nombre.trim(), pista: editando.pista.trim(), alternativas, puesto, dificultad };
    const [primero] = problemasDeFutbolista(corregido);
    if (primero) {
      problema = `${conMayuscula(primero)}.`;
      return;
    }
    lista = lista.map((f) => (f.id === original.id ? corregido : f));
    editando = null;
    recien = null;
    cambiado = true;
  }

  function quitar(f: FutbolistaPropio) {
    lista = lista.filter((x) => x.id !== f.id);
    cambiado = true;
    mensaje = `${f.nombre}, fuera.`;
  }

  async function alGuardar() {
    guardando = true;
    const bien = await guardar(lista);
    guardando = false;
    if (!bien) mensaje = "No se ha podido guardar. Tu lista sigue aquí: prueba otra vez.";
  }
</script>

<section class="editor" aria-labelledby="titulo-revisar">
  <header class="editor__cabecera">
    <h1 class="editor__titulo" id="titulo-revisar">{conMayuscula(tema)}</h1>
    {#if saliendo}
      <span>¿Salir sin guardar?</span>
      <button class="btn btn--menor" type="button" onclick={() => (saliendo = false)}>No</button>
      <button class="btn btn--menor btn--peligro" type="button" onclick={salir}>Sí, salir</button>
    {:else}
      <button class="btn btn--menor" type="button" onclick={() => (cambiado ? (saliendo = true) : salir())}>
        {cambiado ? "Salir sin guardar" : "Volver"}
      </button>
      <button
        class="btn btn--menor revisar__guardar"
        type="button"
        disabled={!cambiado || guardando || editando !== null}
        onclick={alGuardar}
      >
        {lista.length === 0 ? "Borrar el tema" : `Guardar ${contar(lista.length, "futbolista")}`}
      </button>
    {/if}
  </header>

  <p class="revisar__aviso">{resumen} {aviso}</p>
  <p>
    <button class="btn btn--menor" type="button" disabled={editando !== null} onclick={anadir}>Añadir futbolista</button>
  </p>
  <p class="editor__mensaje" role="status">{mensaje}</p>

  <ul class="filas">
    {#each lista as f (f.id)}
      <li class="fila fila--partida revisar__fila">
        {#if editando?.id === f.id}
          <form class="revisar__formulario" autocomplete="off" onsubmit={(evento) => aplicar(evento, f)}>
            <label>
              Nombre
              <input class="campo__entrada" maxlength={LIMITES.respuesta} bind:value={editando.nombre} {@attach (e) => e.focus()} />
            </label>
            <label>
              Puesto
              <select class="campo__entrada" bind:value={editando.puesto}>
                {#each PUESTOS as puesto (puesto)}
                  <option value={puesto}>{conMayuscula(puesto)}</option>
                {/each}
              </select>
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
              <button class="btn btn--menor" type="button" onclick={cancelar}>Cancelar</button>
              <button class="btn btn--menor" type="submit">Listo</button>
            </div>
          </form>
        {:else}
          <span class="fila__texto">
            <span class="revisar__puesto">
              {conMayuscula(f.puesto)} · {NIVELES[f.dificultad]}{nuevos.has(f.id) ? " · Nuevo" : ""}
            </span>
            <strong>{f.nombre}</strong>
            <span>{f.pista}</span>
          </span>
          <button class="enlace" type="button" aria-label="Corregir a {f.nombre}" onclick={() => editar(f)}>Corregir</button>
          <button class="enlace" type="button" aria-label="Quitar a {f.nombre}" onclick={() => quitar(f)}>Quitar</button>
        {/if}
      </li>
    {:else}
      <li class="editor__vacio">No queda ninguno. Al guardar, el tema se borra.</li>
    {/each}
  </ul>
</section>
