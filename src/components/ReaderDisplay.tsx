/**
 * ReaderDisplay Component
 * Displays the current word/chunk for RSVP reading with vertical fixation line
 * 
 * Features:
 * - Centered word display (large, high-contrast)
 * - Vertical fixation line (red, subtle) aligned with focal point
 * - Dark theme aesthetic (black background)
 * - Supports word vs sentence chunk size
 * - Optimized for 60fps performance (minimal reflows)
 */

"use client";

import { useMemo } from "react";
import { useAppState } from "@/contexts/AppStateContext";

export function ReaderDisplay() {
  const { state } = useAppState();
  const { text, position, playback } = state;
  const { tokens, sentenceStarts } = text;
  const { wordIndex } = position;
  const { chunkSize } = playback;

  // Get current word or chunk to display
  const displayText = useMemo(() => {
    if (tokens.length === 0 || wordIndex >= tokens.length) {
      return "";
    }

    if (chunkSize === "sentence") {
      // Find which sentence we're in
      let sentenceIndex = 0;
      for (let i = 0; i < sentenceStarts.length; i++) {
        if (wordIndex >= sentenceStarts[i]) {
          sentenceIndex = i;
        } else {
          break;
        }
      }

      // Get the start and end of the current sentence
      const sentenceStart = sentenceStarts[sentenceIndex];
      const sentenceEnd =
        sentenceIndex < sentenceStarts.length - 1
          ? sentenceStarts[sentenceIndex + 1]
          : tokens.length;

      // Return all words in the sentence
      return tokens.slice(sentenceStart, sentenceEnd).join(" ");
    } else {
      // Word mode: display single word
      return tokens[wordIndex] || "";
    }
  }, [tokens, wordIndex, chunkSize, sentenceStarts]);

  // Don't render if no text
  if (tokens.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-foreground/50 text-lg">No text loaded</p>
      </div>
    );
  }

  return (
    <div className="relative flex items-center justify-center h-full w-full" data-testid="reader-display">
      {/* Vertical fixation line - centered, subtle red */}
      <div
        className="absolute left-1/2 top-0 bottom-0 w-px bg-fixation/30 pointer-events-none"
        style={{ transform: "translateX(-50%)" }}
        aria-hidden="true"
      />

      {/* Word display - centered, large, high-contrast */}
      <div className="relative z-10 px-8">
        <p
          className="text-foreground font-medium text-rsvp-word-mobile md:text-rsvp-word text-center rsvp-word-transition"
          style={{
            // Use will-change for better performance
            willChange: "contents",
            // Prevent layout shifts
            minHeight: "4rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          aria-live="polite"
          aria-atomic="true"
        >
          {displayText || "\u00A0"}
        </p>
      </div>
    </div>
  );
}
