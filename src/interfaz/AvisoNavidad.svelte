<script lang="ts">
  const { responder }: { responder: (ponerlo: boolean) => void } = $props();
</script>

<!-- No roba el foco: el menú se sigue usando con el teclado -->
<aside class="aviso-navidad" aria-labelledby="titulo-aviso">
  <p class="aviso-navidad__titulo" id="titulo-aviso">¡Ya es Navidad!</p>
  <p class="aviso-navidad__texto">¿Ponemos nieve y luces? Puedes quitarlas cuando quieras en Ajustes.</p>
  <div class="aviso-navidad__botones">
    <button class="btn btn--menor" type="button" onclick={() => responder(true)}>Sí, ponlas</button>
    <button class="btn btn--menor" type="button" onclick={() => responder(false)}>Ahora no</button>
  </div>
</aside>
