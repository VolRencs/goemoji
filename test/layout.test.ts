import { describe, expect, it } from "bun:test";
import {
  buildLayout,
  emojiAt,
  firstCell,
  flatIndexAt,
  lastCell,
  moveActive,
  parseEmojiData,
  scrollToShowRow,
  sectionAt,
  sectionOffset,
  visibleRange,
  type Emoji,
  type Layout,
  type Section,
} from "../src/data.ts";

function emoji(value: string): Emoji {
  return { value, label: value, tags: "", category: 0 };
}

const ROW = 10;
const HEADER = 4;

const sections: Section[] = [
  { label: "A", emojis: [emoji("1"), emoji("2"), emoji("3")] },
  { label: "B", emojis: [emoji("4"), emoji("5")] },
];
const layout = buildLayout(sections, 2, ROW, HEADER);

describe("buildLayout", () => {
  it("раскладывает секции по строкам с заголовками", () => {
    expect(
      layout.rows.map((row) =>
        row.kind === "header" ? `#${row.label}` : row.emojis.map((e) => e.value).join(""),
      ),
    ).toEqual(["#A", "12", "3", "#B", "45"]);
    expect(layout.offsets).toEqual([0, 4, 14, 24, 28]);
    expect(layout.totalHeight).toBe(38);
    expect(layout.sectionRows).toEqual([0, 3]);
  });

  it("рисунок без заголовка обходится без шапки", () => {
    const bare = buildLayout([{ emojis: [emoji("1")] }], 2, ROW, HEADER);
    expect(bare.rows.length).toBe(1);
    expect(bare.totalHeight).toBe(ROW);
  });

  it("пропускает пустые секции и не теряет нумерацию", () => {
    const withEmpty = buildLayout(
      [{ label: "A", emojis: [] }, { label: "B", emojis: [emoji("1")] }],
      2,
      ROW,
      HEADER,
    );
    expect(withEmpty.sectionRows).toEqual([-1, 0]);
    expect(withEmpty.rows.length).toBe(2);
  });

  it("не зацикливается на нулевых, дробных и NaN-колонках", () => {
    const zero = buildLayout([{ emojis: [emoji("1"), emoji("2"), emoji("3")] }], 0, ROW, HEADER);
    expect(
      zero.rows.map((row) =>
        row.kind === "emojis" ? row.emojis.map((e) => e.value).join("") : "",
      ),
    ).toEqual(["1", "2", "3"]);

    const nan = buildLayout([{ emojis: [emoji("1")] }], Number.NaN, ROW, HEADER);
    expect(nan.rows.length).toBe(1);

    const fractional = buildLayout([{ emojis: [emoji("1"), emoji("2")] }], 1.5, ROW, HEADER);
    expect(fractional.rows.length).toBe(2);
  });
});

describe("виртуализация", () => {
  it("берёт окно строк с запасом overscan", () => {
    expect(visibleRange(layout, 10, 10, 0)).toEqual([1, 3]);
    expect(visibleRange(layout, 0, 10, 0)).toEqual([0, 2]);
    expect(visibleRange(layout, 0, 10, 1)).toEqual([0, 3]);
  });

  it("на пустом списке возвращает пустой диапазон", () => {
    const empty = buildLayout([], 2, ROW, HEADER);
    expect(visibleRange(empty, 0, 100)).toEqual([0, 0]);
    expect(sectionAt(empty, 0)).toBe(-1);
  });
});

describe("секции", () => {
  it("находит секцию по позиции скролла", () => {
    expect(sectionAt(layout, 0)).toBe(0);
    expect(sectionAt(layout, 22)).toBe(0);
    expect(sectionAt(layout, 24)).toBe(1);
    expect(sectionAt(layout, 999)).toBe(1);
  });

  it("отдаёт y-координату начала секции", () => {
    expect(sectionOffset(layout, 0)).toBe(0);
    expect(sectionOffset(layout, 1)).toBe(24);
  });

  it("у нижней границы списка подсвечивает последнюю секцию", () => {
    const maxScroll = layout.totalHeight - 10;
    expect(sectionAt(layout, maxScroll, maxScroll)).toBe(1);
    expect(sectionAt(layout, 20, maxScroll)).toBe(0);
    expect(sectionAt(layout, 20)).toBe(0);
  });
});

describe("ячейки", () => {
  it("переводит ячейку в плоский индекс", () => {
    expect(flatIndexAt(layout, { row: 1, col: 1 })).toBe(1);
    expect(flatIndexAt(layout, { row: 0, col: 0 })).toBe(-1);
  });

  it("возвращает эмодзи и null для заголовка", () => {
    expect(emojiAt(layout, { row: 1, col: 0 })?.value).toBe("1");
    expect(emojiAt(layout, { row: 0, col: 0 })).toBeNull();
  });
});

describe("навигация клавиатурой", () => {
  it("ход по горизонтали переходит на соседнюю строку", () => {
    expect(moveActive(layout, { row: 1, col: 1 }, 1, 0)).toEqual({ row: 2, col: 0 });
    expect(moveActive(layout, { row: 4, col: 0 }, -1, 0)).toEqual({ row: 2, col: 0 });
  });

  it("ход по вертикали перепрыгивает заголовки и выравнивает колонку", () => {
    expect(moveActive(layout, { row: 1, col: 1 }, 0, 1)).toEqual({ row: 2, col: 0 });
    expect(moveActive(layout, { row: 1, col: 0 }, 0, 2)).toEqual({ row: 4, col: 0 });
  });

  it("на границе списка остаётся на месте", () => {
    expect(moveActive(layout, { row: 1, col: 0 }, 0, -1)).toEqual({ row: 1, col: 0 });
    expect(moveActive(layout, { row: 4, col: 1 }, 1, 0)).toEqual({ row: 4, col: 1 });
  });

  it("Home/End указывают на первый и последний эмодзи", () => {
    expect(firstCell(layout)).toEqual({ row: 1, col: 0 });
    expect(lastCell(layout)).toEqual({ row: 4, col: 1 });
  });
});

describe("scrollToShowRow", () => {
  it("подтягивает строку к низу окна", () => {
    expect(scrollToShowRow(layout, 4, 0, 10)).toBe(28);
  });

  it("учитывает липкую шапку", () => {
    expect(scrollToShowRow(layout, 1, 30, 10, HEADER)).toBe(0);
    expect(scrollToShowRow(layout, 1, 30, 10)).toBe(4);
  });

  it("не двигает скролл, если строка уже видна", () => {
    expect(scrollToShowRow(layout, 4, 28, 10)).toBe(28);
  });
});

function collect(layout: Layout, start: number, end: number, seen: Set<number>): void {
  for (let row = start; row < end; row++) {
    const layoutRow = layout.rows[row]!;
    if (layoutRow.kind !== "emojis") continue;
    for (let col = 0; col < layoutRow.emojis.length; col++) seen.add(layoutRow.start + col);
  }
}

describe("полный словарь ru", () => {
  it("окно виртуализации показывает все эмодзи без пропусков", async () => {
    const data = parseEmojiData(await Bun.file("data/ru.json").json());
    const sections: Section[] = data.categories.map((category, index) => ({
      label: category.label,
      emojis: data.emojis.filter((emoji) => emoji.category === index),
    }));
    const full = buildLayout(sections, 8, 36, HEADER);
    const viewport = 262;
    const maxScroll = Math.max(0, full.totalHeight - viewport);
    const seen = new Set<number>();

    for (let scrollTop = 0; scrollTop <= maxScroll; scrollTop += 37) {
      const [start, end] = visibleRange(full, scrollTop, viewport);
      expect(end > start, `пустое окно при scrollTop=${scrollTop}`).toBe(true);
      collect(full, start, end, seen);
    }
    const [lastStart, lastEnd] = visibleRange(full, maxScroll, viewport);
    collect(full, lastStart, lastEnd, seen);

    expect(seen.size, "часть эмодзи недостижима скроллом").toBe(data.emojis.length);
  });
});
