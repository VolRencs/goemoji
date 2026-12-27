<script lang="ts">
  import { untrack } from "svelte";
  import {
    buildLayout,
    emojiAt,
    firstCell,
    flatIndexAt,
    lastCell,
    moveActive,
    scrollToShowRow,
    searchEmojis,
    sectionAt,
    sectionOffset,
    serverEmojiToEmoji,
    skinToneVariation,
    SKIN_TONE_BASE,
    SKIN_TONES,
    visibleRange,
    type Cell,
    type Emoji,
    type Layout,
    type Section,
    type SkinTone,
  } from "./data.ts";
  import { stripVariationSelectors } from "./discord.ts";
  import EmojiList from "./EmojiList.svelte";
  import {
    RECENT_TAB_ICON,
    SERVER_TAB_ICON,
    categoryIcon,
    labelsFor,
    type Labels,
  } from "./labels.ts";
  import type { EmojiPickerProps } from "./props.ts";
  import {
    DEFAULT_RECENT_KEY,
    MAX_RECENT,
    readRecent,
    readTone,
    writeRecent,
    writeTone,
  } from "./storage.ts";

  const GRID_GAP = 2;
  const DEFAULT_COLUMNS = 8;
  const DEFAULT_CELL_SIZE = 34;
  const HEADER_HEIGHT = 26;
  const PAGE_ROWS = 5;
  const OVERSCAN = 3;

  type ViewState = {
    start: number;
    end: number;
    section: number;
    sticky: string | null;
  };

  type ViewInput = {
    layout: Layout;
    searching: boolean;
    scrollTop: number;
    viewportHeight: number;
    maxScroll: number;
    pinned: number | null;
  };

  type TabMeta = { icon: string; title: string; img?: string | undefined };

  function computeView({
    layout,
    searching,
    scrollTop,
    viewportHeight,
    maxScroll,
    pinned,
  }: ViewInput): ViewState {
    const [start, end] = visibleRange(layout, scrollTop, viewportHeight, OVERSCAN);
    const section = pinned ?? (searching ? -1 : sectionAt(layout, scrollTop, maxScroll));
    let sticky: string | null = null;

    if (!searching && section >= 0) {
      const row = layout.sectionRows[section];
      if (row !== undefined && row >= 0) {
        const header = layout.rows[row];
        if (
          header?.kind === "header" &&
          (layout.offsets[row] ?? 0) + layout.headerHeight <= scrollTop + 1
        ) {
          sticky = header.label;
        }
      }
    }

    return { start, end, section, sticky };
  }

  function sameView(a: ViewState, b: ViewState): boolean {
    return (
      a.start === b.start &&
      a.end === b.end &&
      a.section === b.section &&
      a.sticky === b.sticky
    );
  }

  function glideTo(element: HTMLElement, to: number, onFrame: () => void): () => void {
    const reduceMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      element.scrollTop = to;
      onFrame();
      return () => {};
    }

    const from = element.scrollTop;
    const distance = to - from;
    const duration = Math.min(260, 90 + Math.abs(distance) * 0.25);
    const start = performance.now();
    let frame = 0;

    const step = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      element.scrollTop = from + distance * eased;
      onFrame();
      if (progress < 1) frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }

  let {
    data,
    serverEmojis,
    columns = DEFAULT_COLUMNS,
    cellSize = DEFAULT_CELL_SIZE,
    locale = "ru",
    labels: labelOverrides,
    skinTone,
    onSkinToneChange,
    recentKey = DEFAULT_RECENT_KEY,
    onSelect,
    onEscape,
    serverIconUrl,
    autoFocus = true,
    className,
  }: EmojiPickerProps = $props();

  const uid = $props.id();
  const listId = `ge-list-${uid.replace(/[^\w-]/g, "")}`;

  const gridColumns = $derived(
    Number.isFinite(columns) ? Math.max(1, Math.trunc(columns)) : DEFAULT_COLUMNS,
  );
  const gridCellSize = $derived(
    Number.isFinite(cellSize) ? Math.max(1, Math.trunc(cellSize)) : DEFAULT_CELL_SIZE,
  );
  const labels = $derived.by((): Labels => ({ ...labelsFor(locale), ...labelOverrides }));

  let query = $state("");
  let active = $state<Cell | null>(null);
  let viewportHeight = $state(320);
  let toneOpen = $state(false);
  let recent = $state<string[]>([]);
  let internalTone = $state<SkinTone>("none");
  const tone = $derived(skinTone ?? internalTone);

  let rootEl = $state<HTMLDivElement | null>(null);
  let searchEl = $state<HTMLInputElement | null>(null);
  let toneWrapEl = $state<HTMLDivElement | null>(null);
  let toneButtonEl = $state<HTMLButtonElement | null>(null);
  let tonePopEl = $state<HTMLDivElement | null>(null);
  let tabsEl = $state<HTMLDivElement | null>(null);
  let listEl = $state<HTMLDivElement | null>(null);

  let pinned: number | null = null;
  let cancelGlide: (() => void) | null = null;
  let frame: number | null = null;
  let toneFocus: "first" | "last" | null = null;

  const serverEntries = $derived.by(() => (serverEmojis ?? []).map(serverEmojiToEmoji));
  const merged = $derived.by(() => [...data.emojis, ...serverEntries]);
  const emojiByValue = $derived.by(() => {
    const map = new Map<string, Emoji>();
    for (const emoji of merged) {
      map.set(emoji.value, emoji);
      const normalized = stripVariationSelectors(emoji.value);
      if (normalized && !map.has(normalized)) map.set(normalized, emoji);
    }
    return map;
  });
  const recentEmojis = $derived.by(() =>
    recent
      .map(
        (value) =>
          emojiByValue.get(value) ?? emojiByValue.get(stripVariationSelectors(value)),
      )
      .filter((emoji): emoji is Emoji => emoji !== undefined),
  );
  const byCategory = $derived.by(() => {
    const map = new Map<number, Emoji[]>();
    for (const emoji of data.emojis) {
      const list = map.get(emoji.category);
      if (list) list.push(emoji);
      else map.set(emoji.category, [emoji]);
    }
    return map;
  });

  const model = $derived.by(() => {
    const needle = query.trim();
    if (needle) {
      const hits = searchEmojis(merged, needle);
      const server = hits.filter((emoji) => emoji.server);
      const unicode = hits.filter((emoji) => !emoji.server);
      const searchSections: Section[] = [{ emojis: unicode }];
      if (server.length) searchSections.push({ label: labels.server, emojis: server });
      return { sections: searchSections, tabs: [] as TabMeta[] };
    }

    const nextSections: Section[] = [];
    const nextTabs: TabMeta[] = [];
    if (serverEntries.length) {
      nextSections.push({ label: labels.server, emojis: serverEntries });
      nextTabs.push({
        icon: SERVER_TAB_ICON,
        title: labels.server,
        ...(serverIconUrl ? { img: serverIconUrl } : {}),
      });
    }
    if (recentEmojis.length) {
      nextSections.push({ label: labels.recent, emojis: recentEmojis });
      nextTabs.push({ icon: RECENT_TAB_ICON, title: labels.recent });
    }
    data.categories.forEach((category, index) => {
      const list = byCategory.get(index);
      if (!list?.length) return;
      nextSections.push({ label: category.label, emojis: list });
      nextTabs.push({ icon: categoryIcon(category.key), title: category.label });
    });
    return { sections: nextSections, tabs: nextTabs };
  });

  const rowHeight = $derived(gridCellSize + GRID_GAP);
  const layout = $derived(
    buildLayout(model.sections, gridColumns, rowHeight, HEADER_HEIGHT),
  );
  const searching = $derived(query.trim().length > 0);

  let view = $state<ViewState>(
    untrack(() =>
      computeView({
        layout,
        searching,
        scrollTop: 0,
        viewportHeight,
        maxScroll: 0,
        pinned: null,
      }),
    ),
  );

  function syncView(): void {
    const element = listEl;
    const scrollTop = element?.scrollTop ?? 0;
    const maxScroll = element ? Math.max(0, element.scrollHeight - element.clientHeight) : 0;
    let pin = pinned;

    if (pin !== null) {
      const target = sectionOffset(layout, pin);
      if (Math.abs(scrollTop - target) <= 1 || (maxScroll > 0 && scrollTop >= maxScroll - 1)) {
        pinned = null;
        pin = null;
      }
    }

    const next = computeView({
      layout,
      searching,
      scrollTop,
      viewportHeight,
      maxScroll,
      pinned: pin,
    });
    if (!sameView(view, next)) view = next;
  }

  const activeFlat = $derived(active ? flatIndexAt(layout, active) : -1);
  const activeId = $derived(activeFlat >= 0 ? `${listId}-${activeFlat}` : null);

  function onScroll(): void {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      syncView();
    });
  }

  function focusToneItem(index: number): void {
    const items = tonePopEl?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]");
    if (!items?.length) return;
    items[(index + items.length) % items.length]?.focus();
  }

  function closeTone(restoreFocus = true): void {
    toneOpen = false;
    if (restoreFocus) toneButtonEl?.focus();
  }

  function stopGlide(): void {
    cancelGlide?.();
    cancelGlide = null;
    pinned = null;
  }

  function jumpTo(top: number): void {
    const element = listEl;
    if (element) element.scrollTop = top;
    syncView();
  }

  function selectSection(index: number): void {
    pinned = index;
    syncView();
    cancelGlide?.();
    const element = listEl;
    if (element) cancelGlide = glideTo(element, sectionOffset(layout, index), syncView);
  }

  function select(emoji: Emoji): void {
    stopGlide();
    onSelect(emoji);
    if (recentKey === false) return;
    const value = stripVariationSelectors(emoji.value);
    const next = [
      value,
      ...recent.filter((recentValue) => recentValue !== value),
    ].slice(0, MAX_RECENT);
    recent = next;
    writeRecent(recentKey, next);
  }

  function changeQuery(value: string): void {
    stopGlide();
    query = value;
    active = null;
    jumpTo(0);
  }

  function changeTone(next: SkinTone): void {
    toneOpen = false;
    toneButtonEl?.focus();
    if (skinTone === undefined) {
      internalTone = next;
      writeTone(next);
    }
    onSkinToneChange?.(next);
  }

  function onToneBlur(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && toneWrapEl && !toneWrapEl.contains(next)) toneOpen = false;
  }

  function onToneKeyDown(event: KeyboardEvent): void {
    const items = Array.from(
      tonePopEl?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? [],
    );
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        event.preventDefault();
        event.stopPropagation();
        focusToneItem(current + 1);
        break;
      case "ArrowUp":
      case "ArrowLeft":
        event.preventDefault();
        event.stopPropagation();
        focusToneItem(current - 1);
        break;
      case "Home":
        event.preventDefault();
        event.stopPropagation();
        focusToneItem(0);
        break;
      case "End":
        event.preventDefault();
        event.stopPropagation();
        focusToneItem(items.length - 1);
        break;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        closeTone();
        break;
      default:
        break;
    }
  }

  function onToneButtonKeyDown(event: KeyboardEvent): void {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    event.stopPropagation();
    const target = event.key === "ArrowDown" ? 0 : -1;
    if (toneOpen) {
      focusToneItem(target);
      return;
    }
    toneFocus = event.key === "ArrowDown" ? "first" : "last";
    toneOpen = true;
  }

  function onTabsKeyDown(event: KeyboardEvent): void {
    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }
    const buttons = Array.from(tabsEl?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
    if (!buttons.length) return;
    event.preventDefault();
    event.stopPropagation();
    const current = Math.max(
      0,
      buttons.indexOf(document.activeElement as HTMLButtonElement),
    );
    const index =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? buttons.length - 1
          : (current + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[index]?.focus();
    selectSection(index);
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.isComposing || event.defaultPrevented) return;
    if (event.key === "Escape") {
      if (toneOpen) {
        event.preventDefault();
        closeTone();
        return;
      }
      onEscape?.();
      return;
    }
    if (event.target !== searchEl) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (
      searching &&
      (event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "Home" ||
        event.key === "End")
    ) {
      return;
    }
    const current = active ?? firstCell(layout);
    if (!current) return;

    let next: Cell;
    switch (event.key) {
      case "ArrowLeft":
        next = moveActive(layout, current, -1, 0);
        break;
      case "ArrowRight":
        next = moveActive(layout, current, 1, 0);
        break;
      case "ArrowUp":
        next = moveActive(layout, current, 0, -1);
        break;
      case "ArrowDown":
        next = moveActive(layout, current, 0, 1);
        break;
      case "PageUp":
        next = moveActive(layout, current, 0, -PAGE_ROWS);
        break;
      case "PageDown":
        next = moveActive(layout, current, 0, PAGE_ROWS);
        break;
      case "Home":
        next = firstCell(layout) ?? current;
        break;
      case "End":
        next = lastCell(layout) ?? current;
        break;
      case "Enter": {
        const emoji = emojiAt(layout, current);
        if (!emoji) return;
        event.preventDefault();
        select(emoji);
        return;
      }
      default:
        return;
    }

    event.preventDefault();
    stopGlide();
    active = next;
    const from = listEl?.scrollTop ?? 0;
    const top = scrollToShowRow(
      layout,
      next.row,
      from,
      viewportHeight,
      searching ? 0 : layout.headerHeight,
    );
    if (Math.abs(top - from) > 1) jumpTo(top);
  }

  const toneOptions = $derived([
    {
      tone: "none" as const,
      label: labels.defaultTone ?? labels.skinTone,
      glyph: SKIN_TONE_BASE,
    },
    ...SKIN_TONES.map((value) => ({
      tone: value,
      label: labels.skinTones[value],
      glyph: skinToneVariation(SKIN_TONE_BASE, value),
    })),
  ]);

  const rootStyle = $derived(
    `--ge-cell: ${gridCellSize}px; --ge-gap: ${GRID_GAP}px; --ge-row-height: ${rowHeight}px; --ge-header-height: ${HEADER_HEIGHT}px; --ge-columns: ${gridColumns};`,
  );

  $effect(() => {
    recent = recentKey === false ? [] : readRecent(recentKey);
  });

  $effect(() => {
    if (skinTone !== undefined) return;
    internalTone = readTone();
  });

  $effect(() => {
    return () => {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      stopGlide();
    };
  });

  $effect(() => {
    layout;
    untrack(() => {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      stopGlide();
      pinned = null;
      active = null;
    });
  });

  $effect(() => {
    layout;
    searching;
    viewportHeight;
    untrack(syncView);
  });

  $effect(() => {
    if (active && (active.row < view.start || active.row >= view.end)) active = null;
  });

  $effect(() => {
    const element = listEl;
    if (!element) return;
    const measure = () => {
      viewportHeight = element.clientHeight;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (!toneOpen || toneFocus === null) return;
    const items = tonePopEl?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]");
    if (!items?.length) return;
    if (toneFocus === "first") items[0]?.focus();
    else items[items.length - 1]?.focus();
    toneFocus = null;
  });

  $effect(() => {
    if (!toneOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootEl?.contains(event.target as Node)) toneOpen = false;
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  });

  $effect(() => {
    if (autoFocus) searchEl?.focus();
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  bind:this={rootEl}
  class={className ? `ge-root ${className}` : "ge-root"}
  style={rootStyle}
  onkeydown={onKeyDown}
>
  <div class="ge-top">
    <input
      bind:this={searchEl}
      class="ge-search"
      type="text"
      value={query}
      placeholder={labels.search}
      aria-label={labels.search}
      role="combobox"
      aria-expanded="true"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      aria-controls={listId}
      aria-activedescendant={activeId ?? undefined}
      autocomplete="off"
      spellcheck="false"
      oninput={(event) => changeQuery(event.currentTarget.value)}
    />
    <div bind:this={toneWrapEl} class="ge-tone-wrap" onblur={onToneBlur}>
      <button
        bind:this={toneButtonEl}
        type="button"
        class="ge-tone"
        title={labels.skinTone}
        aria-label={labels.skinTone}
        aria-haspopup="menu"
        aria-expanded={toneOpen}
        onclick={() => (toneOpen = !toneOpen)}
        onkeydown={onToneButtonKeyDown}
      >
        {skinToneVariation(SKIN_TONE_BASE, tone)}
      </button>
      {#if toneOpen}
        <!-- svelte-ignore a11y_interactive_supports_focus -->
        <div
          bind:this={tonePopEl}
          class="ge-tone-pop"
          role="menu"
          aria-label={labels.skinTone}
          onkeydown={onToneKeyDown}
        >
          {#each toneOptions as option (option.tone)}
            <button
              type="button"
              role="menuitemradio"
              aria-checked={tone === option.tone}
              class="ge-tone-item"
              data-active={tone === option.tone ? "" : undefined}
              title={option.label}
              aria-label={option.label}
              onclick={() => changeTone(option.tone)}
            >
              {option.glyph}
            </button>
          {/each}
        </div>
      {/if}
    </div>
  </div>

  {#if model.tabs.length > 0}
    <!-- svelte-ignore a11y_interactive_supports_focus -->
    <div
      bind:this={tabsEl}
      class="ge-tabs"
      role="tablist"
      aria-label={labels.categories ?? labels.search}
      onkeydown={onTabsKeyDown}
    >
      {#each model.tabs as tab, index (`${tab.title}-${index}`)}
        <button
          id={`${listId}-tab-${index}`}
          type="button"
          role="tab"
          aria-selected={index === view.section}
          aria-controls={listId}
          aria-label={tab.title}
          tabindex={index === view.section ? 0 : -1}
          class="ge-tab"
          data-active={index === view.section ? "" : undefined}
          title={tab.title}
          onclick={() => selectSection(index)}
        >
          {#if tab.img}
            <img src={tab.img} alt="" draggable={false} />
          {:else}
            {tab.icon}
          {/if}
        </button>
      {/each}
    </div>
  {/if}

  <EmojiList
    {layout}
    start={view.start}
    end={view.end}
    {active}
    {tone}
    {listId}
    label={labels.search}
    emptyLabel={labels.empty}
    stickyLabel={view.sticky}
    bind:element={listEl}
    {onScroll}
    onInterrupt={stopGlide}
    {onSelect}
  />
</div>
