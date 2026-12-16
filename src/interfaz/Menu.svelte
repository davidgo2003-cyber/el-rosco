<script lang="ts">
  import { onDestroy, tick } from "svelte";
  import { LETRAS, type Letra } from "../datos/letras";
  import { girarHasta, moverConTecla, OPCIONES, opcionesDe, PASO, type Destino, type Nivel } from "./menus";
  import { movimientoReducido } from "./movimiento";
  import type { Efecto } from "./sonidos";

  interface Props {
    /** "entrada" lo deja fuera de plano, a la izquierda; "oculto" lo funde. */
    estado: Nivel | "entrada" | "oculto";
    /** Si se ofrecen los juegos de Navidad. */
    esNavidad: boolean;
    elegir: (destino: Destino) => void;
    sonar: (efecto: Efecto) => void;
  }
  const { estado, esNavidad, elegir, sonar }: Props = $props();

  const ESPERA = 850;

  const activo = $derived(estado !== "entrada" && estado !== "oculto");
  // Al ocultarse conserva el último nivel, para fundirse sin dar un salto
  let nivel = $state<Nivel>("menu");
  // Se guarda la letra, porque el menú puede ganar o perder una opción
  const letras = $state<Record<Nivel, Letra>>({
    menu: OPCIONES.menu[0]!.letra,
    modos: OPCIONES.modos[0]!.letra,
    futbol: OPCIONES.futbol[0]!.letra
  });
  let giro = $state(0);

  $effect.pre(() => {
    if (estado !== "entrada" && estado !== "oculto") nivel = estado;
  });

  // La lista sigue ahí, oculta, en los demás niveles
  const enMenu = $derived(opcionesDe("menu", esNavidad));
  const opciones = $derived(opcionesDe(nivel, esNavidad));
  const elegida = $derived(Math.max(0, opciones.findIndex((o) => o.letra === letras[nivel])));
  const opcion = $derived(opciones[elegida]!);
  const deLetra = $derived(new Map(opciones.map((o, i) => [o.letra, i])));

  $effect.pre(() => {
    giro = girarHasta(giro, nivel, opcion.letra);
  });

  // La opción elegida tiene siempre el foco: Intro y el lector de pantalla van con ella
  let lista: HTMLElement;
  let rosco: HTMLElement;
  $effect(() => {
    void elegida;
    if (!activo) return;
    const caja = nivel === "menu" ? lista : rosco;
    void tick().then(() => caja.querySelector<HTMLElement>("button[tabindex='0']")?.focus());
  });

  let espera: ReturnType<typeof setTimeout> | undefined;
  function cancelarEspera() {
    clearTimeout(espera);
    espera = undefined;
  }
  onDestroy(cancelarEspera);
  // Si se vuelve atrás mientras gira, ya no debe entrar
  $effect(() => {
    void estado;
    cancelarEspera();
  });

  function mover(n: number) {
    if (!activo || espera || n === elegida || !opciones[n]) return;
    letras[nivel] = opciones[n].letra;
    sonar({ tipo: "mover" });
  }

  function entrar(destino: Destino) {
    sonar({ tipo: "entrar" });
    elegir(destino);
  }

  /** Con un clic basta: si no era la elegida, primero la trae al frente. */
  function pulsar(n: number) {
    const pulsada = opciones[n];
    if (!activo || espera || !pulsada) return;
    if (n === elegida) return entrar(pulsada.va);
    mover(n);
    espera = setTimeout(
      () => {
        espera = undefined;
        entrar(pulsada.va);
      },
      movimientoReducido() ? 0 : ESPERA
    );
  }

  function alPulsarTecla(evento: KeyboardEvent) {
    if (!activo || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    // Mantener Intro pulsado no debe atravesar varios menús
    if (evento.repeat && (evento.key === "Enter" || evento.key === " ")) return evento.preventDefault();

    const destino = moverConTecla(evento.key, elegida, opciones.length);
    if (destino !== null) {
      evento.preventDefault();
      return mover(destino);
    }
    if (evento.key === "Enter" && evento.target === document.body) return pulsar(elegida);
    const n = opciones.findIndex((o) => o.letra === evento.key.toUpperCase());
    if (n >= 0) {
      // Si la tecla abre un formulario, la letra no debe acabar escrita en él
      evento.preventDefault();
      pulsar(n);
    }
  }

  let ultimaRueda = 0;
  function alGirarRueda(evento: WheelEvent) {
    if (!activo || Math.abs(evento.deltaY) < 8 || evento.timeStamp - ultimaRueda < 220) return;
    ultimaRueda = evento.timeStamp;
    mover((elegida + Math.sign(evento.deltaY) + opciones.length) % opciones.length);
  }

  // La cámara sigue un poco al ratón
  let raton = $state.raw({ x: 0, y: 0 });
  function alMoverRaton(evento: PointerEvent) {
    if (!activo || movimientoReducido()) return;
    raton = { x: (evento.clientX / innerWidth) * 2 - 1, y: (evento.clientY / innerHeight) * 2 - 1 };
  }
</script>

<svelte:window onkeydown={alPulsarTecla} onwheel={alGirarRueda} onpointermove={alMoverRaton} />

<section
  class="menu"
  data-estado={estado}
  data-nivel={nivel === "menu" ? "menu" : "modos"}
  inert={!activo}
  aria-label={nivel === "menu" ? "Menú principal" : nivel === "futbol" ? "Modo de fútbol" : "Modo del rosco"}
  style:--menu-color={opcion.color}
  style:--menu-giro="{giro}deg"
  style:--menu-x={raton.x}
  style:--menu-y={raton.y}
>
  <div class="menu__luz"></div>

  <div class="menu__camara">
    <!-- En el menú principal, el teclado y el lector usan la lista -->
    <div class="menu__rosco" bind:this={rosco} aria-hidden={nivel === "menu"}>
      {#each LETRAS as letra, i (letra)}
        {@const n = deLetra.get(letra)}
        {@const suya = n === undefined ? undefined : opciones[n]}
        <div
          class="menu__casilla"
          data-opcion={suya !== undefined}
          data-actual={suya === opcion}
          style:--a="{i * PASO}deg"
          style:--suyo={suya?.color}
        >
          <button
            class="menu__disco"
            type="button"
            disabled={!suya}
            tabindex={nivel !== "menu" && suya === opcion ? 0 : -1}
            aria-label={suya && `${suya.nombre}: ${suya.detalle}`}
            aria-hidden={!suya}
            onclick={() => n !== undefined && pulsar(n)}
          >
            {letra}
          </button>
          <span class="menu__rotulo" aria-hidden="true">{suya?.nombre ?? ""}</span>
        </div>
      {/each}
      <div class="menu__centro" aria-hidden="true">
        <p class="menu__titulo">{opcion.nombre}</p>
        <p class="menu__detalle">{opcion.detalle}</p>
      </div>
    </div>
  </div>

  <ul class="menu__lista" bind:this={lista} inert={nivel !== "menu"}>
    {#each enMenu as entrada, i (entrada.letra)}
      <li style:--n={i}>
        <button
          class="menu__entrada"
          type="button"
          data-actual={entrada.letra === letras.menu}
          tabindex={entrada.letra === letras.menu ? 0 : -1}
          onclick={() => pulsar(i)}
        >
          {entrada.nombre}
          <span class="menu__explica"><span>{entrada.detalle}</span></span>
        </button>
      </li>
    {/each}
  </ul>

  <p class="menu__ayuda">
    Flechas para moverte, Intro para entrar{nivel !== "menu" ? ", Esc para volver" : ""}
  </p>
</section>
