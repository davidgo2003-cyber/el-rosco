<script lang="ts">
  import {
    AVATARES, caraLibre, COLORES, guardarEquipo, guardarJugador, MAX_GRUPO, MAX_NOMBRE, problemaDeNombre, quitarDelGrupo,
    type Avatar as NombreAvatar, type Color, type Equipo
  } from "../datos/grupo";
  import Avatar from "./Avatar.svelte";
  import type { Plantel } from "./plantel";

  interface Props {
    plantel: Plantel;
    /** Nombres con puntuaciones, para añadirlos sin escribirlos. */
    conocidos: readonly string[];
    volver: () => void;
  }
  const { plantel, conocidos, volver }: Props = $props();
  // svelte-ignore state_referenced_locally
  const { grupo, aviso } = plantel;

  const EN_AVATAR: Record<NombreAvatar, string> = {
    zorro: "Zorro", buho: "Búho", gato: "Gato", oso: "Oso", pinguino: "Pingüino", reno: "Reno",
    conejo: "Conejo", panda: "Panda", koala: "Koala", pulpo: "Pulpo", leon: "León", robot: "Robot"
  };
  const EN_COLOR: Record<Color, string> = {
    celeste: "Celeste", azul: "Azul", violeta: "Violeta", rosa: "Rosa",
    naranja: "Naranja", turquesa: "Turquesa", marron: "Marrón", gris: "Gris"
  };

  /** Lo que se está creando o cambiando. Los miembros solo se guardan en un equipo. */
  let ficha = $state<(Equipo & { esEquipo: boolean }) | null>(null);
  let borrando = $state(false);
  let mensaje = $state("");

  const nuevos = $derived(conocidos.filter((nombre) => problemaDeNombre($grupo, nombre, "") === null).slice(0, 6));
  const problema = $derived(ficha && problemaDeNombre($grupo, ficha.nombre, ficha.id));
  const existe = $derived([...$grupo.jugadores, ...$grupo.equipos].some((j) => j.id === ficha?.id));

  function abrir(nueva: NonNullable<typeof ficha>) {
    ficha = nueva;
    borrando = false;
    mensaje = "";
  }
  const crear = (esEquipo: boolean, nombre = "") =>
    abrir({ id: crypto.randomUUID(), nombre, ...caraLibre($grupo), miembros: [], esEquipo });

  async function guardar(evento: SubmitEvent) {
    evento.preventDefault();
    if (!ficha || problema) return;
    const { esEquipo, miembros, ...jugador } = $state.snapshot(ficha);
    jugador.nombre = jugador.nombre.trim().replace(/\s+/g, " ");
    const bien = await plantel.cambiar((g) =>
      esEquipo ? guardarEquipo(g, { ...jugador, miembros }) : guardarJugador(g, jugador)
    );
    if (bien) ficha = null;
    mensaje = bien ? `Guardado: ${jugador.nombre}.` : "No se ha podido guardar. Prueba otra vez.";
  }

  async function borrar() {
    if (!ficha) return;
    const { id, nombre } = ficha;
    const bien = await plantel.cambiar((g) => quitarDelGrupo(g, id));
    if (bien) ficha = null;
    borrando = false;
    mensaje = bien ? `Borrado: ${nombre}. Sus puntuaciones siguen guardadas.` : "No se ha podido borrar. Prueba otra vez.";
  }
</script>

{#snippet lista(titulo: string, esEquipo: boolean)}
  {@const suyos = esEquipo ? $grupo.equipos : $grupo.jugadores}
  <h2 class="editor__subtitulo">{titulo}</h2>
  <ul class="caras">
    {#each suyos as j (j.id)}
      <li>
        <button
          class="cara"
          type="button"
          data-color={j.color}
          aria-pressed={ficha?.id === j.id}
          onclick={() => abrir({ ...j, miembros: $grupo.equipos.find((e) => e.id === j.id)?.miembros ?? [], esEquipo })}
        >
          <Avatar cara={j} />
          <span>{j.nombre}</span>
        </button>
      </li>
    {/each}
    {#if suyos.length < MAX_GRUPO}
      <li>
        <button class="cara cara--nueva" type="button" onclick={() => crear(esEquipo)}>
          <span class="cara__mas" aria-hidden="true">+</span>
          <span>{esEquipo ? "Nuevo equipo" : "Nuevo jugador"}</span>
        </button>
      </li>
    {/if}
  </ul>
{/snippet}

<section class="editor" aria-labelledby="titulo-jugadores">
  <header class="editor__cabecera">
    <h1 class="editor__titulo" id="titulo-jugadores">Jugadores y equipos</h1>
    <button class="btn btn--menor" type="button" onclick={volver} {@attach (boton) => boton.focus()}>Volver</button>
  </header>

  {#if $aviso}<p class="editor__aviso">{$aviso}</p>{/if}

  <div class="editor__cuerpo">
    <div class="editor__lista editor__lista--caras">
      {@render lista("Jugadores", false)}
      {#if nuevos.length > 0}
        <p class="campo__ayuda campo__ayuda--izquierda">
          Ya han jugado:
          {#each nuevos as nombre (nombre)}
            <button class="enlace" type="button" onclick={() => crear(false, nombre)}>{nombre}</button>{" "}
          {/each}
        </p>
      {/if}
      {@render lista("Equipos", true)}
    </div>

    <div class="editor__panel">
      <p class="editor__mensaje" role="status">{mensaje}</p>
      {#if ficha}
        <form class="ficha" autocomplete="off" onsubmit={guardar}>
          <div class="ficha__nombre">
            <Avatar cara={ficha} />
            <div class="campo">
              <label class="campo__nombre" for="nombre-ficha">{ficha.esEquipo ? "Nombre del equipo" : "Nombre"}</label>
              {#key ficha.id}
                <input
                  class="campo__entrada"
                  id="nombre-ficha"
                  type="text"
                  maxlength={MAX_NOMBRE}
                  spellcheck="false"
                  aria-describedby="ayuda-ficha"
                  bind:value={ficha.nombre}
                  {@attach (entrada) => entrada.focus()}
                />
              {/key}
            </div>
          </div>
          <p class="campo__ayuda campo__ayuda--izquierda" id="ayuda-ficha">
            {#if problema === "repetido"}
              Ya hay un jugador o un equipo con ese nombre.
            {:else if existe}
              Si cambias el nombre, sus puntuaciones de antes se quedan con el anterior.
            {:else}
              Hasta {MAX_NOMBRE} letras.
            {/if}
          </p>

          <fieldset class="campo">
            <legend class="campo__nombre">Avatar</legend>
            <div class="muestras">
              {#each AVATARES as avatar (avatar)}
                <label class="muestra-cara" title={EN_AVATAR[avatar]}>
                  <input class="visually-hidden" type="radio" value={avatar} bind:group={ficha.avatar} />
                  <span class="visually-hidden">{EN_AVATAR[avatar]}</span>
                  <Avatar cara={{ color: ficha.color, avatar }} />
                </label>
              {/each}
            </div>
          </fieldset>

          <fieldset class="campo">
            <legend class="campo__nombre">Color</legend>
            <div class="muestras">
              {#each COLORES as color (color)}
                <label class="muestra-cara muestra-cara--color" data-color={color} title={EN_COLOR[color]}>
                  <input class="visually-hidden" type="radio" value={color} bind:group={ficha.color} />
                  <span class="visually-hidden">{EN_COLOR[color]}</span>
                </label>
              {/each}
            </div>
          </fieldset>

          {#if ficha.esEquipo}
            <fieldset class="campo">
              <legend class="campo__nombre">Quién juega en él</legend>
              {#if $grupo.jugadores.length === 0}
                <p class="campo__ayuda campo__ayuda--izquierda">Crea antes los jugadores, o déjalo así.</p>
              {/if}
              <div class="caras">
                {#each $grupo.jugadores as j (j.id)}
                  <label class="cara cara--pequena" data-color={j.color}>
                    <input class="visually-hidden" type="checkbox" value={j.id} bind:group={ficha.miembros} />
                    <Avatar cara={j} />
                    <span>{j.nombre}</span>
                  </label>
                {/each}
              </div>
            </fieldset>
          {/if}

          <div class="ficha__botones">
            {#if borrando}
              <button class="btn btn--menor" type="button" onclick={() => (borrando = false)}>No</button>
              <button class="btn btn--menor btn--peligro" type="button" onclick={borrar}>Sí, borrar</button>
            {:else}
              {#if existe}
                <button class="btn btn--menor" type="button" onclick={() => (borrando = true)}>Borrar</button>
              {:else}
                <button class="btn btn--menor" type="button" onclick={() => (ficha = null)}>Cancelar</button>
              {/if}
              <button class="btn btn--menor btn--destacado" type="submit" disabled={problema !== null}>Guardar</button>
            {/if}
          </div>
        </form>
      {:else}
        <div class="editor__invitacion">
          <p>Elige a alguien para cambiarlo, o crea uno nuevo.</p>
          <p>Al preparar una partida podrás elegirlos con un clic.</p>
        </div>
      {/if}
    </div>
  </div>
</section>
