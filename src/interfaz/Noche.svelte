<script module lang="ts">
  import { crearMotorDe } from "../motor/motor";
  import { nocheInicial, reducirNoche, type JuegoNoche } from "../motor/noche";
  // La noche sigue viva al salir al menú y volver, hasta que se cierra la app
  const motor = crearMotorDe(nocheInicial(), reducirNoche, () => 0);
  const elegidos = $state({
    nombres: ["", "", "", ""],
    cuantos: 3,
    pruebas: ["pulsadores", "subasta", "desactiva", "alturas", "mimica"] as string[],
    eliminacion: false,
    finalDoble: true
  });

  export const NOMBRES_PRUEBA: Record<JuegoNoche, string> = {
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
</script>

<script lang="ts">
  import { onDestroy, type Snippet } from "svelte";
  import { crearVistaNoche, type VistaNoche } from "../compartido/noche";
  import type { Decorado } from "../compartido/vista";
  import { repartirCaras } from "../datos/grupo";
  import { readable } from "svelte/store";
  import {
    clasificacionNoche,
    enJuego,
    esDoble,
    ganadoresNoche,
    JUEGOS_NOCHE,
    MAX_EQUIPOS,
    MAX_PRUEBAS,
    MIN_EQUIPOS,
    MIN_PRUEBAS,
    PUNTOS_PUESTO
  } from "../motor/noche";
  import type { Grupo } from "../datos/grupo";
  import { claveDe } from "../datos/puntuaciones";
  import Guardados from "./Guardados.svelte";
  import { contar } from "./texto";


  interface Props {
    grupo: Grupo;
    /** Dibuja la prueba en juego con sus equipos; al acabar, llama a terminar. */
    prueba: Snippet<[JuegoNoche, { equipos: readonly string[]; terminar: (r: { marcas: number[]; ganadores: number[] }) => void }]>;
    decorado: Decorado;
    /** Lo que ve la pantalla grande entre prueba y prueba (durante la prueba lo pone el juego). */
    publicar: (vista: VistaNoche | null) => void;
    volver: () => void;
  }
  const { grupo, prueba, decorado, publicar, volver }: Props = $props();

  const noche = readable(motor.obtenerEstado(), (avisar) => motor.suscribir(avisar));
  const fase = $derived($noche.fase);

  const nombres = $derived(
    elegidos.nombres.slice(0, elegidos.cuantos).map((n, i) => n.trim().replace(/\s+/g, " ") || `Equipo ${i + 1}`)
  );
  const repetido = $derived(new Set(nombres.map(claveDe)).size < nombres.length);
  const pruebasValidas = $derived(elegidos.pruebas.length >= MIN_PRUEBAS && elegidos.pruebas.length <= MAX_PRUEBAS);
  const guardados = $derived([...grupo.equipos, ...grupo.jugadores]);

  function elegirGuardado(nombre: string) {
    const i = elegidos.nombres.slice(0, elegidos.cuantos).findIndex((n) => claveDe(n) === claveDe(nombre));
    if (i >= 0) elegidos.nombres[i] = "";
    else {
      const libre = elegidos.nombres.slice(0, elegidos.cuantos).findIndex((n) => !n.trim());
      if (libre >= 0) elegidos.nombres[libre] = nombre;
      else if (elegidos.cuantos < MAX_EQUIPOS) elegidos.nombres[elegidos.cuantos++] = nombre;
    }
  }

  function alternarPrueba(juego: JuegoNoche) {
    elegidos.pruebas = elegidos.pruebas.includes(juego)
      ? elegidos.pruebas.filter((p) => p !== juego)
      : [...elegidos.pruebas, juego].slice(0, MAX_PRUEBAS);
  }

  function mover(i: number, salto: number) {
    const lista = [...elegidos.pruebas];
    const j = i + salto;
    if (j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j]!, lista[i]!];
    elegidos.pruebas = lista;
  }

  function sortear() {
    elegidos.pruebas = elegidos.pruebas
      .map((p) => ({ p, orden: Math.random() }))
      .sort((a, b) => a.orden - b.orden)
      .map(({ p }) => p);
  }

  function empezar(evento: SubmitEvent) {
    evento.preventDefault();
    if (repetido || !pruebasValidas) return;
    const { eliminacion, finalDoble } = elegidos;
    motor.enviar({ tipo: "configurar", equipos: nombres, pruebas: elegidos.pruebas as JuegoNoche[], eliminacion, finalDoble });
    motor.enviar({ tipo: "empezar" });
  }

  const tabla = $derived(clasificacionNoche($noche));
  const ultima = $derived($noche.resultados.at(-1) ?? null);
  const activos = $derived(enJuego($noche));
  const juegoActual = $derived($noche.pruebas[$noche.actual]);

  const caras = $derived(repartirCaras(grupo, $noche.equipos));
  const vista = $derived(crearVistaNoche($noche, caras, decorado));
  // Solo entre pruebas: durante una prueba, la pantalla grande es del juego
  $effect(() => {
    if (fase !== "prueba") publicar(vista);
  });
  onDestroy(() => publicar(null));
</script>

{#if fase === "prueba" && juegoActual}
  {#key $noche.resultados.length}
    {@render prueba(juegoActual, {
      equipos: activos.map((i) => $noche.equipos[i]!),
      terminar: ({ marcas, ganadores }) => motor.enviar({ tipo: "terminar", marcas, ganadores })
    })}
  {/key}
{:else}
  <section class="inicio noche" aria-labelledby="titulo-noche">
    <h1 class="inicio__titulo" id="titulo-noche">Noche de concurso</h1>

    {#if fase === "configuracion"}
      <form class="inicio__formulario" autocomplete="off" onsubmit={empezar}>
        <div class="campo">
          <span class="campo__nombre">Equipos</span>
          <Guardados {guardados} esElegido={(n) => nombres.some((x) => claveDe(x) === claveDe(n))} pulsar={elegirGuardado} />
          {#each { length: elegidos.cuantos } as _, i (i)}
            <input class="campo__entrada" maxlength="16" placeholder="Equipo {i + 1}" bind:value={elegidos.nombres[i]} />
          {/each}
          <div class="noche__fila">
            <button class="btn btn--menor" type="button" disabled={elegidos.cuantos <= MIN_EQUIPOS} onclick={() => elegidos.cuantos--}>−</button>
            <span>{contar(elegidos.cuantos, "equipo")}</span>
            <button class="btn btn--menor" type="button" disabled={elegidos.cuantos >= MAX_EQUIPOS} onclick={() => elegidos.cuantos++}>+</button>
          </div>
          {#if repetido}<p class="ia__error" role="alert">Hay dos equipos con el mismo nombre.</p>{/if}
        </div>

        <div class="campo">
          <span class="campo__nombre">Pruebas (de {MIN_PRUEBAS} a {MAX_PRUEBAS}, en este orden)</span>
          <ol class="noche__pruebas">
            {#each elegidos.pruebas as p, i (p)}
              <li>
                <span>{NOMBRES_PRUEBA[p as JuegoNoche]}{elegidos.finalDoble && i === elegidos.pruebas.length - 1 ? " · vale doble" : ""}</span>
                <button class="enlace" type="button" aria-label="Subir" disabled={i === 0} onclick={() => mover(i, -1)}>↑</button>
                <button class="enlace" type="button" aria-label="Bajar" disabled={i === elegidos.pruebas.length - 1} onclick={() => mover(i, 1)}>↓</button>
                <button class="enlace" type="button" onclick={() => alternarPrueba(p as JuegoNoche)}>Quitar</button>
              </li>
            {/each}
          </ol>
          <div class="noche__fila">
            {#each JUEGOS_NOCHE.filter((j) => !elegidos.pruebas.includes(j)) as j (j)}
              <button class="btn btn--menor" type="button" disabled={elegidos.pruebas.length >= MAX_PRUEBAS} onclick={() => alternarPrueba(j)}>
                + {NOMBRES_PRUEBA[j]}
              </button>
            {/each}
            <button class="btn btn--menor" type="button" onclick={sortear}>Sortear el orden</button>
          </div>
        </div>

        <label class="noche__opcion">
          <input type="checkbox" bind:checked={elegidos.finalDoble} /> La última prueba vale doble
        </label>
        <label class="noche__opcion">
          <input type="checkbox" bind:checked={elegidos.eliminacion} disabled={elegidos.cuantos < 3} /> Eliminación: el último se
          despide antes de la última prueba (con 3 o más equipos)
        </label>
        <p class="revisar__aviso">
          En cada prueba, el 1.º suma {PUNTOS_PUESTO[0]} puntos, el 2.º {PUNTOS_PUESTO[1]}, el 3.º {PUNTOS_PUESTO[2]} y el 4.º
          {PUNTOS_PUESTO[3]}. Cada prueba se prepara con sus ajustes de siempre.
        </p>
        <div class="noche__fila">
          <button class="btn btn--menor" type="button" onclick={volver}>Volver</button>
          <button class="btn btn--acierto" type="submit" disabled={repetido || !pruebasValidas}>Empezar la noche</button>
        </div>
      </form>
    {:else}
      {#if fase === "presentacion"}
        <p class="noche__titular">
          Prueba {$noche.actual + 1} de {$noche.pruebas.length}: <strong>{NOMBRES_PRUEBA[juegoActual!]}</strong>{esDoble(
            $noche,
            $noche.actual
          )
            ? " · ¡vale doble!"
            : ""}
        </p>
      {:else if fase === "recuento" && ultima}
        <p class="noche__titular">Recuento tras {NOMBRES_PRUEBA[ultima.juego]}{ultima.doble ? " (doble)" : ""}</p>
      {:else if fase === "fin"}
        <p class="noche__titular">
          {ganadoresNoche($noche).length > 1 ? "¡Empate! Ganan " : "¡Gana la noche "}<strong
            >{ganadoresNoche($noche).map((i) => $noche.equipos[i]).join(" y ")}</strong
          >!
        </p>
      {/if}

      <ol class="filas noche__tabla">
        {#each tabla as fila (fila.equipo)}
          <li class="fila fila--partida" data-origen={$noche.eliminados.includes(fila.equipo) ? "oculta" : "juego"}>
            <span class="fila__texto">
              <strong>{fila.puesto}.º {$noche.equipos[fila.equipo]}</strong>
              {#if fase === "recuento" && ultima}
                <span>
                  {ultima.puestos[fila.equipo] === null
                    ? "No ha jugado"
                    : `${ultima.puestos[fila.equipo]}.º en la prueba · +${ultima.ganados[fila.equipo]}`}
                  {$noche.eliminadoAhora === fila.equipo ? " · Eliminado" : ""}
                </span>
              {:else if $noche.eliminados.includes(fila.equipo)}
                <span>Eliminado</span>
              {/if}
            </span>
            <strong class="noche__puntos">{fila.puntos}</strong>
          </li>
        {/each}
      </ol>

      <div class="noche__fila">
        {#if fase === "presentacion"}
          <button class="btn btn--acierto" type="button" onclick={() => motor.enviar({ tipo: "jugar" })}>¡A jugar!</button>
        {:else if fase === "recuento"}
          <button class="btn btn--menor" type="button" onclick={() => motor.enviar({ tipo: "corregir" })}>Repetir la prueba</button>
          <button class="btn btn--acierto" type="button" onclick={() => motor.enviar({ tipo: "siguiente" })}>
            {$noche.actual + 1 >= $noche.pruebas.length ? "Ver el final" : "Siguiente prueba"}
          </button>
        {:else if fase === "fin"}
          <button class="btn btn--menor" type="button" onclick={() => motor.enviar({ tipo: "corregir" })}>Volver al recuento</button>
          <button class="btn btn--acierto" type="button" onclick={() => motor.enviar({ tipo: "volver" })}>Otra noche</button>
        {/if}
        {#if fase !== "fin"}
          <button class="btn btn--menor" type="button" onclick={() => motor.enviar({ tipo: "volver" })}>Abandonar la noche</button>
        {/if}
        <button class="btn btn--menor" type="button" onclick={volver}>Salir al menú</button>
      </div>
    {/if}
  </section>
{/if}
