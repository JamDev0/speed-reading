/**
 * localStorage operations for speed-reading app
 * Provides type-safe read/write functions with error handling and fallbacks
 */

import {
  STORAGE_KEYS,
  DEFAULT_WPM,
  DEFAULT_THUMB_ZONE_PCT,
  DEFAULT_CONTEXT_LINES,
  HAPTICS_OPTIONS,
  SCRUB_SENSITIVITY_OPTIONS,
  MIN_WPM,
  MAX_WPM,
  type HapticsOption,
  type ScrubSensitivity,
} from "./constants";

// Type definitions matching spec section 8
export interface Preferences {
  haptics: HapticsOption;
  thumbZonePct: number;
  contextLines: number;
  scrubSensitivity: ScrubSensitivity;
  wpm: number;
  chunkSize: "word" | "sentence";
  punctuationPauseEnabled: boolean;
}

export interface Stats {
  timeMs: number;
  wordsRead: number;
  avgWpm: number;
}

export interface TextHistoryItem {
  id: string;
  raw: string;
  timestamp: number;
  preview: string; // First 100 chars for display
}

export interface Bookmark {
  id: string;
  textId: string;
  wordIndex: number;
  sentenceIndex: number;
  timestamp: number;
  preview: string; // Context around bookmark
}

export interface ReadingPosition {
  textId: string;
  wordIndex: number;
  sentenceIndex: number;
  timestamp: number;
}

export interface Calibration {
  baselineWpm: number;
  stage1Accuracy: number;
  stage2Accuracy: number | null;
  finalWpm: number;
  completedAt: number;
  passageId: string;
  questionSetVersion: string;
  skipped: boolean;
}

// Default values
const DEFAULT_PREFERENCES: Preferences = {
  haptics: HAPTICS_OPTIONS[0], // "off"
  thumbZonePct: DEFAULT_THUMB_ZONE_PCT,
  contextLines: DEFAULT_CONTEXT_LINES,
  scrubSensitivity: SCRUB_SENSITIVITY_OPTIONS[1], // "medium"
  wpm: DEFAULT_WPM,
  chunkSize: "word",
  punctuationPauseEnabled: true,
};

const DEFAULT_STATS: Stats = {
  timeMs: 0,
  wordsRead: 0,
  avgWpm: 0,
};

/**
 * Check if localStorage is available
 */
function isStorageAvailable(): boolean {
  if (typeof window === "undefined") {
    return false; // SSR
  }
  try {
    const test = "__storage_test__";
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safe localStorage getItem with error handling
 */
function safeGetItem(key: string): string | null {
  if (!isStorageAvailable()) {
    return null;
  }
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn(`Failed to read from localStorage key "${key}":`, error);
    return null;
  }
}

/**
 * Safe localStorage setItem with error handling
 */
function safeSetItem(key: string, value: string): boolean {
  if (!isStorageAvailable()) {
    return false;
  }
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn(`Failed to write to localStorage key "${key}":`, error);
    return false;
  }
}

/**
 * Safe localStorage removeItem with error handling
 */
function safeRemoveItem(key: string): boolean {
  if (!isStorageAvailable()) {
    return false;
  }
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`Failed to remove localStorage key "${key}":`, error);
    return false;
  }
}

// Preferences operations
export function getPreferences(): Preferences {
  const stored = safeGetItem(STORAGE_KEYS.preferences);
  if (!stored) {
    return DEFAULT_PREFERENCES;
  }
  try {
    const parsed = JSON.parse(stored) as Partial<Preferences>;
    // Merge with defaults to handle missing fields
    return { ...DEFAULT_PREFERENCES, ...parsed };
  } catch (error) {
    console.warn("Failed to parse preferences, using defaults:", error);
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: Preferences): boolean {
  try {
    const json = JSON.stringify(prefs);
    return safeSetItem(STORAGE_KEYS.preferences, json);
  } catch (error) {
    console.warn("Failed to serialize preferences:", error);
    return false;
  }
}

// Stats operations
export function getStats(): Stats {
  const stored = safeGetItem(STORAGE_KEYS.stats);
  if (!stored) {
    return DEFAULT_STATS;
  }
  try {
    const parsed = JSON.parse(stored) as Partial<Stats>;
    return { ...DEFAULT_STATS, ...parsed };
  } catch (error) {
    console.warn("Failed to parse stats, using defaults:", error);
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: Stats): boolean {
  try {
    const json = JSON.stringify(stats);
    return safeSetItem(STORAGE_KEYS.stats, json);
  } catch (error) {
    console.warn("Failed to serialize stats:", error);
    return false;
  }
}

// Text history operations
export function getTextHistory(): TextHistoryItem[] {
  const stored = safeGetItem(STORAGE_KEYS.textHistory);
  if (!stored) {
    return [];
  }
  try {
    return JSON.parse(stored) as TextHistoryItem[];
  } catch (error) {
    console.warn("Failed to parse text history:", error);
    return [];
  }
}

export function saveTextHistory(history: TextHistoryItem[]): boolean {
  try {
    // Limit history size to prevent localStorage overflow
    const limited = history.slice(0, 100); // Keep last 100 items
    const json = JSON.stringify(limited);
    return safeSetItem(STORAGE_KEYS.textHistory, json);
  } catch (error) {
    console.warn("Failed to serialize text history:", error);
    return false;
  }
}

export function addToTextHistory(raw: string): string {
  const history = getTextHistory();
  const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const preview = raw.substring(0, 100).replace(/\n/g, " ");
  const item: TextHistoryItem = {
    id,
    raw,
    timestamp: Date.now(),
    preview,
  };
  const updated = [item, ...history.filter((h) => h.id !== id)];
  saveTextHistory(updated);
  return id;
}

export function removeFromTextHistory(id: string): boolean {
  const history = getTextHistory();
  const updated = history.filter((h) => h.id !== id);
  return saveTextHistory(updated);
}

export function clearTextHistory(): boolean {
  return safeRemoveItem(STORAGE_KEYS.textHistory);
}

// Bookmarks operations
export function getBookmarks(): Bookmark[] {
  const stored = safeGetItem(STORAGE_KEYS.bookmarks);
  if (!stored) {
    return [];
  }
  try {
    return JSON.parse(stored) as Bookmark[];
  } catch (error) {
    console.warn("Failed to parse bookmarks:", error);
    return [];
  }
}

export function saveBookmarks(bookmarks: Bookmark[]): boolean {
  try {
    const json = JSON.stringify(bookmarks);
    return safeSetItem(STORAGE_KEYS.bookmarks, json);
  } catch (error) {
    console.warn("Failed to serialize bookmarks:", error);
    return false;
  }
}

export function addBookmark(
  textId: string,
  wordIndex: number,
  sentenceIndex: number,
  preview: string
): string {
  const bookmarks = getBookmarks();
  const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const bookmark: Bookmark = {
    id,
    textId,
    wordIndex,
    sentenceIndex,
    timestamp: Date.now(),
    preview: preview.substring(0, 100),
  };
  const updated = [...bookmarks, bookmark];
  saveBookmarks(updated);
  return id;
}

export function removeBookmark(id: string): boolean {
  const bookmarks = getBookmarks();
  const updated = bookmarks.filter((b) => b.id !== id);
  return saveBookmarks(updated);
}

export function getBookmarksForText(textId: string): Bookmark[] {
  return getBookmarks().filter((b) => b.textId === textId);
}

// Reading positions operations
export function getReadingPositions(): Record<string, ReadingPosition> {
  const stored = safeGetItem(STORAGE_KEYS.readingPositions);
  if (!stored) {
    return {};
  }
  try {
    return JSON.parse(stored) as Record<string, ReadingPosition>;
  } catch (error) {
    console.warn("Failed to parse reading positions:", error);
    return {};
  }
}

export function saveReadingPositions(
  positions: Record<string, ReadingPosition>
): boolean {
  try {
    const json = JSON.stringify(positions);
    return safeSetItem(STORAGE_KEYS.readingPositions, json);
  } catch (error) {
    console.warn("Failed to serialize reading positions:", error);
    return false;
  }
}

export function saveReadingPosition(
  textId: string,
  wordIndex: number,
  sentenceIndex: number
): boolean {
  const positions = getReadingPositions();
  positions[textId] = {
    textId,
    wordIndex,
    sentenceIndex,
    timestamp: Date.now(),
  };
  return saveReadingPositions(positions);
}

export function getReadingPosition(textId: string): ReadingPosition | null {
  const positions = getReadingPositions();
  return positions[textId] || null;
}

export function clearReadingPosition(textId: string): boolean {
  const positions = getReadingPositions();
  delete positions[textId];
  return saveReadingPositions(positions);
}

// Onboarding operations
export function isOnboardingCompleted(): boolean {
  const stored = safeGetItem(STORAGE_KEYS.onboardingCompleted);
  return stored === "true";
}

export function setOnboardingCompleted(completed: boolean): boolean {
  return safeSetItem(STORAGE_KEYS.onboardingCompleted, String(completed));
}

// Calibration operations
export function getCalibration(): Calibration | null {
  const stored = safeGetItem(STORAGE_KEYS.calibration);
  if (!stored) {
    return null;
  }
  try {
    return JSON.parse(stored) as Calibration;
  } catch (error) {
    console.warn("Failed to parse calibration:", error);
    return null;
  }
}

export function setCalibration(calibration: Calibration): boolean {
  try {
    const json = JSON.stringify(calibration);
    return safeSetItem(STORAGE_KEYS.calibration, json);
  } catch (error) {
    console.warn("Failed to serialize calibration:", error);
    return false;
  }
}

export function isCalibrationCompleted(): boolean {
  const calibration = getCalibration();
  return calibration !== null && !calibration.skipped;
}

export function isCalibrationSkipped(): boolean {
  const calibration = getCalibration();
  return calibration !== null && calibration.skipped;
}

// Last active text operations
export function getLastActiveTextId(): string | null {
  const stored = safeGetItem(STORAGE_KEYS.lastActiveTextId);
  return stored || null;
}

export function setLastActiveTextId(textId: string | null): boolean {
  if (textId === null) {
    return safeRemoveItem(STORAGE_KEYS.lastActiveTextId);
  }
  return safeSetItem(STORAGE_KEYS.lastActiveTextId, textId);
}
