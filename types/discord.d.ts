export type CustomEmoji = {
  id: string;
  name: string;
  animated: boolean;
};
export declare function parseCustomEmoji(value: string): CustomEmoji | null;
export declare function customEmojiToString({
  name,
  id,
  animated,
}: {
  name: string;
  id: string;
  animated?: boolean;
}): string;
export type DiscordComponentEmoji =
  | {
      id: string;
      name: string;
      animated: boolean;
    }
  | {
      name: string;
    };
export declare function stripVariationSelectors(value: string): string;
export declare function toDiscordEmoji(
  value: string | null | undefined,
): DiscordComponentEmoji | undefined;
export declare function toDiscordReaction(value: string): string;
export declare function customEmojiUrl(id: string, animated?: boolean, size?: number): string;
export declare function normalizeEmojiText(value: string): string;
export declare function sameEmojiValue(
  saved: string,
  name: string | null,
  identifier: string,
): boolean;
