/**
 * Tests for storage.ts
 * Tests localStorage operations with error handling
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  getPreferences,
  savePreferences,
  getStats,
  saveStats,
  getTextHistory,
  saveTextHistory,
  addToTextHistory,
  removeFromTextHistory,
  clearTextHistory,
  getBookmarks,
  saveBookmarks,
  addBookmark,
  removeBookmark,
  getBookmarksForText,
  getReadingPositions,
  saveReadingPositions,
  saveReadingPosition,
  getReadingPosition,
  clearReadingPosition,
  isOnboardingCompleted,
  setOnboardingCompleted,
  getCalibration,
  setCalibration,
  isCalibrationCompleted,
  isCalibrationSkipped,
  type Preferences,
  type Stats,
  type TextHistoryItem,
  type Bookmark,
  type ReadingPosition,
  type Calibration,
} from "./storage";
import {
  DEFAULT_WPM,
  DEFAULT_THUMB_ZONE_PCT,
  DEFAULT_CONTEXT_LINES,
} from "./constants";

describe("storage", () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  describe("Preferences", () => {
    it("should return default preferences when none stored", () => {
      const prefs = getPreferences();
      expect(prefs.wpm).toBe(DEFAULT_WPM);
      expect(prefs.thumbZonePct).toBe(DEFAULT_THUMB_ZONE_PCT);
      expect(prefs.contextLines).toBe(DEFAULT_CONTEXT_LINES);
      expect(prefs.haptics).toBe("off");
      expect(prefs.chunkSize).toBe("word");
      expect(prefs.punctuationPauseEnabled).toBe(true);
    });

    it("should save and retrieve preferences", () => {
      const prefs: Preferences = {
        haptics: "crunchy",
        thumbZonePct: 40,
        contextLines: 7,
        scrubSensitivity: "high",
        wpm: 500,
        chunkSize: "sentence",
        punctuationPauseEnabled: false,
      };
      expect(savePreferences(prefs)).toBe(true);
      const retrieved = getPreferences();
      expect(retrieved).toEqual(prefs);
    });

    it("should merge partial preferences with defaults", () => {
      const partial = { wpm: 400 };
      localStorage.setItem(
        "speed-reading-preferences",
        JSON.stringify(partial)
      );
      const prefs = getPreferences();
      expect(prefs.wpm).toBe(400);
      expect(prefs.thumbZonePct).toBe(DEFAULT_THUMB_ZONE_PCT);
      expect(prefs.contextLines).toBe(DEFAULT_CONTEXT_LINES);
    });

    it("should handle corrupted preferences gracefully", () => {
      localStorage.setItem("speed-reading-preferences", "invalid json");
      const prefs = getPreferences();
      expect(prefs.wpm).toBe(DEFAULT_WPM);
    });
  });

  describe("Stats", () => {
    it("should return default stats when none stored", () => {
      const stats = getStats();
      expect(stats.timeMs).toBe(0);
      expect(stats.wordsRead).toBe(0);
      expect(stats.avgWpm).toBe(0);
    });

    it("should save and retrieve stats", () => {
      const stats: Stats = {
        timeMs: 60000,
        wordsRead: 300,
        avgWpm: 300,
      };
      expect(saveStats(stats)).toBe(true);
      const retrieved = getStats();
      expect(retrieved).toEqual(stats);
    });

    it("should merge partial stats with defaults", () => {
      const partial = { wordsRead: 150 };
      localStorage.setItem("speed-reading-stats", JSON.stringify(partial));
      const stats = getStats();
      expect(stats.wordsRead).toBe(150);
      expect(stats.timeMs).toBe(0);
      expect(stats.avgWpm).toBe(0);
    });
  });

  describe("Text History", () => {
    it("should return empty array when no history", () => {
      expect(getTextHistory()).toEqual([]);
    });

    it("should save and retrieve text history", () => {
      const history: TextHistoryItem[] = [
        {
          id: "1",
          raw: "Test text 1",
          timestamp: 1000,
          preview: "Test text 1",
        },
        {
          id: "2",
          raw: "Test text 2",
          timestamp: 2000,
          preview: "Test text 2",
        },
      ];
      expect(saveTextHistory(history)).toBe(true);
      expect(getTextHistory()).toEqual(history);
    });

    it("should add to text history", () => {
      const id = addToTextHistory("This is a test text");
      expect(id).toBeTruthy();
      const history = getTextHistory();
      expect(history).toHaveLength(1);
      expect(history[0].raw).toBe("This is a test text");
      expect(history[0].preview).toBe("This is a test text");
    });

    it("should prepend new items to history", () => {
      addToTextHistory("First");
      addToTextHistory("Second");
      const history = getTextHistory();
      expect(history).toHaveLength(2);
      expect(history[0].raw).toBe("Second");
      expect(history[1].raw).toBe("First");
    });

    it("should remove item from history", () => {
      const id1 = addToTextHistory("First");
      const id2 = addToTextHistory("Second");
      expect(removeFromTextHistory(id1)).toBe(true);
      const history = getTextHistory();
      expect(history).toHaveLength(1);
      expect(history[0].id).toBe(id2);
    });

    it("should clear text history", () => {
      addToTextHistory("Test");
      expect(clearTextHistory()).toBe(true);
      expect(getTextHistory()).toEqual([]);
    });

    it("should limit history to 100 items", () => {
      for (let i = 0; i < 150; i++) {
        addToTextHistory(`Text ${i}`);
      }
      const history = getTextHistory();
      expect(history.length).toBeLessThanOrEqual(100);
    });

    it("should truncate preview to 100 chars", () => {
      const longText = "a".repeat(200);
      addToTextHistory(longText);
      const history = getTextHistory();
      expect(history[0].preview.length).toBeLessThanOrEqual(100);
    });
  });

  describe("Bookmarks", () => {
    it("should return empty array when no bookmarks", () => {
      expect(getBookmarks()).toEqual([]);
    });

    it("should save and retrieve bookmarks", () => {
      const bookmarks: Bookmark[] = [
        {
          id: "1",
          textId: "text1",
          wordIndex: 10,
          sentenceIndex: 2,
          timestamp: 1000,
          preview: "Preview",
        },
      ];
      expect(saveBookmarks(bookmarks)).toBe(true);
      expect(getBookmarks()).toEqual(bookmarks);
    });

    it("should add bookmark", () => {
      const id = addBookmark("text1", 5, 1, "Context preview text");
      expect(id).toBeTruthy();
      const bookmarks = getBookmarks();
      expect(bookmarks).toHaveLength(1);
      expect(bookmarks[0].textId).toBe("text1");
      expect(bookmarks[0].wordIndex).toBe(5);
      expect(bookmarks[0].sentenceIndex).toBe(1);
    });

    it("should remove bookmark", () => {
      const id1 = addBookmark("text1", 5, 1, "Preview 1");
      const id2 = addBookmark("text1", 10, 2, "Preview 2");
      expect(removeBookmark(id1)).toBe(true);
      const bookmarks = getBookmarks();
      expect(bookmarks).toHaveLength(1);
      expect(bookmarks[0].id).toBe(id2);
    });

    it("should get bookmarks for specific text", () => {
      addBookmark("text1", 5, 1, "Preview");
      addBookmark("text2", 10, 2, "Preview");
      addBookmark("text1", 15, 3, "Preview");
      const bookmarks = getBookmarksForText("text1");
      expect(bookmarks).toHaveLength(2);
      expect(bookmarks.every((b) => b.textId === "text1")).toBe(true);
    });
  });

  describe("Reading Positions", () => {
    it("should return empty object when no positions", () => {
      expect(getReadingPositions()).toEqual({});
    });

    it("should save and retrieve reading position", () => {
      expect(saveReadingPosition("text1", 20, 3)).toBe(true);
      const position = getReadingPosition("text1");
      expect(position).not.toBeNull();
      expect(position?.wordIndex).toBe(20);
      expect(position?.sentenceIndex).toBe(3);
      expect(position?.textId).toBe("text1");
    });

    it("should return null for non-existent position", () => {
      expect(getReadingPosition("nonexistent")).toBeNull();
    });

    it("should update existing position", () => {
      saveReadingPosition("text1", 10, 1);
      saveReadingPosition("text1", 25, 4);
      const position = getReadingPosition("text1");
      expect(position?.wordIndex).toBe(25);
      expect(position?.sentenceIndex).toBe(4);
    });

    it("should clear reading position", () => {
      saveReadingPosition("text1", 10, 1);
      expect(clearReadingPosition("text1")).toBe(true);
      expect(getReadingPosition("text1")).toBeNull();
    });

    it("should save and retrieve multiple positions", () => {
      saveReadingPosition("text1", 10, 1);
      saveReadingPosition("text2", 20, 2);
      const positions = getReadingPositions();
      expect(Object.keys(positions)).toHaveLength(2);
      expect(positions["text1"]?.wordIndex).toBe(10);
      expect(positions["text2"]?.wordIndex).toBe(20);
    });
  });

  describe("Onboarding", () => {
    it("should return false when onboarding not completed", () => {
      expect(isOnboardingCompleted()).toBe(false);
    });

    it("should save and retrieve onboarding status", () => {
      expect(setOnboardingCompleted(true)).toBe(true);
      expect(isOnboardingCompleted()).toBe(true);
      expect(setOnboardingCompleted(false)).toBe(true);
      expect(isOnboardingCompleted()).toBe(false);
    });
  });

  describe("Error Handling", () => {
    it("should handle localStorage errors gracefully", () => {
      // Mock localStorage to throw error
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = vi.fn(() => {
        throw new Error("QuotaExceededError");
      });

      expect(savePreferences(getPreferences())).toBe(false);
      expect(getPreferences().wpm).toBe(DEFAULT_WPM); // Should return defaults

      Storage.prototype.setItem = originalSetItem;
    });

    it("should handle JSON parse errors gracefully", () => {
      localStorage.setItem("speed-reading-preferences", "invalid json {");
      const prefs = getPreferences();
      expect(prefs.wpm).toBe(DEFAULT_WPM);
    });

    it("should handle missing localStorage (SSR)", () => {
      const originalWindow = global.window;
      // @ts-expect-error - intentionally removing window for SSR test
      global.window = undefined;

      const prefs = getPreferences();
      expect(prefs.wpm).toBe(DEFAULT_WPM);

      global.window = originalWindow;
    });
  });

  describe("Calibration", () => {
    it("should return null when no calibration stored", () => {
      const calibration = getCalibration();
      expect(calibration).toBeNull();
    });

    it("should save and retrieve calibration", () => {
      const calibration: Calibration = {
        baselineWpm: 300,
        stage1Accuracy: 0.75,
        stage2Accuracy: 0.875,
        finalWpm: 330,
        completedAt: Date.now(),
        passageId: "origins-of-reading-v1",
        questionSetVersion: "v1",
        skipped: false,
      };

      const saved = setCalibration(calibration);
      expect(saved).toBe(true);

      const retrieved = getCalibration();
      expect(retrieved).not.toBeNull();
      expect(retrieved?.baselineWpm).toBe(300);
      expect(retrieved?.stage1Accuracy).toBe(0.75);
      expect(retrieved?.stage2Accuracy).toBe(0.875);
      expect(retrieved?.finalWpm).toBe(330);
      expect(retrieved?.skipped).toBe(false);
    });

    it("should handle skipped calibration", () => {
      const calibration: Calibration = {
        baselineWpm: 300,
        stage1Accuracy: 0,
        stage2Accuracy: null,
        finalWpm: 300,
        completedAt: Date.now(),
        passageId: "origins-of-reading-v1",
        questionSetVersion: "v1",
        skipped: true,
      };

      setCalibration(calibration);

      expect(isCalibrationSkipped()).toBe(true);
      expect(isCalibrationCompleted()).toBe(false);
    });

    it("should handle completed calibration", () => {
      const calibration: Calibration = {
        baselineWpm: 300,
        stage1Accuracy: 0.75,
        stage2Accuracy: 0.875,
        finalWpm: 330,
        completedAt: Date.now(),
        passageId: "origins-of-reading-v1",
        questionSetVersion: "v1",
        skipped: false,
      };

      setCalibration(calibration);

      expect(isCalibrationCompleted()).toBe(true);
      expect(isCalibrationSkipped()).toBe(false);
    });

    it("should handle corrupted calibration data", () => {
      localStorage.setItem("speed-reading-calibration", "invalid json");

      const calibration = getCalibration();
      expect(calibration).toBeNull();
    });

    it("should handle SSR (no window)", () => {
      const originalWindow = global.window;
      // @ts-expect-error - intentionally removing window for SSR test
      global.window = undefined;

      const calibration = getCalibration();
      expect(calibration).toBeNull();

      global.window = originalWindow;
    });
  });
});
