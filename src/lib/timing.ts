/**
 * Timing calculations for RSVP playback
 * Calculates word intervals based on WPM and punctuation pauses
 */

import { PUNCTUATION_MULTIPLIERS } from "./constants";

/**
 * Calculate base interval in milliseconds for a given WPM
 * Formula: 60000 ms / WPM = ms per word
 * @param wpm - Words per minute
 * @returns Base interval in milliseconds
 */
export function calculateBaseInterval(wpm: number): number {
  if (wpm <= 0) {
    throw new Error("WPM must be greater than 0");
  }
  return 60000 / wpm;
}

/**
 * Determine punctuation type from punctuation string
 * @param punctuation - Punctuation string (e.g., ",", ".", "?", "!", "\n")
 * @returns Punctuation type or null if not recognized
 */
function getPunctuationType(punctuation: string): "comma" | "sentence" | "paragraph" | null {
  if (!punctuation || punctuation.length === 0) {
    return null;
  }

  // Check for sentence-ending punctuation
  if (/[.!?]/.test(punctuation)) {
    return "sentence";
  }

  // Check for comma
  if (punctuation.includes(",")) {
    return "comma";
  }

  // Check for paragraph/newline
  if (/[\n\r]/.test(punctuation)) {
    return "paragraph";
  }

  return null;
}

/**
 * Calculate interval for a word based on WPM and punctuation
 * @param wpm - Words per minute
 * @param punctuation - Punctuation string after the word (from tokenizer)
 * @param punctuationPauseEnabled - Whether punctuation pauses are enabled
 * @returns Interval in milliseconds for this word
 */
export function calculateWordInterval(
  wpm: number,
  punctuation: string,
  punctuationPauseEnabled: boolean
): number {
  const baseInterval = calculateBaseInterval(wpm);

  // If punctuation pauses are disabled, return base interval
  if (!punctuationPauseEnabled) {
    return baseInterval;
  }

  // Determine punctuation type
  const punctType = getPunctuationType(punctuation);

  // Apply multiplier if punctuation exists
  if (punctType === "comma") {
    return baseInterval * PUNCTUATION_MULTIPLIERS.comma;
  } else if (punctType === "sentence") {
    return baseInterval * PUNCTUATION_MULTIPLIERS.sentence;
  } else if (punctType === "paragraph") {
    return baseInterval * PUNCTUATION_MULTIPLIERS.paragraph;
  }

  // No punctuation or unrecognized - return base interval
  return baseInterval;
}

/**
 * Calculate intervals for all words in a text
 * Useful for precomputing timing or debugging
 * @param wpm - Words per minute
 * @param punctuation - Array of punctuation strings (one per token)
 * @param punctuationPauseEnabled - Whether punctuation pauses are enabled
 * @returns Array of intervals in milliseconds, one per word
 */
export function calculateAllIntervals(
  wpm: number,
  punctuation: string[],
  punctuationPauseEnabled: boolean
): number[] {
  return punctuation.map((punct) => calculateWordInterval(wpm, punct, punctuationPauseEnabled));
}
