import { expect, it } from "vitest";
import { corregir, crearQR, MAX_QR } from "./qr";

it("la corrección de errores coincide con el ejemplo conocido de «HELLO WORLD»", () => {
  const datos = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
  expect(corregir(datos, 10)).toEqual([196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

it("tiene las tres esquinas y las líneas de puntos en su sitio", () => {
  const qr = crearQR("http://192.168.1.20:8765/#1234");
  const fila = (y: number, desde: number) => qr[y]!.slice(desde, desde + 7).map(Number).join("");
  for (const [x, y] of [[0, 0], [22, 0], [0, 22]] as const) {
    expect([0, 1, 2, 6].map((i) => fila(y + i, x))).toEqual(["1111111", "1000001", "1011101", "1111111"]);
  }
  expect(qr[6]!.slice(8, 21).map(Number).join("")).toBe("1010101010101");
  expect(qr).toHaveLength(29);
});

it("rechaza un texto que no cabe", () => {
  expect(() => crearQR("a".repeat(MAX_QR))).not.toThrow();
  expect(() => crearQR("a".repeat(MAX_QR + 1))).toThrow();
});
