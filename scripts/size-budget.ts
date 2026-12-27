import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

function runtimeBundleBytes(entry: string): { bytes: Buffer; files: string[] } {
  const directory = entry.slice(0, entry.lastIndexOf("/"));
  const files = readdirSync(directory)
    .filter((name) => name.endsWith(".js") || name.endsWith(".svelte"))
    .sort((a, b) => {
      if (`${directory}/${a}` === entry) return -1;
      if (`${directory}/${b}` === entry) return 1;
      return a.localeCompare(b);
    })
    .map((name) => `${directory}/${name}`);
  return { bytes: Buffer.concat(files.map((file) => readFileSync(file))), files };
}

const BUDGETS = [
  { file: "dist/src/index.js", limit: 12 * 1024, label: "JS/Svelte", bundle: true },
  { file: "dist/src/styles.css", limit: 2 * 1024, label: "CSS", bundle: false },
  { file: "data/ru.json", limit: 55 * 1024, label: "данные ru", bundle: false },
  { file: "data/en.json", limit: 45 * 1024, label: "данные en", bundle: false },
] as const;

let failed = false;

for (const { file, limit, label, bundle } of BUDGETS) {
  let size: number;
  let details: string = file;
  try {
    if (bundle) {
      const built = runtimeBundleBytes(file);
      size = gzipSync(built.bytes).length;
      details = built.files.join(" + ");
    } else {
      size = gzipSync(readFileSync(file)).length;
    }
  } catch {
    console.error(`✗ ${label}: файл ${file} не найден — сначала собери проект`);
    failed = true;
    continue;
  }
  const ok = size <= limit;
  failed ||= !ok;
  console.log(
    `${ok ? "✓" : "✗"} ${label}: ${(size / 1024).toFixed(1)}KB gzip ` +
      `(бюджет ${(limit / 1024).toFixed(0)}KB) — ${details}`,
  );
}

if (failed) {
  console.error("\nБюджет размера превышен.");
  process.exit(1);
}
console.log("\nБюджет размера в порядке.");
