/**
 * PunctuationCue Component
 * Displays a subtle punctuation indicator with a circular progress ring
 * The ring fill indicates pause length based on punctuation multiplier
 * 
 * Features:
 * - Shows punctuation sign for current word
 * - Circular ring with fill based on pause multiplier
 * - Subtle, non-distracting design
 * - Positioned near main word without layout shifts
 */

"use client";

import { useMemo } from "react";
import { getPunctuationMultiplier } from "@/lib/timing";
import { PUNCTUATION_MULTIPLIERS } from "@/lib/constants";

interface PunctuationCueProps {
  punctuation: string;
  wpm: number;
  punctuationPauseEnabled: boolean;
  isPlaying: boolean;
}

export function PunctuationCue({
  punctuation,
  wpm,
  punctuationPauseEnabled,
  isPlaying,
}: PunctuationCueProps) {
  // Calculate multiplier and ring fill
  const { multiplier, ringFill, showCue } = useMemo(() => {
    if (!punctuation || punctuation.length === 0 || !punctuationPauseEnabled) {
      return { multiplier: 1.0, ringFill: 0, showCue: false };
    }

    const mult = getPunctuationMultiplier(punctuation, punctuationPauseEnabled);
    
    // Calculate ring fill percentage based on multiplier
    // Base multiplier is 1.0, max is paragraph (2.0)
    // Fill = (multiplier - 1.0) / (max multiplier - 1.0)
    const maxMultiplier = PUNCTUATION_MULTIPLIERS.paragraph;
    const fill = Math.min(100, ((mult - 1.0) / (maxMultiplier - 1.0)) * 100);

    return { multiplier: mult, ringFill: fill, showCue: true };
  }, [punctuation, punctuationPauseEnabled]);

  // Don't render if no punctuation or pauses disabled
  if (!showCue) {
    return null;
  }

  // Extract the punctuation sign (first character, or common punctuation)
  const punctuationSign = punctuation.trim().charAt(0) || punctuation.charAt(0);

  // Size of the ring (subtle and small)
  const ringSize = 24; // pixels
  const ringRadius = 10; // pixels
  const strokeWidth = 2;
  const circumference = 2 * Math.PI * ringRadius;

  // Calculate stroke-dasharray for progress ring
  const offset = circumference - (ringFill / 100) * circumference;

  return (
    <div
      className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-8 pointer-events-none"
      style={{
        opacity: 0.6, // Subtle opacity
        transition: "opacity 0.2s ease-in-out",
      }}
      aria-hidden="true"
      data-testid="punctuation-cue"
    >
      <svg
        width={ringSize}
        height={ringSize}
        viewBox={`0 0 ${ringSize} ${ringSize}`}
        className="text-foreground/40"
      >
        {/* Background ring (full circle, subtle) */}
        <circle
          cx={ringSize / 2}
          cy={ringSize / 2}
          r={ringRadius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          opacity={0.2}
        />
        {/* Progress ring (filled based on multiplier) */}
        <circle
          cx={ringSize / 2}
          cy={ringSize / 2}
          r={ringRadius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
          opacity={0.5}
          className="transition-all duration-300"
        />
        {/* Punctuation sign in center */}
        <text
          x={ringSize / 2}
          y={ringSize / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="10"
          fill="currentColor"
          opacity={0.7}
          className="font-medium"
        >
          {punctuationSign}
        </text>
      </svg>
    </div>
  );
}
