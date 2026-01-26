/**
 * React hook for RSVP playback control
 * Implements rAF-based RSVP loop with word-by-word timing and stats tracking
 */

"use client";

import { useEffect, useRef } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import { calculateWordInterval } from "@/lib/timing";
import { saveReadingPosition, setLastActiveTextId } from "@/lib/storage";

/**
 * Hook to manage RSVP playback
 * Handles play/pause, word advancement, timing, and stats tracking
 */
export function usePlayback() {
  const { state, setStatus, setWordIndex, setSentenceIndex, updateStats } = useAppState();
  const rafRef = useRef<number | null>(null);
  const lastUpdateTimeRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const pauseTimeRef = useRef<number | null>(null);
  const totalPausedTimeRef = useRef<number>(0);
  const lastSaveTimeRef = useRef<number>(0);
  const SAVE_THROTTLE_MS = 1000; // Save position every 1 second

  // Use refs to track current values for the loop (avoids closure issues)
  const stateRef = useRef(state);
  stateRef.current = state;

  // Get current playback state
  const { playback, position, text } = state;
  const { status, wpm, punctuationPauseEnabled } = playback;
  const { wordIndex } = position;
  const { tokens, punctuation, sentenceStarts } = text;

  // Check if we have text to play
  const hasText = tokens.length > 0;
  const isPlaying = status === "playing";
  const isAtEnd = wordIndex >= tokens.length;

  // RSVP loop using requestAnimationFrame
  useEffect(() => {
    // Don't run if not playing or no text
    if (status !== "playing" || !hasText || wordIndex >= tokens.length) {
      // Cancel any pending rAF
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      // Auto-pause if we reached the end
      if (wordIndex >= tokens.length && status === "playing") {
        setStatus("idle");
      }
      return;
    }

    // Initialize start time on first play
    if (startTimeRef.current === null) {
      startTimeRef.current = performance.now();
      totalPausedTimeRef.current = 0;
      lastUpdateTimeRef.current = performance.now();
    }

    // Resume from pause: adjust start time to account for paused duration
    if (pauseTimeRef.current !== null) {
      const pauseDuration = performance.now() - pauseTimeRef.current;
      totalPausedTimeRef.current += pauseDuration;
      pauseTimeRef.current = null;
      // Reset last update time on resume
      lastUpdateTimeRef.current = performance.now();
    }

    // rAF loop function
    const loop = (currentTime: number) => {
      // Get current state from ref (always latest)
      const currentState = stateRef.current;
      const currentStatus = currentState.playback.status;
      const currentWordIndex = currentState.position.wordIndex;
      const currentTokens = currentState.text.tokens;
      const currentPunctuation = currentState.text.punctuation;
      const currentSentenceStarts = currentState.text.sentenceStarts;
      const currentWpm = currentState.playback.wpm;
      const currentPunctuationPauseEnabled = currentState.playback.punctuationPauseEnabled;

      // Check if we should still be playing
      if (currentStatus !== "playing" || currentTokens.length === 0 || currentWordIndex >= currentTokens.length) {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        if (currentWordIndex >= currentTokens.length && currentStatus === "playing") {
          setStatus("idle");
        }
        return;
      }

      const lastUpdate = lastUpdateTimeRef.current ?? currentTime;
      const elapsed = currentTime - lastUpdate;

      // Calculate interval for current word (may have changed if WPM changed)
      const wordPunctuation = currentPunctuation[currentWordIndex] || "";
      const wordInterval = calculateWordInterval(
        currentWpm,
        wordPunctuation,
        currentPunctuationPauseEnabled
      );

      // Check if enough time has passed to advance to next word
      if (elapsed >= wordInterval) {
        const nextWordIndex = currentWordIndex + 1;

        // Update word index
        setWordIndex(nextWordIndex);

        // Update sentence index if we've passed a sentence boundary
        if (currentSentenceStarts.length > 0) {
          const currentSentenceIndex = currentSentenceStarts.findIndex(
            (start, idx) =>
              nextWordIndex >= start &&
              (idx === currentSentenceStarts.length - 1 ||
                nextWordIndex < currentSentenceStarts[idx + 1])
          );
          if (currentSentenceIndex >= 0) {
            setSentenceIndex(currentSentenceIndex);
          }
        }

        // Update stats
        const totalElapsed = currentTime - (startTimeRef.current ?? currentTime) - totalPausedTimeRef.current;
        const wordsRead = nextWordIndex;
        const avgWpm = totalElapsed > 0 ? (wordsRead / totalElapsed) * 60000 : 0;

        updateStats({
          timeMs: Math.max(0, Math.floor(totalElapsed)),
          wordsRead,
          avgWpm: Math.round(avgWpm),
        });

        // Throttled auto-save of reading position
        const timeSinceLastSave = currentTime - lastSaveTimeRef.current;
        if (timeSinceLastSave >= SAVE_THROTTLE_MS && currentState.text.id) {
          const currentSentenceIndex = currentSentenceStarts.findIndex(
            (start, idx) =>
              nextWordIndex >= start &&
              (idx === currentSentenceStarts.length - 1 ||
                nextWordIndex < currentSentenceStarts[idx + 1])
          );
          saveReadingPosition(
            currentState.text.id,
            nextWordIndex,
            currentSentenceIndex >= 0 ? currentSentenceIndex : 0
          );
          lastSaveTimeRef.current = currentTime;
        }

        // Reset last update time for next word
        lastUpdateTimeRef.current = currentTime;

        // Check if we've reached the end
        if (nextWordIndex >= currentTokens.length) {
          setStatus("idle");
          return;
        }
      }

      // Continue loop
      rafRef.current = requestAnimationFrame(loop);
    };

    // Start the loop
    rafRef.current = requestAnimationFrame(loop);

    // Cleanup on unmount or when dependencies change
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [
    status,
    hasText,
    wordIndex,
    tokens.length,
    setStatus,
    setWordIndex,
    setSentenceIndex,
    updateStats,
  ]);

  // Track pause time
  useEffect(() => {
    if (status === "idle" && startTimeRef.current !== null && pauseTimeRef.current === null) {
      pauseTimeRef.current = performance.now();
    } else if (status === "playing" && pauseTimeRef.current !== null) {
      // Resume: pause duration will be calculated in the main loop
      pauseTimeRef.current = null;
    }
  }, [status]);

  // Reset timing refs when text changes or position resets
  useEffect(() => {
    if (wordIndex === 0 && !isPlaying) {
      startTimeRef.current = null;
      lastUpdateTimeRef.current = null;
      pauseTimeRef.current = null;
      totalPausedTimeRef.current = 0;
      lastSaveTimeRef.current = 0;
    }
  }, [wordIndex, isPlaying]);

  // Save position when playback stops (idle or scrubbing)
  useEffect(() => {
    if (status !== "playing" && text.id && wordIndex > 0) {
      // Find current sentence index
      const currentSentenceIndex = sentenceStarts.findIndex(
        (start, idx) =>
          wordIndex >= start &&
          (idx === sentenceStarts.length - 1 || wordIndex < sentenceStarts[idx + 1])
      );
      saveReadingPosition(
        text.id,
        wordIndex,
        currentSentenceIndex >= 0 ? currentSentenceIndex : 0
      );
      setLastActiveTextId(text.id);
    }
  }, [status, text.id, wordIndex, sentenceStarts]);

  // Reset stats when starting new text
  useEffect(() => {
    if (wordIndex === 0 && isPlaying && startTimeRef.current === null) {
      updateStats({
        timeMs: 0,
        wordsRead: 0,
        avgWpm: 0,
      });
    }
  }, [wordIndex, isPlaying, updateStats]);
}
