import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, type UserConfig } from "vite";

const config: UserConfig = defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [
    svelte({
      configFile: fileURLToPath(new URL("../svelte.config.js", import.meta.url)),
    }),
  ],
  server: { port: 5199 },
  resolve: {
    alias: {
      goemoji: fileURLToPath(new URL("../src/index.ts", import.meta.url)),
    },
  },
});

export default config;
