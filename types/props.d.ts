import type { Emoji, EmojiData, ServerEmoji, SkinTone } from "./data.js";
import type { Labels } from "./labels.js";

export type EmojiPickerProps = {
  data: EmojiData;
  serverEmojis?: readonly ServerEmoji[] | undefined;
  columns?: number | undefined;
  cellSize?: number | undefined;
  locale?: string | undefined;
  labels?: Partial<Labels> | undefined;
  skinTone?: SkinTone | undefined;
  onSkinToneChange?: ((tone: SkinTone) => void) | undefined;
  recentKey?: string | false | undefined;
  onSelect: (emoji: Emoji) => void;
  onEscape?: (() => void) | undefined;
  serverIconUrl?: string | undefined;
  autoFocus?: boolean | undefined;
  className?: string | undefined;
};
