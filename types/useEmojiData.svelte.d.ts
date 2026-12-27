import type { EmojiData } from "./data.js";

export type UseEmojiDataResult = {
  readonly data: EmojiData | null;
  readonly error: Error | null;
  readonly loading: boolean;
};
export declare function useEmojiData(load: () => Promise<unknown>): UseEmojiDataResult;
