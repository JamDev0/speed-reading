/**
 * Tests for AppStateContext
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { AppStateProvider, useAppState } from "./AppStateContext";
import { getPreferences, getStats, savePreferences, saveStats } from "@/lib/storage";
import { DEFAULT_WPM } from "@/lib/constants";
import React from "react";

// Mock storage functions
vi.mock("@/lib/storage", () => ({
  getPreferences: vi.fn(),
  getStats: vi.fn(),
  savePreferences: vi.fn(),
  saveStats: vi.fn(),
}));

describe("AppStateContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getPreferences as ReturnType<typeof vi.fn>).mockReturnValue({
      haptics: "off",
      thumbZonePct: 35,
      contextLines: 5,
      scrubSensitivity: "medium",
      wpm: DEFAULT_WPM,
      chunkSize: "word",
      punctuationPauseEnabled: true,
    });
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 0,
      wordsRead: 0,
      avgWpm: 0,
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <AppStateProvider>{children}</AppStateProvider>
  );

  describe("Initialization", () => {
    it("should initialize with default state", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      expect(result.current.state.playback.status).toBe("idle");
      expect(result.current.state.playback.wpm).toBe(DEFAULT_WPM);
      expect(result.current.state.position.wordIndex).toBe(0);
      expect(result.current.state.text.raw).toBe("");
    });

    it("should load preferences from localStorage on mount", () => {
      const customPrefs = {
        haptics: "light" as const,
        thumbZonePct: 40,
        contextLines: 7,
        scrubSensitivity: "high" as const,
        wpm: 400,
        chunkSize: "sentence" as const,
        punctuationPauseEnabled: false,
      };
      (getPreferences as ReturnType<typeof vi.fn>).mockReturnValue(customPrefs);

      const { result } = renderHook(() => useAppState(), { wrapper });

      expect(result.current.state.prefs).toEqual(customPrefs);
      expect(result.current.state.playback.wpm).toBe(400);
    });

    it("should load stats from localStorage on mount", () => {
      const customStats = {
        timeMs: 5000,
        wordsRead: 100,
        avgWpm: 250,
      };
      (getStats as ReturnType<typeof vi.fn>).mockReturnValue(customStats);

      const { result } = renderHook(() => useAppState(), { wrapper });

      expect(result.current.state.stats).toEqual(customStats);
    });
  });

  describe("Playback actions", () => {
    it("should update playback status", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setStatus("playing");
      });

      expect(result.current.state.playback.status).toBe("playing");
    });

    it("should update WPM and sync with prefs", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setWpm(500);
      });

      expect(result.current.state.playback.wpm).toBe(500);
      expect(result.current.state.prefs.wpm).toBe(500);
    });

    it("should update chunk size and sync with prefs", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setChunkSize("sentence");
      });

      expect(result.current.state.playback.chunkSize).toBe("sentence");
      expect(result.current.state.prefs.chunkSize).toBe("sentence");
    });

    it("should update punctuation pause and sync with prefs", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setPunctuationPause(false);
      });

      expect(result.current.state.playback.punctuationPauseEnabled).toBe(false);
      expect(result.current.state.prefs.punctuationPauseEnabled).toBe(false);
    });

    it("should update multiple playback properties at once", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.updatePlayback({
          status: "scrubbing",
          wpm: 600,
        });
      });

      expect(result.current.state.playback.status).toBe("scrubbing");
      expect(result.current.state.playback.wpm).toBe(600);
    });
  });

  describe("Position actions", () => {
    it("should update word index", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setWordIndex(10);
      });

      expect(result.current.state.position.wordIndex).toBe(10);
    });

    it("should update sentence index", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setSentenceIndex(5);
      });

      expect(result.current.state.position.sentenceIndex).toBe(5);
    });

    it("should push to history stack", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setWordIndex(10);
        result.current.pushHistory(10);
        result.current.setWordIndex(20);
        result.current.pushHistory(20);
      });

      expect(result.current.state.position.history).toEqual([10, 20]);
    });

    it("should pop from history stack and restore word index", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setWordIndex(10);
        result.current.pushHistory(10);
        result.current.setWordIndex(20);
        result.current.pushHistory(20);
        result.current.setWordIndex(30);
      });

      expect(result.current.state.position.wordIndex).toBe(30);

      act(() => {
        result.current.popHistory();
      });

      expect(result.current.state.position.wordIndex).toBe(20);
      expect(result.current.state.position.history).toEqual([10]);
    });

    it("should reset position", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setWordIndex(10);
        result.current.setSentenceIndex(5);
        result.current.pushHistory(10);
      });

      act(() => {
        result.current.resetPosition();
      });

      expect(result.current.state.position.wordIndex).toBe(0);
      expect(result.current.state.position.sentenceIndex).toBe(0);
      expect(result.current.state.position.history).toEqual([]);
    });

    it("should update multiple position properties at once", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.updatePosition({
          wordIndex: 15,
          sentenceIndex: 3,
        });
      });

      expect(result.current.state.position.wordIndex).toBe(15);
      expect(result.current.state.position.sentenceIndex).toBe(3);
    });
  });

  describe("Text actions", () => {
    it("should set text and reset position", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      const textState = {
        raw: "Hello world. This is a test.",
        tokens: ["Hello", "world.", "This", "is", "a", "test."],
        sentenceStarts: [0, 2],
        punctuation: ["", ".", "", "", "", "."],
        lineMap: ["Hello world.", "This is a test."],
      };

      const textStateWithId = { ...textState, id: null };
      act(() => {
        result.current.setText(textStateWithId);
      });

      expect(result.current.state.text).toEqual(textStateWithId);
      expect(result.current.state.position.wordIndex).toBe(0);
      expect(result.current.state.position.sentenceIndex).toBe(0);
      expect(result.current.state.position.history).toEqual([]);
    });

    it("should clear text and reset position", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.setText({
          id: null,
          raw: "Test text",
          tokens: ["Test", "text"],
          sentenceStarts: [0],
          punctuation: ["", ""],
          lineMap: ["Test text"],
        });
        result.current.setWordIndex(5);
      });

      act(() => {
        result.current.clearText();
      });

      expect(result.current.state.text.raw).toBe("");
      expect(result.current.state.text.tokens).toEqual([]);
      expect(result.current.state.position.wordIndex).toBe(0);
    });

    it("should update text properties", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.updateText({
          tokens: ["New", "tokens"],
          sentenceStarts: [0, 1],
        });
      });

      expect(result.current.state.text.tokens).toEqual(["New", "tokens"]);
      expect(result.current.state.text.sentenceStarts).toEqual([0, 1]);
    });
  });

  describe("Preferences actions", () => {
    it("should update preferences", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.updatePrefs({
          haptics: "light",
          thumbZonePct: 40,
        });
      });

      expect(result.current.state.prefs.haptics).toBe("light");
      expect(result.current.state.prefs.thumbZonePct).toBe(40);
    });

    it("should sync playback state when prefs change", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.updatePrefs({
          wpm: 500,
          chunkSize: "sentence",
          punctuationPauseEnabled: false,
        });
      });

      expect(result.current.state.playback.wpm).toBe(500);
      expect(result.current.state.playback.chunkSize).toBe("sentence");
      expect(result.current.state.playback.punctuationPauseEnabled).toBe(false);
    });

    it("should persist preferences to localStorage", async () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      // Wait for initialization
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      act(() => {
        result.current.updatePrefs({
          haptics: "light",
        });
      });

      // Wait for persistence effect
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(savePreferences).toHaveBeenCalledWith(
        expect.objectContaining({
          haptics: "light",
        })
      );
    });
  });

  describe("Stats actions", () => {
    it("should update stats", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.updateStats({
          timeMs: 10000,
          wordsRead: 200,
          avgWpm: 300,
        });
      });

      expect(result.current.state.stats.timeMs).toBe(10000);
      expect(result.current.state.stats.wordsRead).toBe(200);
      expect(result.current.state.stats.avgWpm).toBe(300);
    });

    it("should reset stats", () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      act(() => {
        result.current.updateStats({
          timeMs: 10000,
          wordsRead: 200,
        });
      });

      act(() => {
        result.current.resetStats();
      });

      expect(result.current.state.stats.timeMs).toBe(0);
      expect(result.current.state.stats.wordsRead).toBe(0);
      expect(result.current.state.stats.avgWpm).toBe(0);
    });

    it("should persist stats to localStorage", async () => {
      const { result } = renderHook(() => useAppState(), { wrapper });

      // Wait for initialization
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      act(() => {
        result.current.updateStats({
          wordsRead: 100,
        });
      });

      // Wait for persistence effect
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(saveStats).toHaveBeenCalledWith(
        expect.objectContaining({
          wordsRead: 100,
        })
      );
    });
  });

  describe("Error handling", () => {
    it("should throw error when used outside provider", () => {
      // Suppress console.error for this test
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      expect(() => {
        renderHook(() => useAppState());
      }).toThrow("useAppState must be used within an AppStateProvider");

      consoleSpy.mockRestore();
    });
  });
});
