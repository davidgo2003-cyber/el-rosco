/*
 * Código QR para abrir una dirección corta con el móvil.
 * Siempre es de versión 3 (29 × 29) y corrección L, que admite hasta 53 letras: de sobra para una dirección de casa.
 */
const LADO = 29;
const DATOS = 55;
const CORRECCION = 15;
export const MAX_QR = 53;

/** Producto en el campo GF(256) que usan los QR. */
function multiplicar(a: number, b: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((b >>> i) & 1) * a;
  }
  return z;
}

/** Bytes de corrección Reed-Solomon. */
export function corregir(datos: readonly number[], cuantos: number): number[] {
  const divisor = Array.from({ length: cuantos }, (_, i): number => (i === cuantos - 1 ? 1 : 0));
  let raiz = 1;
  for (let i = 0; i < cuantos; i++) {
    for (let j = 0; j < cuantos; j++) divisor[j] = multiplicar(divisor[j]!, raiz) ^ (divisor[j + 1] ?? 0);
    raiz = multiplicar(raiz, 2);
  }
  const resto = Array.from({ length: cuantos }, () => 0);
  for (const dato of datos) {
    const factor = dato ^ resto.shift()!;
    resto.push(0);
    divisor.forEach((d, i) => (resto[i]! ^= multiplicar(d, factor)));
  }
  return resto;
}

function codificar(texto: string): number[] {
  const letras = [...new TextEncoder().encode(texto)];
  if (letras.length > MAX_QR) throw new Error("El texto no cabe en el QR");
  // Modo "bytes" (0100), la longitud y el texto, medio byte desplazado
  const medios = [4, letras.length >> 4, letras.length & 15, ...letras.flatMap((l) => [l >> 4, l & 15]), 0];
  const datos: number[] = [];
  for (let i = 0; i < medios.length; i += 2) datos.push((medios[i]! << 4) | medios[i + 1]!);
  for (let relleno = 0xec; datos.length < DATOS; relleno ^= 0xec ^ 0x11) datos.push(relleno);
  return [...datos, ...corregir(datos, CORRECCION)];
}

/** Devuelve las filas del QR: true es un cuadro oscuro. */
export function crearQR(texto: string): boolean[][] {
  const cuadros = Array.from({ length: LADO }, () => Array.from({ length: LADO }, () => false));
  const fijos = cuadros.map((fila) => fila.map(() => false));
  const poner = (x: number, y: number, oscuro: boolean) => {
    if (x < 0 || y < 0 || x >= LADO || y >= LADO) return;
    cuadros[y]![x] = oscuro;
    fijos[y]![x] = true;
  };

  for (let i = 0; i < LADO; i++) {
    poner(6, i, i % 2 === 0);
    poner(i, 6, i % 2 === 0);
  }
  // Las tres esquinas y la marca de alineación
  const marca = (cx: number, cy: number, radio: number, claro: number) => {
    for (let dy = -radio; dy <= radio; dy++) {
      for (let dx = -radio; dx <= radio; dx++) {
        const distancia = Math.max(Math.abs(dx), Math.abs(dy));
        poner(cx + dx, cy + dy, distancia !== claro && distancia !== 4);
      }
    }
  };
  for (const [x, y] of [[3, 3], [LADO - 4, 3], [3, LADO - 4]] as const) marca(x, y, 4, 2);
  marca(22, 22, 2, 1);

  // Formato: corrección L y máscara 0
  const formato = 0b111011111000100;
  const bit = (i: number) => ((formato >>> i) & 1) === 1;
  for (let i = 0; i < 6; i++) poner(8, i, bit(i));
  poner(8, 7, bit(6));
  poner(8, 8, bit(7));
  poner(7, 8, bit(8));
  for (let i = 9; i < 15; i++) poner(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) poner(LADO - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) poner(8, LADO - 15 + i, bit(i));
  poner(8, LADO - 8, true);

  // Los datos suben y bajan en columnas de dos, de derecha a izquierda
  const bytes = codificar(texto);
  let i = 0;
  for (let derecha = LADO - 1; derecha >= 1; derecha -= 2) {
    if (derecha === 6) derecha = 5;
    const sube = ((derecha + 1) & 2) === 0;
    for (let paso = 0; paso < LADO; paso++) {
      const y = sube ? LADO - 1 - paso : paso;
      for (const x of [derecha, derecha - 1]) {
        if (fijos[y]![x]) continue;
        const dato = (((bytes[i >> 3] ?? 0) >>> (7 - (i & 7))) & 1) === 1;
        cuadros[y]![x] = dato !== ((x + y) % 2 === 0);
        i++;
      }
    }
  }
  return cuadros;
}

/** El QR como trazo de SVG, con un cuadro por unidad. */
export const trazoQR = (cuadros: readonly (readonly boolean[])[]) =>
  cuadros.flatMap((fila, y) => fila.flatMap((oscuro, x) => (oscuro ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
