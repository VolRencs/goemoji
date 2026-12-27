async function runtimeBundleFiles(entry: string): Promise<string[]> {
  if (!(await Bun.file(entry).exists())) throw new Error(`нет файла ${entry}`);
  const directory = entry.slice(0, entry.lastIndexOf("/"));
  const names = await Array.fromAsync(
    new Bun.Glob("*.{js,svelte}").scan({ cwd: directory, onlyFiles: true }),
  );
  names.sort((a, b) => {
    if (`${directory}/${a}` === entry) return -1;
    if (`${directory}/${b}` === entry) return 1;
    return a.localeCompare(b);
  });
  return names.map((name) => `${directory}/${name}`);
}

async function concatFiles(files: string[]): Promise<Uint8Array<ArrayBuffer>> {
  const chunks = await Promise.all(files.map((file) => Bun.file(file).bytes()));
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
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
      const files = await runtimeBundleFiles(file);
      const bytes = await concatFiles(files);
      size = Bun.gzipSync(bytes).length;
      details = files.join(" + ");
    } else {
      if (!(await Bun.file(file).exists())) throw new Error(`нет файла ${file}`);
      size = Bun.gzipSync(await Bun.file(file).bytes()).length;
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
