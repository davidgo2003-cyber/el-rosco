<script lang="ts">
  import type { Decorado } from "../compartido/vista";
  import { movimientoReducido } from "./movimiento";

  interface Props {
    piezas: number;
    decorado: Decorado;
  }
  const { piezas, decorado }: Props = $props();

  const COLORES = ["#ffc53a", "#22c35f", "#62e0ff", "#4a86ff", "#ee3048", "#f3f7ff"];
  const COLORES_NAVIDAD = ["#ffd27a", "#fff8ec", "#8e2a48", "#e9b44c", "#fff8ec", "#c9d8f5"];
  const GRAVEDAD = 620;

  const azar = (minimo: number, maximo: number) => minimo + Math.random() * (maximo - minimo);

  function lanzar(lienzo: HTMLCanvasElement) {
    const pincel = lienzo.getContext("2d");
    if (!pincel || piezas === 0 || movimientoReducido()) return;

    const colores = decorado === "navidad" ? COLORES_NAVIDAD : COLORES;
    const { innerWidth: ancho, innerHeight: alto, devicePixelRatio: escala } = window;
    lienzo.width = ancho * escala;
    lienzo.height = alto * escala;
    pincel.scale(escala, escala);

    // Dos cañones en las esquinas de abajo, en varias salvas
    const papeles = Array.from({ length: piezas }, (_, i) => {
      const izquierda = i % 2 === 0;
      const fuerza = azar(0.75, 1.25) * Math.sqrt(alto * GRAVEDAD);
      return {
        x: izquierda ? 0 : ancho,
        y: alto,
        vx: (izquierda ? 1 : -1) * azar(0.08, 0.75) * ancho * 0.6,
        vy: -fuerza * 1.15,
        sale: Math.floor(i / 60) * 0.35 + azar(0, 0.25),
        lado: azar(7, 13) * (alto / 820),
        giro: azar(0, Math.PI * 2),
        velocidadGiro: azar(-7, 7),
        color: colores[i % colores.length]!
      };
    });

    let fotograma = 0;
    let comienzo: number | undefined;

    function dibujar(ahora: number) {
      comienzo ??= ahora;
      const t = (ahora - comienzo) / 1000;
      pincel!.clearRect(0, 0, ancho, alto);
      let quedan = false;

      for (const p of papeles) {
        const vuelo = t - p.sale;
        if (vuelo < 0) {
          quedan = true;
          continue;
        }
        const y = p.y + p.vy * vuelo + (GRAVEDAD * vuelo * vuelo) / 2;
        if (y > alto + 20 && vuelo > 0.5) continue;
        quedan = true;

        pincel!.save();
        pincel!.translate(p.x + p.vx * vuelo, y);
        pincel!.rotate(p.giro + p.velocidadGiro * vuelo);
        // Al estrecharse parece que el papel da vueltas en el aire
        pincel!.scale(1, Math.cos(p.giro + p.velocidadGiro * 1.4 * vuelo));
        pincel!.fillStyle = p.color;
        pincel!.fillRect(-p.lado / 2, -p.lado * 0.3, p.lado, p.lado * 0.6);
        pincel!.restore();
      }
      if (quedan) fotograma = requestAnimationFrame(dibujar);
    }

    fotograma = requestAnimationFrame(dibujar);
    return () => cancelAnimationFrame(fotograma);
  }
</script>

<canvas class="confeti" aria-hidden="true" {@attach lanzar}></canvas>
