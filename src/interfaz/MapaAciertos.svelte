<script lang="ts">
  import { porcentaje, valorDe, type Cuenta, type Grupo } from "../datos/estadisticas";
  import type { Puesto } from "../datos/formaciones";
  import { LETRAS } from "../datos/letras";
  import type { Juego } from "../datos/puntuaciones";
  import { ALTO, ANCHO, FRANJAS, LINEAS, proyectar } from "./perspectiva";
  import { conMayuscula } from "./texto";

  /** El rosco o el campo, con el porcentaje de aciertos de cada letra o puesto. */
  const { juego, grupos }: { juego: Juego; grupos: ReadonlyMap<Grupo, Cuenta> } = $props();

  /** Un sitio por puesto: vale para todas las formaciones. */
  const SITIOS: [Puesto, string, number, number][] = [
    ["portero", "Portería", 0, 0.07],
    ["lateral izquierdo", "Lateral izq.", -0.74, 0.24],
    ["central", "Centrales", 0, 0.24],
    ["lateral derecho", "Lateral der.", 0.74, 0.24],
    ["medio", "Medios", 0, 0.5],
    ["extremo izquierdo", "Extremo izq.", -0.8, 0.6],
    ["extremo derecho", "Extremo der.", 0.8, 0.6],
    ["delantero", "Delantera", 0, 0.9]
  ];

  const puntos = $derived(
    juego === "rosco"
      ? LETRAS.map((letra, i) => {
          const a = (i / LETRAS.length) * 2 * Math.PI;
          return { grupo: letra as Grupo, nombre: letra as string, x: 50 + 44 * Math.sin(a), y: 50 - 44 * Math.cos(a) };
        })
      : SITIOS.map(([grupo, nombre, x, y]) => {
          const p = proyectar(x, y);
          return { grupo: grupo as Grupo, nombre, x: (p.x / ANCHO) * 100, y: (p.y / ALTO) * 100 };
        })
  );
  const detalle = (nombre: string, cuenta: Cuenta | undefined) =>
    cuenta ? `${conMayuscula(nombre)}: ${cuenta.bien} de ${cuenta.bien + cuenta.mal}` : `${conMayuscula(nombre)}: sin respuestas`;
</script>

<div class="mapa" data-juego={juego}>
  {#if juego === "futbol"}
    <svg class="mapa__campo" viewBox="0 0 {ANCHO} {ALTO}" aria-hidden="true">
      <path class="cancha__cesped" d={LINEAS[0]} />
      {#each FRANJAS as franja (franja)}<path class="cancha__franja" d={franja} />{/each}
      {#each LINEAS as linea (linea)}<path class="cancha__linea" d={linea} />{/each}
    </svg>
  {/if}
  <ul class="mapa__lista">
    {#each puntos as { grupo, nombre, x, y } (grupo)}
      {@const cuenta = grupos.get(grupo)}
      <li
        class="mapa__punto"
        data-valor={cuenta ? valorDe(cuenta) : "nada"}
        title={detalle(nombre, cuenta)}
        style:left="{x}%"
        style:top="{y}%"
      >
        <span class="visually-hidden">{detalle(nombre, cuenta)}</span>
        <span class="mapa__nombre" aria-hidden="true">{nombre}</span>
        <span class="mapa__valor" aria-hidden="true">{cuenta ? `${porcentaje(cuenta)} %` : "–"}</span>
      </li>
    {/each}
  </ul>
</div>
