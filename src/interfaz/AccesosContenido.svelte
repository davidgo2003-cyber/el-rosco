<script lang="ts">
  /** Bajo la temática de cada juego: editar sus preguntas o temas, o crearlos con IA. */
  interface Props {
    editar: () => void;
    crearConIA: () => void;
    /** Qué se edita: «tus preguntas», «tus temas»... */
    que?: string;
  }
  const { editar, crearConIA, que = "tus preguntas" }: Props = $props();
</script>

<p class="accesos">
  <button class="enlace" type="button" onclick={editar}>Editar {que}</button>
  <span aria-hidden="true">·</span>
  <button class="enlace" type="button" onclick={crearConIA}>Crear con IA</button>
</p>
