import { describe, expect, it } from "bun:test";
import { searchEmojis, serverEmojiToEmoji, type Emoji } from "../src/data.ts";

function emoji(value: string, label: string, tags = "", category = 0): Emoji {
  return { value, label, tags, category };
}

const heart = emoji("❤️", "алое сердце", "любовь красный");
const wave = emoji("👋", "машет рукой", "взмах привет прощание рука");
const cat = emoji("🐱", "кошачье лицо", "кошка кот животное");
const parrot = serverEmojiToEmoji({ id: "42", name: "party_parrot", animated: false });
const all = [heart, wave, cat, parrot];

describe("searchEmojis", () => {
  it("пустой запрос возвращает копию списка", () => {
    const result = searchEmojis(all, "   ");
    expect(result).toEqual(all);
    expect(result).not.toBe(all);
  });

  it("ищет по названию без учёта регистра", () => {
    expect(searchEmojis(all, "СЕРДЦЕ")).toEqual([heart]);
  });

  it("ищет по тегам", () => {
    expect(searchEmojis(all, "кошка")).toEqual([cat]);
    expect(searchEmojis(all, "взмах")).toEqual([wave]);
  });

  it("название весит больше тега", () => {
    const labelHit = emoji("1️⃣", "сердце", "");
    const tagHit = emoji("2️⃣", "что-то", "сердце");
    expect(searchEmojis([tagHit, labelHit], "сердце")).toEqual([labelHit, tagHit]);
  });

  it("точное совпадение выше префикса, префикс выше подстроки", () => {
    const exact = emoji("1️⃣", "кот", "");
    const prefix = emoji("2️⃣", "котик", "");
    const inner = emoji("3️⃣", "рокот", "");
    expect(searchEmojis([inner, prefix, exact], "кот")).toEqual([exact, prefix, inner]);
  });

  it("не зависит от регистра тегов", () => {
    const vampire = emoji("🧛", "вампир", "Дракула граф");
    expect(searchEmojis([vampire], "дракула")).toEqual([vampire]);
    expect(searchEmojis([vampire], "Дракула")).toEqual([vampire]);

    const ok = emoji("👌", "жест", "OK");
    expect(searchEmojis([ok], "ok")).toEqual([ok]);
    expect(searchEmojis([ok], "OK")).toEqual([ok]);
  });

  it("находит серверные эмодзи по частям имени", () => {
    expect(searchEmojis(all, "parrot")).toEqual([parrot]);
    expect(searchEmojis(all, "party_parrot")).toEqual([parrot]);
  });

  it("возвращает пустой список, если ничего не найдено", () => {
    expect(searchEmojis(all, "зебра")).toEqual([]);
  });
});
