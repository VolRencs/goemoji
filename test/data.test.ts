import { describe, expect, it } from "bun:test";
import { parseEmojiData, serverEmojiToEmoji } from "../src/data.ts";

const minimal = {
  v: 1,
  locale: "ru",
  categories: [{ key: "smileys-emotion", label: "Смайлики" }],
  emojis: [["😀", "улыбается", "улыбка смех", 0]],
};

describe("parseEmojiData", () => {
  it("разбирает корректные данные", () => {
    const data = parseEmojiData(minimal);
    expect(data.locale).toBe("ru");
    expect(data.categories.length).toBe(1);
    expect(data.emojis[0]).toEqual({
      value: "😀",
      label: "улыбается",
      tags: "улыбка смех",
      category: 0,
    });
  });

  it("подставляет локаль по умолчанию", () => {
    const { locale: _locale, ...rest } = minimal;
    expect(parseEmojiData(rest).locale).toBe("en");
  });

  it("разворачивает namespace JSON-модуля", () => {
    expect(parseEmojiData({ default: minimal })).toEqual(parseEmojiData(minimal));
  });

  it("ругается на чужие данные", () => {
    expect(() => parseEmojiData(null)).toThrow(/v: 1/);
    expect(() => parseEmojiData({ v: 2 })).toThrow(/v: 1/);
    expect(() => parseEmojiData({ v: 1, categories: [], emojis: {} })).toThrow(/categories/);
    expect(() => parseEmojiData({ v: 1, categories: [{}], emojis: [] })).toThrow(/категория/);
    expect(() =>
      parseEmojiData({ v: 1, categories: minimal.categories, emojis: [["😀"]] }),
    ).toThrow(/повреждён/);
    expect(() =>
      parseEmojiData({
        v: 1,
        categories: minimal.categories,
        emojis: [["", "улыбается", "", 0]],
      }),
    ).toThrow(/пустой/);
    expect(() =>
      parseEmojiData({
        v: 1,
        categories: minimal.categories,
        emojis: [["😀", "улыбается", "", 5]],
      }),
    ).toThrow(/неизвестную категорию/);
    for (const category of [0.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        () =>
          parseEmojiData({
            v: 1,
            categories: minimal.categories,
            emojis: [["😀", "улыбается", "", category]],
          }),
        String(category),
      ).toThrow(/неизвестную категорию/);
    }
  });
});

describe("serverEmojiToEmoji", () => {
  it("собирает значение Discord и теги для поиска", () => {
    const emoji = serverEmojiToEmoji({ id: "42", name: "party_parrot", animated: true });
    expect(emoji.value).toBe("<a:party_parrot:42>");
    expect(emoji.label).toBe("party_parrot");
    expect(emoji.server).toEqual({ id: "42", animated: true });
    expect(emoji.tags).toMatch(/party parrot/);
  });
});

describe("data/*.json", () => {
  for (const locale of ["ru", "en"]) {
    it(`${locale}: словарь валиден`, async () => {
      const raw: unknown = await Bun.file(`data/${locale}.json`).json();
      const data = parseEmojiData(raw);

      expect(data.locale).toBe(locale);
      expect(data.categories.length).toBe(9);
      expect(data.emojis.length).toBeGreaterThan(1800);

      const seen = new Set<string>();
      const used = new Set<number>();
      for (const emoji of data.emojis) {
        expect(emoji.label.length).toBeGreaterThan(0);
        expect(seen.has(emoji.value), `дубликат: ${emoji.value}`).toBe(false);
        seen.add(emoji.value);
        used.add(emoji.category);
      }
      expect(used.size, "есть пустые категории").toBe(data.categories.length);

      for (const category of data.categories) {
        expect(category.key.length).toBeGreaterThan(0);
        expect(category.label.length).toBeGreaterThan(0);
        expect(category.label[0]).toBe(category.label[0]?.toUpperCase());
      }
    });
  }
});
