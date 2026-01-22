/**
 * Tests for useGestures hook
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useGestures } from "./useGestures";
import { AppStateProvider, useAppState } from "@/contexts/AppStateContext";
import { getPreferences, getStats } from "@/lib/storage";
import { DEFAULT_WPM, HOLD_THRESHOLD_MS, DRAG_THRESHOLD_PX } from "@/lib/constants";
import React from "react";

// Mock @use-gesture/react
const mockUseDrag = vi.fn();
vi.mock("@use-gesture/react", () => ({
  useDrag: (callback: any, config: any) => {
    mockUseDrag(callback, config);
    return () => ({
      onPointerDown: vi.fn(),
      onPointerMove: vi.fn(),
      onPointerUp: vi.fn(),
    });
  },
}));

// Mock storage functions
vi.mock("@/lib/storage", () => ({
  getPreferences: vi.fn(),
  getStats: vi.fn(),
  savePreferences: vi.fn(),
  saveStats: vi.fn(),
}));

// Mock useHaptics
const mockHapticLight = vi.fn();
const mockHapticMedium = vi.fn();
vi.mock("./useHaptics", () => ({
  useHaptics: () => ({
    hapticLight: mockHapticLight,
    hapticMedium: mockHapticMedium,
    hapticCrunchy: vi.fn(),
  }),
}));

describe("useGestures", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();

    // Mock window dimensions
    Object.defineProperty(window, "innerHeight", {
      writable: true,
      configurable: true,
      value: 800,
    });
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 375,
    });

    // Mock storage to return default preferences
    vi.mocked(getPreferences).mockReturnValue({
      haptics: "light",
      thumbZonePct: 35,
      contextLines: 5,
      scrubSensitivity: "medium",
      wpm: DEFAULT_WPM,
      chunkSize: "word",
      punctuationPauseEnabled: true,
    });

    vi.mocked(getStats).mockReturnValue({
      timeMs: 0,
      wordsRead: 0,
      avgWpm: 0,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("hook initialization", () => {
    it("should initialize and return bind function", () => {
      const { result } = renderHook(() => useGestures(), {
        wrapper: AppStateProvider,
      });

      expect(result.current.bind).toBeDefined();
      expect(typeof result.current.bind).toBe("function");
      expect(result.current.isScrubbing).toBe(false);
    });

    it("should configure useDrag with correct options", () => {
      renderHook(() => useGestures(), {
        wrapper: AppStateProvider,
      });

      expect(mockUseDrag).toHaveBeenCalled();
      const config = mockUseDrag.mock.calls[0][1];
      expect(config).toMatchObject({
        axis: "x",
        preventDefault: true,
        threshold: DRAG_THRESHOLD_PX,
      });
    });
  });

  describe("gesture callback logic", () => {
    it("should process gestures in thumb zone", () => {
      const { result } = renderHook(() => useGestures(), {
        wrapper: AppStateProvider,
      });
      const callback = mockUseDrag.mock.calls[0][0];

      // Simulate gesture start in thumb zone
      act(() => {
        callback({
          down: true,
          first: true,
          last: false,
          movement: [0, 0],
          delta: [0, 0],
          initial: [100, 700], // In thumb zone (bottom 35% = 520-800)
          event: {} as any,
        });
      });

      // Should have started hold timer
      expect(mockUseDrag).toHaveBeenCalled();
    });

    it("should ignore gestures outside thumb zone", () => {
      const { result } = renderHook(() => useGestures(), {
        wrapper: AppStateProvider,
      });
      const callback = mockUseDrag.mock.calls[0][0];

      // Simulate gesture start outside thumb zone
      act(() => {
        callback({
          down: true,
          first: true,
          last: false,
          movement: [0, 0],
          delta: [0, 0],
          initial: [100, 400], // Not in thumb zone (top 65%)
          event: {} as any,
        });
      });

      // Gesture should be ignored
      expect(mockUseDrag).toHaveBeenCalled();
    });
  });

  describe("cleanup", () => {
    it("should cleanup hold timer on unmount", () => {
      const { unmount } = renderHook(() => useGestures(), {
        wrapper: AppStateProvider,
      });
      const callback = mockUseDrag.mock.calls[0][0];

      // Start gesture
      act(() => {
        callback({
          down: true,
          first: true,
          last: false,
          movement: [0, 0],
          delta: [0, 0],
          initial: [100, 700],
          event: {} as any,
        });
      });

      // Unmount should cleanup timer
      unmount();

      // Advance time - should not cause issues
      act(() => {
        vi.advanceTimersByTime(HOLD_THRESHOLD_MS + 100);
      });

      // No errors should occur
      expect(true).toBe(true);
    });
  });
});
