/**
 * Tests for useHaptics hook
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useHaptics } from "./useHaptics";
import { AppStateProvider } from "@/contexts/AppStateContext";
import { getPreferences, getStats } from "@/lib/storage";
import { HAPTIC_PATTERNS } from "@/lib/constants";
import React from "react";

// Mock storage functions
vi.mock("@/lib/storage", () => ({
  getPreferences: vi.fn(),
  getStats: vi.fn(),
  savePreferences: vi.fn(),
  saveStats: vi.fn(),
}));

// Mock navigator.vibrate
const mockVibrate = vi.fn();
const originalNavigator = global.navigator;

describe("useHaptics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Reset navigator mock
    global.navigator = {
      ...originalNavigator,
      vibrate: mockVibrate,
    } as Navigator;

    // Mock storage to return default preferences
    vi.mocked(getPreferences).mockReturnValue({
      haptics: "off",
      thumbZonePct: 35,
      contextLines: 5,
      scrubSensitivity: "medium",
      wpm: 300,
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
    global.navigator = originalNavigator;
  });

  describe("hapticLight", () => {
    it("should trigger light vibration when haptics is 'light'", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "light",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticLight();
      });

      expect(mockVibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.light);
    });

    it("should trigger light vibration when haptics is 'crunchy'", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "crunchy",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticLight();
      });

      expect(mockVibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.light);
    });

    it("should not trigger vibration when haptics is 'off'", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "off",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticLight();
      });

      expect(mockVibrate).not.toHaveBeenCalled();
    });

    it("should not trigger vibration when navigator.vibrate is not available", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "light",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      // Remove vibrate from navigator
      const navigatorWithoutVibrate = {
        ...originalNavigator,
      };
      delete (navigatorWithoutVibrate as any).vibrate;
      global.navigator = navigatorWithoutVibrate as Navigator;

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticLight();
      });

      expect(mockVibrate).not.toHaveBeenCalled();
    });
  });

  describe("hapticMedium", () => {
    it("should trigger medium vibration when haptics is 'light'", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "light",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticMedium();
      });

      expect(mockVibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.medium);
    });

    it("should trigger medium vibration when haptics is 'crunchy'", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "crunchy",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticMedium();
      });

      expect(mockVibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.medium);
    });

    it("should not trigger vibration when haptics is 'off'", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "off",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticMedium();
      });

      expect(mockVibrate).not.toHaveBeenCalled();
    });
  });

  describe("hapticCrunchy", () => {
    it("should trigger crunchy vibration when haptics is 'crunchy'", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "crunchy",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticCrunchy();
      });

      expect(mockVibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.crunchy);
    });

    it("should trigger crunchy vibration when haptics is 'light'", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "light",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticCrunchy();
      });

      expect(mockVibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.crunchy);
    });

    it("should not trigger vibration when haptics is 'off'", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "off",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticCrunchy();
      });

      expect(mockVibrate).not.toHaveBeenCalled();
    });
  });

  describe("error handling", () => {
    it("should handle vibration errors gracefully", () => {
      vi.mocked(getPreferences).mockReturnValue({
        haptics: "light",
        thumbZonePct: 35,
        contextLines: 5,
        scrubSensitivity: "medium",
        wpm: 300,
        chunkSize: "word",
        punctuationPauseEnabled: true,
      });

      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      mockVibrate.mockImplementation(() => {
        throw new Error("Vibration failed");
      });

      const { result } = renderHook(() => useHaptics(), {
        wrapper: AppStateProvider,
      });

      act(() => {
        result.current.hapticLight();
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        "Haptic feedback failed:",
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });
  });
});
