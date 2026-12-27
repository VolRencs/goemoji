# goemoji

Пикер эмодзи для Svelte 5: категории с вкладками, поиск по названию и тегам,
тона кожи, «Недавние» и серверные эмодзи Discord. Единственная зависимость —
`svelte` (peer), словари `ru`/`en` лежат внутри пакета, внешние CDN в рантайме не
нужны.

Исходники рантайма (компоненты, хелперы данных и руна-загрузчик) занимают около
10.1 КБ gzip, CSS — 1.4 КБ gzip; сборщик приложения компилирует и минифицирует
их вместе с вашим кодом. Словари занимают 50.4 КБ gzip (`ru`) и 38.4 КБ gzip
(`en`), но подключаются лениво, поэтому в первый бандл не попадают.

## Возможности

- 1923 эмодзи в каждой локали, 9 категорий с вкладками и липкими заголовками.
- Поиск по локализованному названию и тегам с приоритетом точных совпадений;
  серверные эмодзи ищутся вместе с юникодом и получают отдельную секцию.
- Тона кожи: базовый глиф и пять модификаторов. Варианты не хранятся в данных,
  а собираются на лету и сверены с emojibase (1660+ сравнений, расхождений нет).
- «Недавние» — до 24 эмодзи в localStorage; ключ можно задать свой, например
  для каждого сервера Discord.
- Серверные эмодзи рендерятся картинкой, участвуют в поиске и могут иметь
  собственную иконку на вкладке.
- Список виртуализирован по строкам: при скролле Svelte обновляет только
  изменившееся окно, вкладки переключаются мгновенно.
- Управление с клавиатуры и ARIA-разметка `combobox`/`listbox`/`tablist`/`menu`.
- SSR-совместимость: компоненты рендерятся на сервере, данные грузятся на
  клиенте через `useEmojiData`.

## Установка

Релиз распространяется через GitHub Releases:

```bash
pnpm add github:VolRencs/goemoji#v2.0.0
npm install github:VolRencs/goemoji#v2.0.0
yarn add github:VolRencs/goemoji#v2.0.0
bun add github:VolRencs/goemoji#v2.0.0
```

Нужен Svelte 5.63 или новее и сборщик с Svelte-плагином, понимающим `exports`
(`@sveltejs/vite-plugin-svelte` с Vite, SvelteKit и другие Svelte-сборщики). Для
разработки требуется Node.js 26.13.1+. Пакет поставляется как ESM вместе с
объявлениями типов.

## Быстрый старт

```svelte
<script lang="ts">
  import { EmojiPicker, useEmojiData, type Emoji, type ServerEmoji } from "goemoji";
  import "goemoji/styles.css";

  const serverEmojis: ServerEmoji[] = [
    { id: "100000000000000001", name: "party_parrot", animated: false },
    { id: "100000000000000002", name: "cat_jam", animated: true },
  ];

  let picked = $state("");
  const emoji = useEmojiData(() => import("goemoji/data/ru.json"));
</script>

{#if emoji.error}
  <p>Не удалось загрузить эмодзи: {emoji.error.message}</p>
{:else if emoji.loading || !emoji.data}
  <p>Загружаем эмодзи…</p>
{:else}
  <EmojiPicker
    data={emoji.data}
    {serverEmojis}
    recentKey="guild:123"
    onSelect={(selected: Emoji) => (picked = selected.value)}
  />
{/if}
```

`onSelect` получает объект `Emoji`. У юникода поле `value` содержит глиф
(`"😀"`), у серверного эмодзи — готовую строку для Discord API и БД
(`"<:name:id>"` или `"<a:name:id>"` для анимированного).

Если словарь известен заранее, его можно импортировать статически:

```ts
import ru from "goemoji/data/ru.json";
import { parseEmojiData } from "goemoji";

const data = parseEmojiData(ru);
```

`parseEmojiData` принимает как сам JSON-объект, так и namespace ES-модуля вида
`{ default: … }`, который возвращает `import()`.

## Данные

Файлы `data/ru.json` и `data/en.json` собираются из
[`emojibase-data`](https://github.com/milesj/emojibase) скриптом
`scripts/build-data.ts` и лежат в пакете. Формат (v1):

```json
{
  "v": 1,
  "locale": "ru",
  "categories": [{ "key": "smileys-emotion", "label": "Смайлики и эмоции" }],
  "emojis": [["😀", "улыбающееся лицо", "улыбка смех", 0]]
}
```

Строка эмодзи — это `[эмодзи, название, теги через пробел, индекс категории]`.
Из данных исключены компоненты тонов кожи (группа `component`) и региональные
индикаторы без группы: самостоятельных флагов в списке нет, а тона собираются
функцией `skinToneVariation` в рантайме.

Emojibase 18 использует полностью квалифицированные последовательности,
поэтому у части `value` больше нет избыточного `U+FE0F`. Если вы сохраняете
выбранные эмодзи, сравнивайте их через `sameEmojiValue` (или нормализуйте через
`stripVariationSelectors`), а не по сырым code point’ам.

Свой словарь можно собрать в том же формате и передать в `parseEmojiData` —
компонент не требует, чтобы данные пришли именно из этого пакета.

## API

### `EmojiPicker`

| Проп | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `data` | `EmojiData` | — | Разобранный словарь: `parseEmojiData(...)` или результат `useEmojiData` |
| `serverEmojis` | `readonly ServerEmoji[]` | — | Серверные эмодзи: отдельная вкладка и участие в поиске |
| `columns` | `number` | `8` | Колонок в сетке; минимум 1, `NaN` заменяется на значение по умолчанию |
| `cellSize` | `number` | `34` | Сторона ячейки в пикселях; минимум 1, `NaN` заменяется на значение по умолчанию |
| `locale` | `string` | `"ru"` | Локаль встроенных подписей: `ru` или `en` |
| `labels` | `Partial<Labels>` | — | Переопределение отдельных строк интерфейса |
| `skinTone` | `SkinTone` | — | Контролируемый тон кожи; без пропа хранится в localStorage |
| `onSkinToneChange` | `(tone: SkinTone) => void` | — | Вызывается при смене тона |
| `recentKey` | `string \| false` | `"goemoji:recent"` | Ключ localStorage для «Недавних»; `false` отключает их |
| `onSelect` | `(emoji: Emoji) => void` | — | Обязательный обработчик выбора |
| `onEscape` | `() => void` | — | Вызывается после Escape, если меню тонов закрыто |
| `serverIconUrl` | `string` | — | Картинка для вкладки «Сервер» вместо стандартной иконки |
| `autoFocus` | `boolean` | `true` | Фокусировать поле поиска при монтировании |
| `className` | `string` | — | Дополнительный класс на корневой элемент `.ge-root` |

Тон кожи хранится в localStorage под ключом `goemoji:tone`, пока не передан
проп `skinTone`. Значения `SkinTone`: `"none"`, `"light"`, `"medium-light"`,
`"medium"`, `"medium-dark"`, `"dark"`.

### `useEmojiData`

```ts
const emoji = useEmojiData(load);
emoji.data;    // EmojiData | null
emoji.error;   // Error | null
emoji.loading; // boolean
```

Загружает словарь и разбирает его через `parseEmojiData`. Вызывать нужно при
инициализации компонента. Загрузчик выполняется при монтировании и заново при
изменении реактивных значений, прочитанных внутри `load`; незавершённый запрос
игнорируется, данные сбрасываются в `null` до прихода новых. В SSR эффект не
выполняется, поэтому `loading` остаётся `true`. Геттеры `data`, `error` и
`loading` реактивны — сохраняйте возвращённый объект, не деструктурируйте его.

```svelte
<script lang="ts">
  import { EmojiPicker, useEmojiData } from "goemoji";

  let locale = $state<"ru" | "en">("ru");
  const emoji = useEmojiData(() =>
    locale === "ru" ? import("goemoji/data/ru.json") : import("goemoji/data/en.json"),
  );
</script>
```

### Типы

| Тип | Поля |
| --- | --- |
| `Emoji` | `value: string`, `label: string`, `tags: string`, `category: number`, `server?: { id: string; animated: boolean }` |
| `ServerEmoji` | `id: string`, `name: string`, `animated: boolean` |
| `EmojiData` | `locale: string`, `categories: Category[]`, `emojis: Emoji[]` |
| `Category` | `key: string`, `label: string` |
| `SlimEmoji` | `[emoji, label, tags, category]` — строка сырого словаря |
| `Labels` | `search`, `empty`, `recent`, `server`, опционально `categories` и `defaultTone`, а также `skinTone` и `skinTones` |

Все типы экспортируются из корня пакета вместе с `EmojiPickerProps`.

### `goemoji/discord`

Модуль, не зависящий от фреймворка: подходит для ботов, API-роутов и обработки
реакций.

| Функция | Описание |
| --- | --- |
| `parseCustomEmoji(value)` | Разбирает `<:name:id>` / `<a:name:id>`, для юникода вернёт `null` |
| `customEmojiToString({ name, id, animated? })` | Собирает строку `<a:name:id>` / `<:name:id>` |
| `customEmojiUrl(id, animated?, size?)` | Ссылка на CDN Discord; размер клампится к степени двойки 16…4096, по умолчанию 64 |
| `toDiscordEmoji(value)` | Объект эмодзи для компонента/реакции Discord; нормализует вариационные селекторы |
| `toDiscordReaction(value)` | `name:id` для серверного эмодзи, нормализованный глиф для юникода |
| `stripVariationSelectors(value)` | Убирает только U+FE0E/U+FE0F, сохраняя ZWJ-последовательности |
| `normalizeEmojiText(value)` | Убирает вариационные селекторы U+FE0E/U+FE0F и ZWJ |
| `sameEmojiValue(saved, name, identifier)` | Сравнивает сохранённое значение с реакцией: серверные — по id, юникод — по нормализованному виду |

```ts
import { sameEmojiValue } from "goemoji/discord";

sameEmojiValue("<a:blob:777>", "blob", "blob:777"); // true
sameEmojiValue("❤️", "❤", "❤"); // true
```

## Клавиатура

| Клавиша | Действие |
| --- | --- |
| `←` / `→` | Предыдущий или следующий эмодзи, когда поле поиска пустое; при вводе двигают курсор |
| `↑` / `↓` | Строка выше или ниже с выравниванием по колонке |
| `PageUp` / `PageDown` | На пять строк вверх или вниз |
| `Home` / `End` | Первый или последний эмодзи, когда поле поиска пустое |
| `Enter` | Выбрать активный эмодзи |
| `Esc` | Закрыть меню тонов, затем вызвать `onEscape` |

Фокус остаётся в поле поиска: список связан с ним через
`aria-activedescendant`, как и положено combobox. При открытом меню тонов
стрелки, `Home`, `End` и `Esc` управляют меню, а не списком. Вкладки категорий
поддерживают стрелки, `Home` и `End`.

## Стилизация

Тема задаётся CSS-переменными на `.ge-root` (или на любом родителе) и не
использует `!important`:

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `--ge-bg` | `#1e1f22` | Фон пикера |
| `--ge-panel` | `#2b2d31` | Поле поиска, кнопки |
| `--ge-surface` | `#232428` | Поповер тонов |
| `--ge-border` | `#1a1b1e` | Рамки |
| `--ge-text` | `#dbdee1` | Основной текст |
| `--ge-muted` | `#949ba4` | Подписи и заголовки секций |
| `--ge-hover` | `rgba(255, 255, 255, 0.06)` | Наведение |
| `--ge-active` | `rgba(88, 101, 242, 0.4)` | Активная ячейка |
| `--ge-accent` | `#5865f2` | Акцент, фокус, активная вкладка |
| `--ge-radius` | `6px` | Скругление углов |
| `--ge-list-height` | `320px` | Высота списка |
| `--ge-font` | системный стек | Шрифт интерфейса |
| `--ge-font-emoji` | системный эмодзи-стек | Шрифт юникод-эмодзи |

```css
.my-picker {
  --ge-accent: #f2a65a;
  --ge-list-height: 420px;
}
```

Все элементы используют классы с префиксом `ge-` (`ge-root`, `ge-search`,
`ge-list`, `ge-cell`, `ge-tabs` и т. д.), поэтому точечные правки тоже
возможны, но обычно достаточно переменных.

## Доступность

- Поле поиска — `role="combobox"` с `aria-controls` и `aria-activedescendant`,
  список — `role="listbox"`, ячейки — `role="option"` с accessible name через
  `aria-label`.
- Вкладки категорий — `tablist`/`tab` с `aria-selected`, roving `tabIndex` и
  навигацией стрелками.
- Меню тонов — `menu`/`menuitemradio` с `aria-checked`; фокус возвращается на
  кнопку при выборе и закрытии. Навигация: стрелки, `Home`, `End`, `Esc`.
- Клик вне поповера закрывает его, не перехватывая фокус.
- Анимация перехода к секции отключается при `prefers-reduced-motion: reduce`.
- Подписи по умолчанию есть для `ru` и `en`, остальные можно передать через
  `labels`.

## Производительность

Список рендерится построчно: в DOM находятся только строки из окна
виртуализации плюс несколько строк запаса. При скролле диапазон
пересчитывается в `requestAnimationFrame`, и Svelte получает новое состояние
только если окно действительно сдвинулось. Заголовки секций прилипают к
верхней границе, а клик по вкладке подсвечивает её сразу и доезжает до секции
короткой анимацией.

Поиск выполняется по массиву эмодзи в памяти (1923 записи на локаль), поэтому
выдача обновляется на каждое нажатие клавиши без задержек.

## Лицензия

Код — MIT. Названия и теги эмодзи происходят из
[emojibase](https://github.com/milesj/emojibase) (MIT) и аннотаций Unicode CLDR
(Unicode License v3); подробности — в `THIRD_PARTY_NOTICES.md`.
