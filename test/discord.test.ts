import { describe, expect, it } from "bun:test";
import {
  customEmojiToString,
  customEmojiUrl,
  normalizeEmojiText,
  parseCustomEmoji,
  sameEmojiValue,
  stripVariationSelectors,
  toDiscordEmoji,
  toDiscordReaction,
} from "../src/discord.ts";

describe("parseCustomEmoji", () => {
  it("разбирает обычный серверный эмодзи", () => {
    expect(parseCustomEmoji("<:party_parrot:123456789012345678>")).toEqual({
      name: "party_parrot",
      id: "123456789012345678",
      animated: false,
    });
  });

  it("разбирает анимированный", () => {
    expect(parseCustomEmoji("<a:blob:987654321098765432>")).toEqual({
      name: "blob",
      id: "987654321098765432",
      animated: true,
    });
  });

  it("возвращает null для юникода и мусора", () => {
    for (const value of ["😀", "party_parrot", "<:name>", "<:name:abc>", "<@123>", "", "<:name:1> "]) {
      expect(parseCustomEmoji(value), value).toBeNull();
    }
  });
});

describe("customEmojiToString", () => {
  it("собирает строку без флага и с флагом", () => {
    expect(customEmojiToString({ name: "blob", id: "1" })).toBe("<:blob:1>");
    expect(customEmojiToString({ name: "blob", id: "1", animated: true })).toBe("<a:blob:1>");
  });

  it("переживает round-trip", () => {
    const parsed = parseCustomEmoji("<a:cat_jam:42>");
    expect(parsed).not.toBeNull();
    expect(customEmojiToString(parsed!)).toBe("<a:cat_jam:42>");
  });
});

describe("customEmojiUrl", () => {
  it("подставляет формат и размер", () => {
    expect(customEmojiUrl("42")).toBe("https://cdn.discordapp.com/emojis/42.png?size=64");
    expect(customEmojiUrl("42", true, 96)).toBe(
      "https://cdn.discordapp.com/emojis/42.gif?size=128",
    );
  });

  it("клампит размер и приводит его к степени двойки", () => {
    expect(customEmojiUrl("42", false, 0)).toBe(
      "https://cdn.discordapp.com/emojis/42.png?size=16",
    );
    expect(customEmojiUrl("42", false, 99999)).toBe(
      "https://cdn.discordapp.com/emojis/42.png?size=4096",
    );
    expect(customEmojiUrl("42", false, Number.NaN)).toBe(
      "https://cdn.discordapp.com/emojis/42.png?size=64",
    );
    expect(customEmojiUrl("42", false, 48.7)).toBe(
      "https://cdn.discordapp.com/emojis/42.png?size=64",
    );
    expect(customEmojiUrl("42", false, 17)).toBe(
      "https://cdn.discordapp.com/emojis/42.png?size=16",
    );
    expect(customEmojiUrl("42", false, 100)).toBe(
      "https://cdn.discordapp.com/emojis/42.png?size=128",
    );
  });
});

describe("stripVariationSelectors", () => {
  it("убирает только вариационные селекторы, сохраняя ZWJ", () => {
    expect(stripVariationSelectors("❤️")).toBe("❤");
    expect(stripVariationSelectors("🏳️‍🌈")).toBe("🏳‍🌈");
    expect(stripVariationSelectors("😀")).toBe("😀");
  });
});

describe("Discord-представления", () => {
  it("собирает emoji для компонента", () => {
    expect(toDiscordEmoji("<a:blob:42>")).toEqual({
      id: "42",
      name: "blob",
      animated: true,
    });
    expect(toDiscordEmoji("❤️")).toEqual({ name: "❤" });
    expect(toDiscordEmoji("")).toBeUndefined();
    expect(toDiscordEmoji(null)).toBeUndefined();
  });

  it("собирает emoji для реакции", () => {
    expect(toDiscordReaction("<:blob:42>")).toBe("blob:42");
    expect(toDiscordReaction("❤️")).toBe("❤");
  });
});

describe("normalizeEmojiText", () => {
  it("убирает вариационные селекторы и ZWJ", () => {
    expect(normalizeEmojiText("❤️")).toBe("❤");
    expect(normalizeEmojiText("🏳️‍🌈")).toBe("🏳🌈");
    expect(normalizeEmojiText("😀")).toBe("😀");
  });
});

describe("sameEmojiValue", () => {
  it("сравнивает серверные эмодзи по id", () => {
    expect(sameEmojiValue("<a:blob:777>", "blob", "blob:777")).toBe(true);
    expect(sameEmojiValue("<a:blob:777>", "blob", "blob:888")).toBe(false);
  });

  it("не путает id с его суффиксом в identifier", () => {
    expect(sameEmojiValue("<:blob:777>", "blob", "blob:1777")).toBe(false);
    expect(sameEmojiValue("<:blob:777>", "blob", "blob:777")).toBe(true);
  });

  it("сравнивает юникод с точностью до селекторов", () => {
    expect(sameEmojiValue("❤️", "❤", "❤")).toBe(true);
    expect(sameEmojiValue("😀", "😀", "😀")).toBe(true);
    expect(sameEmojiValue("😀", "😁", "😁")).toBe(false);
  });
});
