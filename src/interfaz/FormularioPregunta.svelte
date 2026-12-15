<script lang="ts">
  import { untrack } from "svelte";
  import { unificarTematica } from "../datos/coleccion";
  import { LETRAS, type Letra } from "../datos/letras";
  import type { Dificultad, Pregunta, TipoPregunta } from "../datos/pregunta";
  import { LIMITES, problemasDe } from "../datos/validacion";
  import { conMayuscula } from "./texto";

  interface Props {
    inicial: Pregunta;
    nueva: boolean;
    tematicas: readonly string[];
    guardar: (pregunta: Pregunta) => void;
    /** Hay cambios sin guardar. */
    sucio: boolean;
  }
  let { inicial, nueva, tematicas, guardar, sucio = $bindable() }: Props = $props();

  // En estas letras hay pocas palabras que empiecen por ellas
  const SUELEN_CONTENER: readonly Letra[] = ["Ñ", "Q", "X", "Y"];
  const DIFICULTADES: { valor: Dificultad; texto: string }[] = [
    { valor: 1, texto: "Fácil" },
    { valor: 2, texto: "Media" },
    { valor: 3, texto: "Difícil" }
  ];
  const TIPOS: { valor: TipoPregunta; texto: string }[] = [
    { valor: "empieza", texto: "Empieza por" },
    { valor: "contiene", texto: "Contiene" }
  ];

  // Copia de trabajo: el formulario se crea de nuevo para cada pregunta
  const campos = $state(
    untrack(() => ({
      ...inicial,
      tematica: conMayuscula(inicial.tematica),
      alternativas: inicial.alternativas.join(", ")
    }))
  );
  let intentado = $state(false);

  const pregunta = $derived<Pregunta>({
    id: campos.id,
    letra: campos.letra,
    tipo: campos.tipo,
    definicion: campos.definicion.trim(),
    respuesta: campos.respuesta.trim(),
    alternativas: campos.alternativas
      .split(",")
      .map((a) => a.trim())
      .filter((a) => a !== ""),
    dificultad: campos.dificultad,
    tematica: unificarTematica(campos.tematica, tematicas)
  });
  const problemas = $derived(problemasDe(pregunta));
  const avisar = $derived(intentado || (pregunta.definicion !== "" && pregunta.respuesta !== ""));

  $effect(() => {
    const { definicion, respuesta } = pregunta;
    sucio = nueva
      ? definicion !== "" || respuesta !== ""
      : JSON.stringify(Object.entries(pregunta).sort()) !== JSON.stringify(Object.entries(inicial).sort());
  });

  function alCambiarLetra() {
    if (nueva) campos.tipo = SUELEN_CONTENER.includes(campos.letra) ? "contiene" : "empieza";
  }

  function alEnviar(evento: SubmitEvent) {
    evento.preventDefault();
    intentado = true;
    if (problemas.length === 0) guardar(pregunta);
  }
</script>

<form class="ficha" autocomplete="off" onsubmit={alEnviar}>
  <div class="ficha__fila ficha__fila--letra">
    <div class="campo">
      <label class="campo__nombre" for="letra">Letra</label>
      <select class="campo__entrada" id="letra" bind:value={campos.letra} onchange={alCambiarLetra}>
        {#each LETRAS as letra (letra)}
          <option value={letra}>{letra}</option>
        {/each}
      </select>
    </div>
    <fieldset class="campo">
      <legend class="campo__nombre">Pista</legend>
      <div class="opciones">
        {#each TIPOS as tipo (tipo.valor)}
          <label class="opcion">
            <input class="visually-hidden" type="radio" value={tipo.valor} bind:group={campos.tipo} />
            {tipo.texto}
          </label>
        {/each}
      </div>
    </fieldset>
  </div>

  <div class="campo">
    <label class="campo__nombre" for="definicion">
      Definición
      <span class="ficha__cuenta">{campos.definicion.length} de {LIMITES.definicion}</span>
    </label>
    <textarea
      class="campo__entrada ficha__definicion"
      id="definicion"
      rows="3"
      maxlength={LIMITES.definicion}
      placeholder="Lo que lee el presentador"
      bind:value={campos.definicion}
      {@attach (entrada) => {
        if (untrack(() => nueva)) entrada.focus();
      }}
    ></textarea>
  </div>

  <div class="campo">
    <label class="campo__nombre" for="solucion">Respuesta</label>
    <input
      class="campo__entrada"
      id="solucion"
      type="text"
      maxlength={LIMITES.respuesta}
      bind:value={campos.respuesta}
    />
  </div>

  <div class="campo">
    <label class="campo__nombre" for="alternativas">También valen</label>
    <input
      class="campo__entrada"
      id="alternativas"
      type="text"
      placeholder="Sinónimos, separados por comas (opcional)"
      bind:value={campos.alternativas}
    />
  </div>

  <div class="ficha__fila">
    <div class="campo">
      <label class="campo__nombre" for="tema">Temática</label>
      <input
        class="campo__entrada"
        id="tema"
        type="text"
        list="temas"
        maxlength={LIMITES.tematica}
        placeholder="Elige o escribe una nueva"
        bind:value={campos.tematica}
      />
      <datalist id="temas">
        {#each tematicas as tematica (tematica)}
          <option value={conMayuscula(tematica)}></option>
        {/each}
      </datalist>
    </div>
    <fieldset class="campo">
      <legend class="campo__nombre">Dificultad</legend>
      <div class="opciones">
        {#each DIFICULTADES as dificultad (dificultad.valor)}
          <label class="opcion">
            <input class="visually-hidden" type="radio" value={dificultad.valor} bind:group={campos.dificultad} />
            {dificultad.texto}
          </label>
        {/each}
      </div>
    </fieldset>
  </div>

  <p class="ficha__problemas" role="status">
    {#if avisar && problemas.length > 0}
      {conMayuscula(problemas.join("; "))}.
    {/if}
  </p>

  <button class="btn btn--acierto ficha__guardar" type="submit" disabled={!nueva && !sucio}>
    {nueva ? "Añadir pregunta" : "Guardar cambios"}
  </button>
</form>
