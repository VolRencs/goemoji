import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { createServer } from "vite";
import {
  customEmojiUrl,
  normalizeEmojiText,
  parseCustomEmoji,
  sameEmojiValue,
  stripVariationSelectors,
  toDiscordEmoji,
  toDiscordReaction,
} from "../dist/src/discord.js";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const virtualEntry = "\0virtual:goemoji-smoke";

const server = await createServer({
  root,
  configFile: false,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true },
  plugins: [
    {
      name: "goemoji-smoke-entry",
      resolveId(id) {
        if (id === "virtual:goemoji-smoke") return virtualEntry;
      },
      load(id) {
        if (id === virtualEntry) {
          return [
            'export { render } from "svelte/server";',
            'export * from "/dist/src/index.js";',
            'export { default as HookProbe } from "/test/HookProbe.svelte";',
          ].join("\n");
        }
      },
    },
    svelte({
      configFile: path.join(root, "svelte.config.js"),
    }),
  ],
  resolve: {
    conditions: ["svelte"],
    alias: {
      goemoji: path.join(root, "dist/src/index.js"),
    },
  },
});

let output;
try {
  const mod = await server.ssrLoadModule("virtual:goemoji-smoke");
  const { EmojiPicker, HookProbe, parseEmojiData, render } = mod;

  const serverEmojis = [
    { id: "42", name: "blob", animated: true },
    { id: "43", name: "party_parrot", animated: false },
  ];

  const tiny = {
    locale: "ru",
    categories: [{ key: "smileys-emotion", label: "Смайлики" }],
    emojis: [
      { value: "😀", label: "улыбается", tags: "улыбка", category: 0 },
      { value: "👋", label: "машет рукой", tags: "привет", category: 0 },
    ],
  };

  const tinyHtml = render(EmojiPicker, {
    props: {
      data: tiny,
      serverEmojis,
      columns: 9,
      locale: "ru",
      recentKey: "goplay:emoji-recent",
      onEscape: () => {},
      onSelect: () => {},
    },
  }).body;
  for (const fragment of [
    "ge-root",
    "ge-search",
    "ge-tabs",
    "ge-list",
    "ge-sizer",
    "ge-header",
    "Смайлики",
    "Сервер",
    "Поиск эмодзи",
    'aria-label="улыбается"',
    customEmojiUrl("42", true),
    "😀",
    "👋",
    "--ge-columns: 9",
  ]) {
    assert.ok(tinyHtml.includes(fragment), `в разметке нет «${fragment}»`);
  }

  assert.ok(
    tinyHtml.indexOf("Сервер") < tinyHtml.indexOf("Смайлики"),
    "секция и вкладка «Сервер» должны идти перед юникод-категориями",
  );

  const data = parseEmojiData(JSON.parse(readFileSync("data/ru.json", "utf8")));
  assert.ok(data.emojis.length > 1900, `эмодзи: ${data.emojis.length}`);
  const html = render(EmojiPicker, {
    props: { data, serverEmojis, locale: "ru", onSelect: () => {} },
  }).body;
  assert.ok(html.length > 5000, `подозрительно короткая разметка: ${html.length} символов`);
  assert.ok(html.includes("Смайлики и эмоции"));
  assert.ok(html.includes('role="listbox"'));

  const hookHtml = render(HookProbe, { props: {} }).body;
  assert.ok(hookHtml.includes("<span>true</span>"), `неожиданный SSR-вывод useEmojiData: ${hookHtml}`);

  assert.equal(parseCustomEmoji("<a:blob:42>")?.animated, true);
  assert.equal(stripVariationSelectors("❤️"), "❤");
  assert.equal(normalizeEmojiText("❤️"), "❤");
  assert.equal(sameEmojiValue("<a:blob:42>", "blob", "blob:42"), true);
  assert.equal(sameEmojiValue("❤️", "❤", "❤"), true);
  assert.deepEqual(toDiscordEmoji("<a:blob:42>"), { id: "42", name: "blob", animated: true });
  assert.equal(toDiscordReaction("<:blob:42>"), "blob:42");

  const indexBundle = readFileSync("dist/src/index.js", "utf8");
  assert.ok(indexBundle.includes('from "./EmojiPicker.svelte"'), "в dist/src/index.js нет компонента");
  const discordBundle = readFileSync("dist/src/discord.js", "utf8");
  for (const forbidden of ["react", "svelte"]) {
    assert.ok(!discordBundle.includes(forbidden), `в goemoji/discord попал ${forbidden}`);
  }

  output = { tinyHtml, html };
} finally {
  await server.close();
}

console.log(
  `smoke: малый рендер ${(output.tinyHtml.length / 1024).toFixed(1)}KB, полный ${(output.html.length / 1024).toFixed(0)}KB — ок`,
);
