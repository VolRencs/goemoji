import { defineConfig, type UserConfig } from "tsdown";

const lint = Boolean(process.env.LINT_PACKAGE);

const config: UserConfig = defineConfig({
  entry: {
    index: "src/index.ts",
    discord: "src/discord.ts",
    styles: "src/styles.css",
  },
  format: "esm",
  target: "es2022",
  platform: "browser",
  dts: { generator: "oxc" },
  minify: true,
  sourcemap: true,
  clean: true,
  css: { fileName: "styles.css", minify: true },
  publint: lint,
  attw: lint ? { profile: "esm-only", excludeEntrypoints: ["./styles.css"] } : false,
});

export default config;
