/**
 * ContextOverlay Component
 * Shows context lines during scrubbing mode
 * 
 * Features:
 * - Only visible when scrubbing (state.playback.status === "scrubbing")
 * - Displays previous N and next N lines around current word
 * - Semi-transparent overlay with high-contrast text
 * - Updates dynamically based on word index during scrub
 * - Uses precomputed lineMap from text processing
 */

"use client";

import { useMemo } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import { getContextLines } from "@/lib/text";

export function ContextOverlay() {
  const { state } = useAppState();
  const { playback, position, text, prefs } = state;
  const { status } = playback;
  const { wordIndex } = position;
  const { lineMap, tokens } = text;
  const { contextLines } = prefs;

  // Get context lines around current word (must call hooks before early returns)
  const context = useMemo(() => {
    // Return empty context if conditions not met
    if (status !== "scrubbing" || tokens.length === 0 || lineMap.length === 0) {
      return {
        previousLines: [],
        nextLines: [],
        currentLineIndex: -1,
      };
    }
    return getContextLines(lineMap, wordIndex, tokens, contextLines);
  }, [status, lineMap, wordIndex, tokens, contextLines]);

  // Only show when scrubbing
  if (status !== "scrubbing") {
    return null;
  }

  // Don't show if no text or lineMap is empty
  if (tokens.length === 0 || lineMap.length === 0) {
    return null;
  }

  const { previousLines, nextLines, currentLineIndex } = context;

  // Don't render if no context available
  if (previousLines.length === 0 && nextLines.length === 0) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-center px-4"
      aria-hidden="true"
      data-testid="context-overlay"
    >
      {/* Semi-transparent overlay background */}
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />

      {/* Context lines container */}
      <div className="relative z-10 max-h-[80vh] overflow-y-auto">
        {/* Previous lines */}
        {previousLines.length > 0 && (
          <div className="mb-4 space-y-1">
            {previousLines.map((line, idx) => (
              <p
                key={`prev-${idx}`}
                className="text-foreground text-sm leading-relaxed opacity-60"
              >
                {line}
              </p>
            ))}
          </div>
        )}

        {/* Current line (highlighted) */}
        {currentLineIndex >= 0 && currentLineIndex < lineMap.length && (
          <div className="my-2 px-2 py-1 bg-fixation/20 rounded">
            <p className="text-foreground text-sm leading-relaxed font-medium">
              {lineMap[currentLineIndex]}
            </p>
          </div>
        )}

        {/* Next lines */}
        {nextLines.length > 0 && (
          <div className="mt-4 space-y-1">
            {nextLines.map((line, idx) => (
              <p
                key={`next-${idx}`}
                className="text-foreground text-sm leading-relaxed opacity-60"
              >
                {line}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
