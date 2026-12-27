<script lang="ts">
  import { customEmojiUrl } from "./discord.ts";
  import { skinToneVariation, type Cell, type Emoji, type Layout, type SkinTone } from "./data.ts";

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

  let {
    layout,
    start,
    end,
    active,
    tone,
    listId,
    label,
    emptyLabel,
    stickyLabel,
    element = $bindable(null),
    onScroll,
    onInterrupt,
    onSelect,
  }: EmojiListProps = $props();

  const rows = $derived(layout.rows.slice(start, end));
  const windowTop = $derived(layout.offsets[start] ?? 0);
</script>

<!-- svelte-ignore a11y_interactive_supports_focus -->
<div
  bind:this={element}
  class="ge-list"
  id={listId}
  role="listbox"
  aria-label={label}
  onscroll={onScroll}
  onwheel={onInterrupt}
  onpointerdown={onInterrupt}
>
  <div class="ge-sizer" style={`height: ${layout.totalHeight}px`}>
    <div class="ge-window" style={`transform: translateY(${windowTop}px)`}>
      {#each rows as row, offset (start + offset)}
        {#if row.kind === "header"}
          <div class="ge-header">{row.label}</div>
        {:else}
          <div class="ge-row">
            {#each row.emojis as emoji, col (row.start + col)}
              <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
              <div
                id={`${listId}-${row.start + col}`}
                role="option"
                aria-label={emoji.label}
                aria-selected={active?.row === start + offset && active.col === col}
                class="ge-cell"
                data-active={active?.row === start + offset && active.col === col ? "" : undefined}
                title={emoji.label}
                onclick={() => onSelect(emoji)}
              >
                {#if emoji.server}
                  <img
                    src={customEmojiUrl(emoji.server.id, emoji.server.animated)}
                    alt=""
                    loading="lazy"
                    draggable={false}
                  />
                {:else}
                  {skinToneVariation(emoji.value, tone)}
                {/if}
              </div>
            {/each}
          </div>
        {/if}
      {/each}
    </div>
  </div>
  {#if layout.rows.length === 0}
    <p class="ge-empty" role="status">{emptyLabel}</p>
  {/if}
  {#if stickyLabel !== null}
    <div class="ge-sticky" aria-hidden="true">{stickyLabel}</div>
  {/if}
</div>
