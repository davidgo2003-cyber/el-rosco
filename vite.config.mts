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
    // Dos páginas separadas: la del concursante no carga el banco de preguntas
    rolldownOptions: {
      input: [ruta("./src/index.html"), ruta("./src/concursante.html")]
    },
    // La CSP no admite fuentes incrustadas como data:
    assetsInlineLimit: 0
  },
  test: {
    environment: "node",
    include: ["**/*.test.ts"]
  }
});
