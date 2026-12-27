import { parseEmojiData, type EmojiData } from "./data.ts";

export type UseEmojiDataResult = {
  readonly data: EmojiData | null;
  readonly error: Error | null;
  readonly loading: boolean;
};

export function useEmojiData(load: () => Promise<unknown>): UseEmojiDataResult {
  let data = $state<EmojiData | null>(null);
  let error = $state<Error | null>(null);
  let loading = $state(true);

  $effect(() => {
    let alive = true;
    data = null;
    error = null;
    loading = true;

    void (async () => {
      try {
        const parsed = parseEmojiData(await load());
        if (!alive) return;
        data = parsed;
        error = null;
        loading = false;
      } catch (cause) {
        if (!alive) return;
        data = null;
        loading = false;
        error =
          cause instanceof Error
            ? cause
            : new Error("goemoji: не удалось загрузить данные эмодзи", { cause });
      }
    })();

    return () => {
      alive = false;
    };
  });

  return {
    get data() {
      return data;
    },
    get error() {
      return error;
    },
    get loading() {
      return loading;
    },
  };
}
