import { SKIN_TONES, type SkinTone } from "./data.ts";
import { stripVariationSelectors } from "./discord.ts";

export const TONE_STORAGE_KEY = "goemoji:tone";
export const DEFAULT_RECENT_KEY = "goemoji:recent";
export const MAX_RECENT = 24;

type StorageLike = Pick<Storage, "getItem" | "setItem">;

function storage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readStorage(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    storage()?.setItem(key, value);
  } catch {
  }
}

export function readRecent(key: string): string[] {
  const raw = readStorage(key);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const values = parsed
      .filter((value): value is string => typeof value === "string")
      .map(stripVariationSelectors)
      .filter((value) => value.length > 0);
    return [...new Set(values)].slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

export function writeRecent(key: string, values: string[]): void {
  writeStorage(key, JSON.stringify(values));
}

const SKIN_TONE_NAMES: ReadonlySet<string> = new Set(["none", ...SKIN_TONES]);

function isSkinTone(value: string): value is SkinTone {
  return SKIN_TONE_NAMES.has(value);
}

export function readTone(): SkinTone {
  const raw = readStorage(TONE_STORAGE_KEY);
  return raw !== null && isSkinTone(raw) ? raw : "none";
}

export function writeTone(tone: SkinTone): void {
  writeStorage(TONE_STORAGE_KEY, tone);
}
