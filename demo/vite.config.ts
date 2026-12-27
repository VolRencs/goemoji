import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, type UserConfig } from "vite";

const config: UserConfig = defineConfig({
  root: Bun.fileURLToPath(new URL(".", import.meta.url)),
  plugins: [
    svelte({
      configFile: Bun.fileURLToPath(new URL("../svelte.config.js", import.meta.url)),
    }),
  ],
  server: { port: 5199 },
  resolve: {
    alias: {
      goemoji: Bun.fileURLToPath(new URL("../src/index.ts", import.meta.url)),
    },
  },
});

export default config;
