<script lang="ts">
  import { useEmojiData } from "goemoji";

  const result = useEmojiData(() =>
    Promise.resolve({
      v: 1,
      locale: "ru",
      categories: [],
      emojis: [],
    }),
  );
</script>

<span>{String(result.loading)}</span>
