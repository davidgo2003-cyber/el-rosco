<script lang="ts">
  import { direccionConCodigo } from "../compartido/moviles";
  import type { VistaMecha } from "../compartido/minijuegos";
    import Avatar from "./Avatar.svelte";
  import { crearQR, trazoQR } from "./qr";

  interface Props {
    sala: NonNullable<VistaMecha["sala"]>;
    /** Solo en la ventana del presentador. */
    quitar?: (sitio: number) => void;
  }
  const { sala, quitar }: Props = $props();

  const trazo = $derived(trazoQR(crearQR(direccionConCodigo(sala.direccion, sala.codigo))));

  // Nunca más de dos filas
  const columnas = $derived(sala.plazas <= 4 ? sala.plazas : Math.ceil(sala.plazas / 2));
</script>

<div class="sala" data-muchos={sala.plazas > 8}>
  <div class="sala__entrada">
    <svg class="sala__qr" viewBox="-4 -4 37 37" role="img" aria-label="Código QR para entrar con el móvil">
      <rect x="-4" y="-4" width="37" height="37" rx="2" />
      <path d={trazo} />
    </svg>
    <div class="sala__pasos">
      <p>Con el wifi de casa, apunta con la cámara o abre en el navegador</p>
      <p class="sala__direccion">{sala.direccion.replace("http://", "")}</p>
      <p>y escribe el código</p>
      <p class="sala__codigo">{sala.codigo}</p>
    </div>
  </div>

  <ul class="sala__jugadores" style:--columnas={columnas} aria-label="Jugadores en la sala" aria-live="polite">
    {#each { length: sala.plazas }, i (i)}
      {@const jugador = sala.jugadores[i]}
      {#if jugador}
        <li class="sala__ficha" data-conectado={jugador.conectado}>
          {#key jugador.saludos}
            <span class="sala__nombre" class:sala__nombre--saluda={jugador.saludos > 0}>
              {#if jugador.cara}<Avatar cara={jugador.cara} />{/if}<span>{jugador.nombre}</span>
            </span>
          {/key}
          {#if !jugador.conectado}<span class="sala__estado">sin conexión</span>{/if}
          {#if quitar}
            <button type="button" aria-label="Quitar a {jugador.nombre}" onclick={() => quitar(i)}>×</button>
          {/if}
        </li>
      {:else}
        <li class="sala__ficha sala__ficha--libre" aria-hidden="true"></li>
      {/if}
    {/each}
  </ul>
</div>
