import { expect, it } from "vitest";
import texto from "../../package.json?raw";

it("el nombre interno no cambia: de él depende la carpeta de datos del usuario", () => {
  const paquete = JSON.parse(texto);
  expect(paquete.name).toBe("el-rosco");
  expect(paquete.productName).toBeUndefined();
  // Con otro, el instalador no actualizaría la versión anterior
  expect(paquete.build.appId).toBe("com.davidgo2003.elrosco");
});
