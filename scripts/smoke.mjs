import { expect } from "bun:test";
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

const root = import.meta.dir.slice(0, import.meta.dir.lastIndexOf("/"));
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
      configFile: `${root}/svelte.config.js`,
    }),
  ],
  resolve: {
    conditions: ["svelte"],
    alias: {
      goemoji: `${root}/dist/src/index.js`,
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
    expect(tinyHtml.includes(fragment), `в разметке нет «${fragment}»`).toBe(true);
  }

  expect(
    tinyHtml.indexOf("Сервер") < tinyHtml.indexOf("Смайлики"),
    "секция и вкладка «Сервер» должны идти перед юникод-категориями",
  ).toBe(true);

  const data = parseEmojiData(await Bun.file(`${root}/data/ru.json`).json());
  expect(data.emojis.length, `эмодзи: ${data.emojis.length}`).toBeGreaterThan(1900);
  const html = render(EmojiPicker, {
    props: { data, serverEmojis, locale: "ru", onSelect: () => {} },
  }).body;
  expect(html.length, `подозрительно короткая разметка: ${html.length} символов`).toBeGreaterThan(
    5000,
  );
  expect(html).toContain("Смайлики и эмоции");
  expect(html).toContain('role="listbox"');

  const hookHtml = render(HookProbe, { props: {} }).body;
  expect(hookHtml, `неожиданный SSR-вывод useEmojiData: ${hookHtml}`).toContain(
    "<span>true</span>",
  );

  expect(parseCustomEmoji("<a:blob:42>")?.animated).toBe(true);
  expect(stripVariationSelectors("❤️")).toBe("❤");
  expect(normalizeEmojiText("❤️")).toBe("❤");
  expect(sameEmojiValue("<a:blob:42>", "blob", "blob:42")).toBe(true);
  expect(sameEmojiValue("❤️", "❤", "❤")).toBe(true);
  expect(toDiscordEmoji("<a:blob:42>")).toEqual({ id: "42", name: "blob", animated: true });
  expect(toDiscordReaction("<:blob:42>")).toBe("blob:42");

  const indexBundle = await Bun.file(`${root}/dist/src/index.js`).text();
  expect(indexBundle).toContain('from "./EmojiPicker.svelte"');
  const discordBundle = await Bun.file(`${root}/dist/src/discord.js`).text();
  for (const forbidden of ["react", "svelte"]) {
    expect(discordBundle.includes(forbidden), `в goemoji/discord попал ${forbidden}`).toBe(false);
  }

  output = { tinyHtml, html };
} finally {
  await server.close();
}

console.log(
  `smoke: малый рендер ${(output.tinyHtml.length / 1024).toFixed(1)}KB, полный ${(output.html.length / 1024).toFixed(0)}KB — ок`,
);
