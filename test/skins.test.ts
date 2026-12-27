import { describe, expect, it } from "bun:test";
import { SKIN_TONES, skinToneVariation, stripSkinTone, supportsSkinTone } from "../src/data.ts";

const ZWJ = "\u200D";

type EmojibaseEmoji = {
  emoji: string;
  skins?: { tone: number | number[]; emoji: string }[];
};

describe("тона кожи", () => {
  it("не трогает эмодзи без поддержки тонов", () => {
    expect(supportsSkinTone("🏳️‍🌈")).toBe(false);
    expect(skinToneVariation("🏳️‍🌈", "dark")).toBe("🏳️‍🌈");
    expect(skinToneVariation("😀", "medium")).toBe("😀");
  });

  it("none снимает уже выбранный тон", () => {
    expect(skinToneVariation("👋🏿", "none")).toBe("👋");
    expect(stripSkinTone("👋🏿")).toBe("👋");
  });

  it("подставляет и меняет тон", () => {
    expect(skinToneVariation("👋", "light")).toBe("👋🏻");
    expect(skinToneVariation("👋🏽", "dark")).toBe("👋🏿");
    expect(skinToneVariation("🫹", "dark")).toBe("🫹🏿");
    expect(skinToneVariation("🫺", "light")).toBe("🫺🏻");
  });

  it("🤝 внутри ZWJ-последовательности тон не получает", () => {
    expect(skinToneVariation(`🧑${ZWJ}🤝${ZWJ}🧑`, "dark")).toBe(
      `🧑🏿${ZWJ}🤝${ZWJ}🧑🏿`,
    );
  });

  it("совпадает с данными emojibase для всех тонов ru-словаря", async () => {
    const emojis = (await Bun.file("node_modules/emojibase-data/ru/data.json").json()) as EmojibaseEmoji[];

    const mismatches: string[] = [];
    let compared = 0;

    for (const emoji of emojis) {
      for (const skin of emoji.skins ?? []) {
        if (typeof skin.tone !== "number") continue;
        const tone = SKIN_TONES[skin.tone - 1];
        if (!tone) continue;
        compared++;
        const generated = skinToneVariation(emoji.emoji, tone);
        if (generated !== skin.emoji) {
          mismatches.push(`${emoji.emoji} + ${tone} → ${generated}, ожидалось ${skin.emoji}`);
        }
      }
    }

    expect(compared, `сравнений: ${compared}`).toBeGreaterThan(1500);
    expect(mismatches.slice(0, 5)).toEqual([]);
  });
});
