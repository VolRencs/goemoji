import { $ } from "bun";

const declarations = await Array.fromAsync(
  new Bun.Glob("**/*").scan({ cwd: "types", onlyFiles: true }),
);

await $`rm -rf dist`.quiet();
for (const file of declarations) {
  await Bun.write(`dist/types/${file}`, Bun.file(`types/${file}`));
}
await $`bun --bun svelte-package --input src --output dist --no-types --preserve-output`;
