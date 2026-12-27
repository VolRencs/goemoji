# Changelog

Формат: [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/),
версии — [Semantic Versioning](https://semver.org/lang/ru/).

## [2.0.0] — 2026-12-27

### Изменено

- Проект переведён с React на Svelte 5.63: `EmojiPicker` и `EmojiList` теперь
  `.svelte`-компоненты на рунах, `useEmojiData` вынесен в
  `useEmojiData.svelte.ts`, peer-зависимость — `svelte` вместо `react`.
- Инструменты проекта полностью переведены на Bun 1.5: `bun.lock` вместо
  `pnpm-lock.yaml`, `packageManager: bun@1.5.0`, скрипты запускаются через
  `bun --bun`, тесты переписаны на `bun:test`, JSON-сборка, size-budget и smoke
  используют Bun API (`Bun.file`, `Bun.write`, `Bun.gzipSync`, `Bun.Glob`),
  CI и Release — на `oven-sh/setup-bun`, упаковка — `bun pm pack`.
- Сборка переведена на `@sveltejs/package` 4: рантайм в `dist/src`, объявления
  в `dist/types`; demo использует `@sveltejs/vite-plugin-svelte`, проверка типов
  — `svelte-check` с TypeScript 6 (TypeScript 7 остаётся внутренней
  зависимостью `@sveltejs/package`). `tsdown` больше не используется.
  Декларации лежат в `types/*.d.ts` и копируются скриптом `scripts/build.ts`
  (`svelte-package --no-types`): content-mapper TypeScript 7 в dts-режиме не
  работает под Bun, а TypeScript 6 в `svelte-check` обходится без него.
- `useEmojiData(load)` больше не принимает массив `deps`: загрузчик
  перезапускается при изменении реактивных значений, прочитанных внутри `load`.
  Возвращается объект с реактивными геттерами `data`, `error`, `loading`
  (деструктурировать его не нужно).
- `src/storage.ts` — общие localStorage-хелперы для «Недавних» и тона кожи.
- Smoke-тест рендерит собранный пакет через SSR Svelte; бюджет размера считает
  `.svelte`-компоненты и JS-модули из `dist/src`.
- README и README.ru переписаны под Svelte 5 и Bun.

### Совместимость

- Пропсы `EmojiPicker`, классы `ge-*`, CSS-переменные `--ge-*`, формат `data`
  v1 и `goemoji/discord` не изменились; `goemoji/discord` по-прежнему не зависит
  от фреймворка.
- Для использования в GOPlay.bot нужно обновить зависимость до `v2.0.0` и
  переписать вызовы `useEmojiData` под Svelte 5 (см. README).

## [1.0.0] — 2026-12-13

### Изменено

- Минимальные версии: React 19.3 и Node.js 26.13.1. `useEmojiData` переведён
  на `useEffectEvent` и больше не хранит функцию загрузки в отдельном ref.
- Обновлены инструменты: `tsdown` и `@tsdown/css` 0.23.10, Vite 8.4.2,
  `@types/node` 26.6.12, `@types/react` 19.3.3, pnpm 12.29.0.
- Типы собираются Oxc по `isolatedDeclarations`: сборка больше не зависит от
  устаревшего tsgo-бэкенда TypeScript 7.0.
- Внутренняя чистка: убраны лишние `useCallback`-обёртки, дублирование меню
  тонов кожи и localStorage-хелперов, упрощены раскладка и поиск.
- CSS переведён на современный синтаксис `rgb(... / ...)`; классы `ge-*` и
  переменные `--ge-*` не изменились.

### Совместимость

- Релиз распространяется через GitHub Releases, без публикации в npm.
- Публичный API, разметка, CSS-классы/переменные и формат `data` v1 остались
  прежними. GOPlay.bot продолжит работать после обновления зависимости до
  `github:VolRencs/goemoji#v1.0.0`.

## [0.3.1] — 2026-10-28

### Добавлено

- `goemoji/discord`: `stripVariationSelectors`, `toDiscordEmoji` и
  `toDiscordReaction` — общие преобразования для Discord-компонентов и реакций.
- Проп `autoFocus` у `EmojiPicker`.
- Подписи `categories` и `defaultTone` в `Labels`.

### Изменено

- Данные пересобраны из `emojibase-data` 18.0.0: 1923 эмодзи, обновлённые
  названия и теги. Часть значений больше не содержит избыточный `FE0F`.
- `customEmojiUrl` по умолчанию использует размер 64 и приводит запрошенный
  размер к степени двойки, как требует Discord CDN.
- `tsdown` и `@tsdown/css` обновлены до 0.23.3 для сборки с TypeScript 7.

### Исправлено

- Сборка d.ts с TypeScript 7 и `pnpm install` через `prepare`.
- `pnpm check` больше не зависит от уже собранного `dist`.
- Поиск по тегам теперь регистронезависимый (`Дракула`, `OK`, `Christmas`).
- `parseEmojiData` отвергает дробные и NaN-индексы категорий.
- localStorage-состояние читается после монтирования — без hydration mismatch.
- `←/→/Home/End` не мешают редактированию поиска и работе IME.
- Анимация прокрутки отменяется при смене запроса, данных или выборе.
- Клик по вкладке в коротком списке сохраняет правильную подсветку.
- Старые значения «Недавних» с `FE0F` продолжают находиться после обновления
  данных.
- Ячейки списка получили accessible name; вкладки — корректную подпись,
  `aria-controls` и roving `tabIndex`.

## [0.3.0] — 2026-09-25

### Добавлено

- `useEmojiData` возвращает `loading` и сбрасывает данные при смене `deps`.
- Меню тонов кожи управляется с клавиатуры (стрелки, Home/End, Escape).

### Исправлено

- `columns <= 0` больше не зацикливает раскладку сетки; некорректные
  `columns` и `cellSize` приводятся к безопасным значениям.
- `sameEmojiValue` больше не путает id серверного эмодзи с его суффиксом.
- Смена `recentKey` перечитывает «Недавние» из localStorage.
- Активная ячейка сбрасывается при смене данных и раскладки.
- Escape закрывает открытое меню тонов, не закрывая весь пикер.
- Анимация скролла учитывает `prefers-reduced-motion`.
- `customEmojiUrl` клампит размер картинки к диапазону Discord.

## [0.2.0] — 2026-09-22

### Изменено

- Секция и вкладка серверных эмодзи переехали в начало списка.
- Вкладки категорий помещаются в одну строку.
- Фон поповера тонов кожи сделан непрозрачным.

### Производительность

- Плавный доезд до секции вместо нативного `scroll-behavior: smooth`.
- Окно виртуализации пересчитывается в rAF, перерисовка — только при сдвиге.

## [0.1.0] — 2026-09-22

Первый выпуск: виртуализированный эмодзи-пикер на React с вкладками категорий,
поиском по названиям и тегам, тонами кожи, «Недавними» и серверными эмодзи Discord.
Словари ru/en собраны из emojibase-data.

[2.0.0]: https://github.com/VolRencs/goemoji/releases/tag/v2.0.0
[1.0.0]: https://github.com/VolRencs/goemoji/releases/tag/v1.0.0
[0.3.1]: https://github.com/VolRencs/goemoji/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/VolRencs/goemoji/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/VolRencs/goemoji/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/VolRencs/goemoji/releases/tag/v0.1.0
