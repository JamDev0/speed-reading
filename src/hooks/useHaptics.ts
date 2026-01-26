/**
 * React hook for haptic feedback using Web Vibration API
 * Provides haptic patterns (light, medium, crunchy) that respect user preferences
 */

"use client";

import { useCallback } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import { HAPTIC_PATTERNS, type HapticsOption } from "@/lib/constants";

/**
 * Check if Vibration API is available in the current environment
 * Exported for use in UI components to disable haptics options when unsupported
 */
export function isVibrationSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "navigator" in window &&
    "vibrate" in navigator &&
    typeof navigator.vibrate === "function"
  );
}

/**
 * Hook to provide haptic feedback functions
 * Respects user preference (off/light/crunchy) and only triggers when enabled
 * 
 * @returns Object with haptic feedback functions: hapticLight, hapticMedium, hapticCrunchy
 */
export function useHaptics() {
  const { state } = useAppState();
  const { haptics } = state.prefs;

  /**
   * Trigger light haptic feedback (10-20ms, using 15ms)
   * Used for: tap, play/pause, jump back
   */
  const hapticLight = useCallback(() => {
    if (haptics === "off" || !isVibrationSupported()) {
      return;
    }

    try {
      navigator.vibrate(HAPTIC_PATTERNS.light);
    } catch (error) {
      // Silently fail if vibration is not supported or fails
      // This can happen on devices that don't support vibration
      console.warn("Haptic feedback failed:", error);
    }
  }, [haptics]);

  /**
   * Trigger medium haptic feedback (30-40ms, using 35ms)
   * Used for: scrub entry/exit
   */
  const hapticMedium = useCallback(() => {
    if (haptics === "off" || !isVibrationSupported()) {
      return;
    }

    try {
      navigator.vibrate(HAPTIC_PATTERNS.medium);
    } catch (error) {
      // Silently fail if vibration is not supported or fails
      console.warn("Haptic feedback failed:", error);
    }
  }, [haptics]);

  /**
   * Trigger crunchy haptic feedback (short double pulse [12, 8, 12])
   * Used for: slightly sharper feedback on state changes
   */
  const hapticCrunchy = useCallback(() => {
    if (haptics === "off" || !isVibrationSupported()) {
      return;
    }

    try {
      navigator.vibrate(HAPTIC_PATTERNS.crunchy);
    } catch (error) {
      // Silently fail if vibration is not supported or fails
      console.warn("Haptic feedback failed:", error);
    }
  }, [haptics]);

  return {
    hapticLight,
    hapticMedium,
    hapticCrunchy,
  };
}
