<script lang="ts">
  import { EmojiPicker, useEmojiData, type Emoji, type ServerEmoji } from "goemoji";

  const SERVER_EMOJIS: ServerEmoji[] = [
    { id: "100000000000000001", name: "party_parrot", animated: false },
    { id: "100000000000000002", name: "cat_jam", animated: true },
    { id: "100000000000000003", name: "blob_dance", animated: true },
    { id: "100000000000000004", name: "pepe_think", animated: false },
    { id: "100000000000000005", name: "this_is_fine", animated: false },
    { id: "100000000000000006", name: "cat_heart", animated: false },
    { id: "100000000000000007", name: "gopher_dance", animated: true },
    { id: "100000000000000008", name: "ship_it", animated: false },
  ];

  let locale = $state<"ru" | "en">("ru");
  let columns = $state(8);
  let withServer = $state(true);
  let picked = $state<Emoji | null>(null);

  const result = useEmojiData(() =>
    locale === "ru" ? import("../data/ru.json") : import("../data/en.json"),
  );
</script>

<div class="wrap">
  <div class="panel">
    {#if result.error}
      <p>Ошибка данных: {result.error.message}</p>
    {/if}
    {#if !result.data && !result.error}
      <p>Загружаем словарь…</p>
    {/if}
    {#if result.data}
      <EmojiPicker
        data={result.data}
        serverEmojis={withServer ? SERVER_EMOJIS : []}
        {columns}
        {locale}
        recentKey="demo:recent"
        onSelect={(emoji) => (picked = emoji)}
        serverIconUrl="https://cdn.discordapp.com/icons/0/0.png?size=64"
      />
    {/if}
  </div>

  <div class="controls">
    <label>
      Локаль
      <select
        value={locale}
        onchange={(event) => (locale = event.currentTarget.value as "ru" | "en")}
      >
        <option value="ru">ru</option>
        <option value="en">en</option>
      </select>
    </label>
    <label>
      Колонок
      <input
        type="number"
        min={5}
        max={12}
        value={columns}
        oninput={(event) => (columns = Number(event.currentTarget.value))}
      />
    </label>
    <label>
      <input type="checkbox" bind:checked={withServer} />
      Серверные эмодзи
    </label>
    <p>
      Выбрано: <code>{picked ? picked.value : "—"}</code>
      <br />
      <code>{picked ? picked.label : ""}</code>
    </p>
  </div>
</div>
