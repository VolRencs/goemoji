export declare const SKIN_TONES: readonly ["light", "medium-light", "medium", "medium-dark", "dark"];
export type SkinTone = "none" | (typeof SKIN_TONES)[number];
export declare const SKIN_TONE_BASE = "\u270B";
export type Category = {
  key: string;
  label: string;
};
export type SlimEmoji = [string, string, string, number];
export type ServerEmoji = {
  id: string;
  name: string;
  animated: boolean;
};
export type Emoji = {
  value: string;
  label: string;
  tags: string;
  category: number;
  server?: {
    id: string;
    animated: boolean;
  };
};
export type EmojiData = {
  locale: string;
  categories: Category[];
  emojis: Emoji[];
};
export declare function parseEmojiData(input: unknown): EmojiData;
export declare function serverEmojiToEmoji(server: ServerEmoji): Emoji;
export declare function supportsSkinTone(emoji: string): boolean;
export declare function stripSkinTone(emoji: string): string;
export declare function skinToneVariation(emoji: string, tone: SkinTone): string;
export declare function searchEmojis(emojis: readonly Emoji[], query: string): Emoji[];
export type Section = {
  label?: string;
  emojis: readonly Emoji[];
};
export type LayoutRow =
  | {
      kind: "header";
      label: string;
      section: number;
    }
  | {
      kind: "emojis";
      section: number;
      emojis: readonly Emoji[];
      start: number;
    };
export type Layout = {
  rows: LayoutRow[];
  offsets: number[];
  sectionRows: number[];
  rowHeight: number;
  headerHeight: number;
  totalHeight: number;
};
export declare function buildLayout(
  sections: readonly Section[],
  columns: number,
  rowHeight: number,
  headerHeight: number,
): Layout;
export declare function visibleRange(
  layout: Layout,
  scrollTop: number,
  viewportHeight: number,
  overscan?: number,
): [start: number, end: number];
export declare function sectionAt(layout: Layout, scrollTop: number, maxScroll?: number): number;
export declare function sectionOffset(layout: Layout, section: number): number;
export type Cell = {
  row: number;
  col: number;
};
export declare function flatIndexAt(layout: Layout, cell: Cell): number;
export declare function emojiAt(layout: Layout, cell: Cell): Emoji | null;
export declare function firstCell(layout: Layout): Cell | null;
export declare function lastCell(layout: Layout): Cell | null;
export declare function moveActive(layout: Layout, active: Cell, dx: number, dy: number): Cell;
export declare function scrollToShowRow(
  layout: Layout,
  row: number,
  scrollTop: number,
  viewportHeight: number,
  stickyHeight?: number,
): number;
