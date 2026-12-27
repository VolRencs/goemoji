import type { Cell, Emoji, Layout, SkinTone } from "./data.js";

type EmojiListProps = {
  layout: Layout;
  start: number;
  end: number;
  active: Cell | null;
  tone: SkinTone;
  listId: string;
  label: string;
  emptyLabel: string;
  stickyLabel: string | null;
  element?: HTMLDivElement | null;
  onScroll: () => void;
  onInterrupt: () => void;
  onSelect: (emoji: Emoji) => void;
};
declare const EmojiList: import("svelte").Component<EmojiListProps, {}, "element">;
type EmojiList = ReturnType<typeof EmojiList>;
export default EmojiList;
