import type { SkinTone } from "./data.js";

export declare const TONE_STORAGE_KEY = "goemoji:tone";
export declare const DEFAULT_RECENT_KEY = "goemoji:recent";
export declare const MAX_RECENT = 24;
export declare function readRecent(key: string): string[];
export declare function writeRecent(key: string, values: string[]): void;
export declare function readTone(): SkinTone;
export declare function writeTone(tone: SkinTone): void;
