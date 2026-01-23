/**
 * React hook for gesture detection and scrubbing
 * Handles press-to-play, hold-to-scrub, and thumb zone detection using @use-gesture/react
 * 
 * Features:
 * - Press-to-play: hold to play, release to pause (no toggle)
 * - Hold-to-scrub with threshold (160ms)
 * - Horizontal drag threshold (12px) for scrub activation
 * - Thumb zone detection (bottom thumbZonePct%)
 * - Word-by-word scrubbing based on drag distance
 * - Haptic feedback integration
 */

"use client";

import { useCallback, useRef, useEffect } from "react";
import { useDrag } from "@use-gesture/react";
import { useAppState } from "@/contexts/AppStateContext";
import { useHaptics } from "@/hooks/useHaptics";
import {
  HOLD_THRESHOLD_MS,
  DRAG_THRESHOLD_PX,
  MIN_WPM,
  MAX_WPM,
} from "@/lib/constants";

/**
 * Check if a Y coordinate is within the thumb zone
 * @param y - Y coordinate (from top of viewport)
 * @param viewportHeight - Viewport height in pixels
 * @param thumbZonePct - Thumb zone percentage (25-45%)
 * @returns true if Y is in thumb zone
 */
function isInThumbZone(
  y: number,
  viewportHeight: number,
  thumbZonePct: number
): boolean {
  const thumbZoneStart = viewportHeight * (1 - thumbZonePct / 100);
  return y >= thumbZoneStart;
}

/**
 * Calculate scrub sensitivity multiplier based on user preference
 * @param sensitivity - "low" | "medium" | "high"
 * @returns Multiplier for drag distance (higher = more sensitive)
 */
function getScrubSensitivityMultiplier(
  sensitivity: "low" | "medium" | "high"
): number {
  switch (sensitivity) {
    case "low":
      return 0.5;
    case "medium":
      return 1.0;
    case "high":
      return 1.5;
    default:
      return 1.0;
  }
}

/**
 * Apply acceleration curve to drag distance for smooth scrubbing
 * Small drags = precise (linear), larger drags = faster (exponential)
 * @param dragDistance - Raw horizontal drag distance in pixels
 * @returns Adjusted drag distance with acceleration curve applied
 */
function applyScrubAcceleration(dragDistance: number): number {
  const absDistance = Math.abs(dragDistance);
  const sign = dragDistance >= 0 ? 1 : -1;
  
  // Acceleration curve: small movements stay linear, larger movements accelerate
  // Threshold: 50px - below this, linear; above this, apply acceleration
  const threshold = 50;
  
  if (absDistance <= threshold) {
    // Linear for small movements (precise control)
    return dragDistance;
  } else {
    // Exponential acceleration for larger movements
    // Formula: threshold + (distance - threshold) * acceleration_factor
    // acceleration_factor increases with distance: 1.0 + (distance - threshold) / 200
    const excess = absDistance - threshold;
    const accelerationFactor = 1.0 + excess / 200;
    const acceleratedDistance = threshold + excess * accelerationFactor;
    return sign * acceleratedDistance;
  }
}

/**
 * Calculate word index change based on drag distance, WPM, and chunk size
 * @param dragDistance - Horizontal drag distance in pixels
 * @param wpm - Words per minute
 * @param chunkSize - "word" | "sentence"
 * @param sensitivity - Scrub sensitivity multiplier
 * @param tokensLength - Total number of tokens
 * @returns Change in word index (positive for forward, negative for backward)
 */
function calculateWordIndexChange(
  dragDistance: number,
  wpm: number,
  chunkSize: "word" | "sentence",
  sensitivity: number,
  tokensLength: number
): number {
  // Apply acceleration curve for smooth scrubbing
  const acceleratedDistance = applyScrubAcceleration(dragDistance);
  
  // Base movement rate: pixels per word
  // Higher WPM = faster reading = more pixels needed per word
  // Normalize to ~50px per word at 300 WPM
  const basePixelsPerWord = (wpm / 300) * 50;
  const adjustedPixelsPerWord = basePixelsPerWord / sensitivity;

  // Calculate word change
  let wordChange = Math.round(acceleratedDistance / adjustedPixelsPerWord);

  // For sentence chunk size, round to nearest sentence boundary
  // (This will be handled by the component using this hook)
  if (chunkSize === "sentence") {
    // Still move word-by-word, but UI can snap to sentences
    wordChange = Math.round(wordChange);
  }

  return wordChange;
}

/**
 * Hook for gesture detection and scrubbing
 * Returns gesture handlers and state for tap, hold, and drag interactions
 * 
 * @returns Object with gesture bind function and gesture state
 */
export function useGestures() {
  const { state, setStatus, setWordIndex, setSentenceIndex } = useAppState();
  const { hapticLight, hapticMedium } = useHaptics();

  const {
    playback,
    position,
    text,
    prefs,
  } = state;
  const { status, wpm, chunkSize } = playback;
  const { wordIndex } = position;
  const { tokens, sentenceStarts } = text;
  const { thumbZonePct, scrubSensitivity } = prefs;

  // Refs to track gesture state
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);
  const playTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isScrubbingRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);
  const startWordIndexRef = useRef<number>(0);
  const startDragXRef = useRef<number>(0);
  const lastWordIndexRef = useRef<number>(0);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      if (playTimerRef.current) {
        clearTimeout(playTimerRef.current);
        playTimerRef.current = null;
      }
    };
  }, []);

  // Start playback after hold threshold (press-to-play)
  const startPlayback = useCallback(() => {
    // Use ref to check current scrubbing state (always latest)
    if (!isScrubbingRef.current) {
      setStatus("playing");
      hapticLight();
      isPlayingRef.current = true;
    }
  }, [setStatus, hapticLight]);

  // Stop playback (release pause)
  const stopPlayback = useCallback(() => {
    // Use ref to check current scrubbing state (always latest)
    if (!isScrubbingRef.current) {
      setStatus("idle");
      hapticLight();
      isPlayingRef.current = false;
    }
  }, [setStatus, hapticLight]);

  // Handle scrub entry
  const enterScrubMode = useCallback(() => {
    if (status !== "scrubbing") {
      // Pause playback when entering scrub mode
      if (status === "playing") {
        setStatus("scrubbing");
        hapticMedium();
        isPlayingRef.current = false;
      } else {
        setStatus("scrubbing");
        hapticMedium();
      }
      isScrubbingRef.current = true;
      startWordIndexRef.current = wordIndex;
      lastWordIndexRef.current = wordIndex;
    }
  }, [status, setStatus, wordIndex, hapticMedium]);

  // Handle scrub exit
  const exitScrubMode = useCallback(() => {
    if (status === "scrubbing") {
      // Exit to idle if was idle, or playing if was playing
      // For now, exit to idle (can be enhanced later)
      setStatus("idle");
      hapticMedium();
      isScrubbingRef.current = false;
    }
  }, [status, setStatus, hapticMedium]);

  // Update word index during scrub
  const updateScrubPosition = useCallback(
    (newWordIndex: number, isForward: boolean) => {
      if (!isScrubbingRef.current) return;

      // Clamp to valid range
      const clampedIndex = Math.max(
        0,
        Math.min(newWordIndex, tokens.length - 1)
      );

      if (clampedIndex !== lastWordIndexRef.current) {
        const previousIndex = lastWordIndexRef.current;
        setWordIndex(clampedIndex);
        lastWordIndexRef.current = clampedIndex;

        // Check if we've crossed a sentence boundary
        if (sentenceStarts.length > 0) {
          const previousSentenceIndex = sentenceStarts.findIndex(
            (start, idx) =>
              previousIndex >= start &&
              (idx === sentenceStarts.length - 1 ||
                previousIndex < sentenceStarts[idx + 1])
          );
          
          const currentSentenceIndex = sentenceStarts.findIndex(
            (start, idx) =>
              clampedIndex >= start &&
              (idx === sentenceStarts.length - 1 ||
                clampedIndex < sentenceStarts[idx + 1])
          );

          // If sentence index changed, we crossed a boundary
          if (previousSentenceIndex !== currentSentenceIndex && currentSentenceIndex >= 0) {
            setSentenceIndex(currentSentenceIndex);
            
            // Emit haptic feedback based on direction
            if (isForward) {
              // Forward: light haptic tick
              hapticLight();
            } else {
              // Backward: medium haptic tick
              hapticMedium();
            }
          } else if (currentSentenceIndex >= 0) {
            setSentenceIndex(currentSentenceIndex);
          }
        }
      }
    },
    [tokens.length, sentenceStarts, setWordIndex, setSentenceIndex, hapticLight, hapticMedium]
  );

  // Gesture handler using @use-gesture/react
  const bind = useDrag(
    (state) => {
      const {
        down,
        first,
        last,
        movement: [mx, my],
        delta: [dx, dy],
        initial: [initialX, initialY],
        event,
      } = state;

      // Get viewport dimensions
      const viewportHeight =
        typeof window !== "undefined" ? window.innerHeight : 0;
      const viewportWidth =
        typeof window !== "undefined" ? window.innerWidth : 0;

      // Check if interaction started in thumb zone
      const inThumbZone = isInThumbZone(
        initialY,
        viewportHeight,
        thumbZonePct
      );

      // Only process gestures in thumb zone
      if (!inThumbZone) {
        return;
      }

      // Handle gesture start
      if (first) {
        // Clear any existing timers
        if (holdTimerRef.current) {
          clearTimeout(holdTimerRef.current);
          holdTimerRef.current = null;
        }
        if (playTimerRef.current) {
          clearTimeout(playTimerRef.current);
          playTimerRef.current = null;
        }

        startDragXRef.current = initialX;
        startWordIndexRef.current = wordIndex;
        lastWordIndexRef.current = wordIndex;
        isScrubbingRef.current = false;
        isPlayingRef.current = false;

        // Start hold timer - after threshold, start playback (press-to-play)
        // Also marks that hold threshold has passed for scrub detection
        holdTimerRef.current = setTimeout(() => {
          // Hold threshold passed - start playback if not scrubbing
          if (!isScrubbingRef.current) {
            startPlayback();
          }
          holdTimerRef.current = null;
        }, HOLD_THRESHOLD_MS);
      }

      // Check for horizontal drag after hold threshold (during move, not first)
      if (down && !isScrubbingRef.current && !first) {
        const horizontalMovement = Math.abs(mx);
        // Enter scrub mode if:
        // 1. Hold threshold has passed (timer is null or fired)
        // 2. Horizontal movement exceeds threshold
        if (horizontalMovement >= DRAG_THRESHOLD_PX) {
          // Check if hold threshold has passed
          if (holdTimerRef.current === null) {
            // Hold threshold passed, enter scrub mode
            enterScrubMode();
          }
        }
      }

      // Handle scrubbing
      if (down && isScrubbingRef.current) {
        const horizontalDrag = mx; // Movement from start
        const sensitivityMultiplier = getScrubSensitivityMultiplier(
          scrubSensitivity
        );

        const wordChange = calculateWordIndexChange(
          horizontalDrag,
          wpm,
          chunkSize,
          sensitivityMultiplier,
          tokens.length
        );

        const newWordIndex = startWordIndexRef.current + wordChange;
        const isForward = wordChange > 0 || (wordChange === 0 && horizontalDrag > 0);
        updateScrubPosition(newWordIndex, isForward);
      }

      // Handle gesture end (release)
      if (last) {
        // Clear timers
        if (holdTimerRef.current) {
          clearTimeout(holdTimerRef.current);
          holdTimerRef.current = null;
        }
        if (playTimerRef.current) {
          clearTimeout(playTimerRef.current);
          playTimerRef.current = null;
        }

        // If scrubbing, exit scrub mode
        if (isScrubbingRef.current) {
          exitScrubMode();
        } else {
          // Press-to-play: stop playback on release
          // Quick taps (release before threshold) do nothing - check if playback was started
          if (isPlayingRef.current) {
            // We started playback during this gesture, stop it
            stopPlayback();
          }
          // Note: If playback was already playing before this gesture started, we don't stop it
          // (user might have started it externally, and we only stop what we started)
        }
      }
    },
    {
      // Prevent default touch behaviors
      preventDefault: true,
      // Don't filter taps - we need to detect presses immediately
      filterTaps: false,
      // No threshold - fire immediately on press so press-to-play works
      // (scrub detection handles its own horizontal threshold internally)
    }
  );

  return {
    bind,
    isScrubbing: isScrubbingRef.current || status === "scrubbing",
  };
}
