/**
 * ThumbZone Component
 * Bottom control band for thumb-centered interaction
 * 
 * Features:
 * - Bottom control band (default 35%, adjustable 25-45%)
 * - Tap zones for play/pause toggle
 * - "Jump back one sentence" button (subtle)
 * - Implicit controls (tap zones, subtle icons)
 * - Large tap targets for accessibility
 * - Integrates useGestures hook for gesture detection
 */

"use client";

import { useCallback } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import { useGestures } from "@/hooks/useGestures";
import { useHaptics } from "@/hooks/useHaptics";
import { findPreviousSentenceStart } from "@/lib/text";

export function ThumbZone() {
  const { state, setStatus, setWordIndex, setSentenceIndex, pushHistory } =
    useAppState();
  const { bind, isScrubbing } = useGestures();
  const { hapticLight } = useHaptics();

  const {
    playback,
    position,
    text,
    prefs,
  } = state;
  const { status } = playback;
  const { wordIndex, sentenceIndex } = position;
  const { tokens, sentenceStarts } = text;
  const { thumbZonePct } = prefs;

  // Handle jump back one sentence
  const handleJumpBack = useCallback(() => {
    if (tokens.length === 0 || sentenceStarts.length === 0) {
      return;
    }

    // Save current position to history
    pushHistory(wordIndex);

    // Find previous sentence start
    const previousSentenceStart = findPreviousSentenceStart(
      wordIndex,
      sentenceStarts
    );

    // Update word index
    setWordIndex(previousSentenceStart);

    // Update sentence index
    const newSentenceIndex = sentenceStarts.findIndex(
      (start, idx) =>
        previousSentenceStart >= start &&
        (idx === sentenceStarts.length - 1 ||
          previousSentenceStart < sentenceStarts[idx + 1])
    );
    if (newSentenceIndex >= 0) {
      setSentenceIndex(newSentenceIndex);
    }

    // Provide haptic feedback
    hapticLight();
  }, [
    tokens.length,
    sentenceStarts,
    wordIndex,
    pushHistory,
    setWordIndex,
    setSentenceIndex,
    hapticLight,
  ]);

  // Check if jump back is available (not at start)
  const canJumpBack =
    tokens.length > 0 &&
    sentenceStarts.length > 0 &&
    wordIndex > 0 &&
    findPreviousSentenceStart(wordIndex, sentenceStarts) < wordIndex;

  // Calculate thumb zone height
  const thumbZoneHeight = `${thumbZonePct}%`;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-sm border-t border-border/20"
      style={{ height: thumbZoneHeight }}
      data-testid="thumb-zone"
      {...bind()}
    >
      <div className="h-full flex items-center justify-center gap-8 px-4">
        {/* Jump back button - subtle, only shown when available */}
        {canJumpBack && (
          <button
            onClick={handleJumpBack}
            className="flex items-center justify-center w-12 h-12 rounded-full bg-foreground/10 hover:bg-foreground/20 active:bg-foreground/30 transition-colors touch-manipulation"
            aria-label="Jump back one sentence"
            title="Jump back one sentence"
          >
            {/* Subtle arrow icon pointing left */}
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-foreground/70"
            >
              <path
                d="M12 6L8 10L12 14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        {/* Play/Pause indicator - subtle visual feedback */}
        <div className="flex items-center justify-center">
          {status === "playing" ? (
            <div className="w-3 h-3 rounded-full bg-foreground/30" />
          ) : status === "scrubbing" ? (
            <div className="w-3 h-3 rounded-full bg-fixation/50" />
          ) : (
            <div className="w-3 h-3 rounded-full bg-foreground/10" />
          )}
        </div>

        {/* Press zone hint - very subtle */}
        <div className="text-xs text-foreground/30 text-center">
          {status === "scrubbing"
            ? "Release to exit scrub"
            : status === "playing"
            ? "Release to pause"
            : "Press and hold to play"}
        </div>
      </div>
    </div>
  );
}
