<script lang="ts">
  import { untrack } from "svelte";
  import { movimientoReducido } from "./movimiento";

  /** `fuerte` al celebrar: nieva mucho más. */
  const { fuerte }: { fuerte: boolean } = $props();

  const COPOS = 90;
  const COPOS_FUERTE = 320;
  const RADIO = 16;
  /** Después se calma, para que se pueda leer el repaso. */
  const DURA_FUERTE = 9;

  /** Un copo difuminado, dibujado una sola vez. */
  function crearCopo(): HTMLCanvasElement {
    const copo = document.createElement("canvas");
    copo.width = copo.height = RADIO * 2;
    const pincel = copo.getContext("2d")!;
    const luz = pincel.createRadialGradient(RADIO, RADIO, 0, RADIO, RADIO, RADIO);
    luz.addColorStop(0, "#fff");
    luz.addColorStop(0.35, "rgb(255 255 255 / 0.75)");
    luz.addColorStop(1, "rgb(255 255 255 / 0)");
    pincel.fillStyle = luz;
    pincel.fillRect(0, 0, RADIO * 2, RADIO * 2);
    return copo;
  }

  function nevar(lienzo: HTMLCanvasElement) {
    const pincel = lienzo.getContext("2d");
    if (!pincel) return;
    const copo = crearCopo();

    // Posiciones de 0 a 1, para que valgan al cambiar el tamaño de la ventana
    const copos = Array.from({ length: COPOS_FUERTE }, (_, i) => {
      const cerca = Math.random() ** 2;
      return {
        x: Math.random(),
        // Los de la nevada fuerte esperan arriba, así entran cayendo
        y: i < COPOS ? Math.random() : -Math.random() * 0.9,
        lado: 0.004 + cerca * 0.011,
        cae: 0.035 + cerca * 0.075,
        vaiven: Math.random() * Math.PI * 2,
        brillo: 0.3 + cerca * 0.4
      };
    });

    let nevando = 0;
    function pintar(segundos: number, t: number) {
      nevando = untrack(() => fuerte) ? nevando + segundos : 0;
      const arrecia = nevando > 0 && nevando < DURA_FUERTE;
      const { width: ancho, height: alto } = lienzo;
      pincel!.clearRect(0, 0, ancho, alto);
      copos.forEach((c, i) => {
        const extra = i >= COPOS;
        // Al terminar, los de más acaban de caer y ya no vuelven
        if (extra && !arrecia && c.y < 0) return;
        c.y += c.cae * segundos * (arrecia ? 1.5 : 1);
        if (c.y > 1.05) {
          c.y = extra && !arrecia ? -Math.random() * 0.9 - 0.05 : -0.05;
          c.x = Math.random();
        }
        const lado = c.lado * alto * 2;
        pincel!.globalAlpha = c.brillo;
        pincel!.drawImage(copo, (c.x + Math.sin(t * 0.5 + c.vaiven) * 0.012) * ancho - lado / 2, c.y * alto - lado / 2, lado, lado);
      });
    }

    function medir() {
      lienzo.width = innerWidth;
      lienzo.height = innerHeight;
      pintar(0, 0);
    }
    medir();
    addEventListener("resize", medir);

    let fotograma = 0;
    let antes: number | undefined;
    function seguir(ahora: number) {
      // Si la ventana ha estado parada, no da un salto
      pintar(Math.min(0.05, (ahora - (antes ?? ahora)) / 1000), ahora / 1000);
      antes = ahora;
      fotograma = requestAnimationFrame(seguir);
    }
    if (!movimientoReducido()) fotograma = requestAnimationFrame(seguir);

    return () => {
      cancelAnimationFrame(fotograma);
      removeEventListener("resize", medir);
    };
  }
</script>

<canvas class="nieve" {@attach nevar}></canvas>
