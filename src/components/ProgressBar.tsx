/**
 * ProgressBar Component
 * Displays reading progress as a minimal thin line at the bottom
 * 
 * Features:
 * - Minimal thin line at bottom per spec (Section 4)
 * - Calculates progress: wordIndex / total tokens
 * - Updates smoothly during playback
 * - Dark theme aesthetic
 */

"use client";

import { useMemo } from "react";
import { useAppState } from "@/contexts/AppStateContext";

export function ProgressBar() {
  const { state } = useAppState();
  const { text, position } = state;
  const { tokens } = text;
  const { wordIndex } = position;

  // Calculate progress percentage (0 to 1)
  // Use wordIndex / tokens.length so that:
  // - At first word (index 0): progress = 0/n = 0% (not started)
  // - At last word (index n-1): progress = (n-1)/n
  // - At or beyond last word: progress = 100%
  const progress = useMemo(() => {
    if (tokens.length === 0) {
      return 0;
    }
    // If wordIndex is at or beyond the last token, show 100%
    if (wordIndex >= tokens.length - 1) {
      return 1;
    }
    // Otherwise, calculate progress as wordIndex / tokens.length
    return Math.max(0, wordIndex / tokens.length);
  }, [wordIndex, tokens.length]);

  // Don't render if no text
  if (tokens.length === 0) {
    return null;
  }

  return (
    <div
      className="fixed bottom-0 left-0 right-0 h-px bg-foreground/20 pointer-events-none z-50"
      aria-hidden="true"
      data-testid="progress-bar"
    >
      {/* Progress fill */}
      <div
        className="h-full bg-foreground/60 transition-all duration-150 ease-out"
        style={{
          width: `${progress * 100}%`,
          // Use transform for smoother animation
          transform: `scaleX(${progress})`,
          transformOrigin: "left",
        }}
      />
    </div>
  );
}
