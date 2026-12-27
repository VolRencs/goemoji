import type { SkinTone } from "./data.js";

export type Labels = {
  search: string;
  empty: string;
  recent: string;
  server: string;
  categories?: string | undefined;
  skinTone: string;
  defaultTone?: string | undefined;
  skinTones: Record<Exclude<SkinTone, "none">, string>;
};
export declare function labelsFor(locale: string): Labels;
export declare function categoryIcon(key: string): string;
export declare const SERVER_TAB_ICON = "\uD83E\uDDE9";
export declare const RECENT_TAB_ICON = "\uD83D\uDD58";
