import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

const ruta = (relativa: string) => fileURLToPath(new URL(relativa, import.meta.url));

export default defineConfig({
  root: ruta("./src"),
  base: "./",
  cacheDir: ruta("./node_modules/.vite"),
  plugins: [svelte({ configFile: false })],
  build: {
    outDir: ruta("./compilado"),
    emptyOutDir: true,
    // electron/moviles.js lo usa para servir solo los archivos del móvil
    manifest: "manifest.json",
    // Páginas separadas: la del concursante y la del móvil no cargan el banco de preguntas
    rolldownOptions: {
      input: [ruta("./src/index.html"), ruta("./src/concursante.html"), ruta("./src/movil.html")]
    },
    // La CSP no admite fuentes incrustadas como data:
    assetsInlineLimit: 0
  },
  test: {
    environment: "node",
    include: ["**/*.test.ts"]
  }
});
