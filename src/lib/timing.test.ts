/**
 * Tests for timing calculations
 */

import { describe, it, expect } from "vitest";
import {
  calculateBaseInterval,
  calculateWordInterval,
  calculateAllIntervals,
} from "./timing";
import { PUNCTUATION_MULTIPLIERS } from "./constants";

describe("calculateBaseInterval", () => {
  it("should calculate correct base interval for 300 WPM", () => {
    const interval = calculateBaseInterval(300);
    expect(interval).toBe(200); // 60000 / 300 = 200ms
  });

  it("should calculate correct base interval for 100 WPM", () => {
    const interval = calculateBaseInterval(100);
    expect(interval).toBe(600); // 60000 / 100 = 600ms
  });

  it("should calculate correct base interval for 1000 WPM", () => {
    const interval = calculateBaseInterval(1000);
    expect(interval).toBe(60); // 60000 / 1000 = 60ms
  });

  it("should throw error for zero WPM", () => {
    expect(() => calculateBaseInterval(0)).toThrow("WPM must be greater than 0");
  });

  it("should throw error for negative WPM", () => {
    expect(() => calculateBaseInterval(-100)).toThrow("WPM must be greater than 0");
  });
});

describe("calculateWordInterval", () => {
  const baseWpm = 300;
  const baseInterval = 200; // 60000 / 300

  it("should return base interval when no punctuation", () => {
    const interval = calculateWordInterval(baseWpm, "", true);
    expect(interval).toBe(baseInterval);
  });

  it("should return base interval when punctuation pause disabled", () => {
    const interval = calculateWordInterval(baseWpm, ".", false);
    expect(interval).toBe(baseInterval);
  });

  it("should apply comma multiplier when punctuation pause enabled", () => {
    const interval = calculateWordInterval(baseWpm, ",", true);
    const expected = baseInterval * PUNCTUATION_MULTIPLIERS.comma;
    expect(interval).toBe(expected);
  });

  it("should apply sentence multiplier for period", () => {
    const interval = calculateWordInterval(baseWpm, ".", true);
    const expected = baseInterval * PUNCTUATION_MULTIPLIERS.sentence;
    expect(interval).toBe(expected);
  });

  it("should apply sentence multiplier for question mark", () => {
    const interval = calculateWordInterval(baseWpm, "?", true);
    const expected = baseInterval * PUNCTUATION_MULTIPLIERS.sentence;
    expect(interval).toBe(expected);
  });

  it("should apply sentence multiplier for exclamation", () => {
    const interval = calculateWordInterval(baseWpm, "!", true);
    const expected = baseInterval * PUNCTUATION_MULTIPLIERS.sentence;
    expect(interval).toBe(expected);
  });

  it("should apply paragraph multiplier for newline", () => {
    const interval = calculateWordInterval(baseWpm, "\n", true);
    const expected = baseInterval * PUNCTUATION_MULTIPLIERS.paragraph;
    expect(interval).toBe(expected);
  });

  it("should apply paragraph multiplier for carriage return", () => {
    const interval = calculateWordInterval(baseWpm, "\r", true);
    const expected = baseInterval * PUNCTUATION_MULTIPLIERS.paragraph;
    expect(interval).toBe(expected);
  });

  it("should handle multiple punctuation characters", () => {
    const interval = calculateWordInterval(baseWpm, "!?", true);
    // Should detect sentence-ending punctuation
    const expected = baseInterval * PUNCTUATION_MULTIPLIERS.sentence;
    expect(interval).toBe(expected);
  });

  it("should return base interval for unrecognized punctuation", () => {
    const interval = calculateWordInterval(baseWpm, ";", true);
    expect(interval).toBe(baseInterval);
  });
});

describe("calculateAllIntervals", () => {
  it("should calculate intervals for all words", () => {
    const wpm = 300;
    const punctuation = ["", ",", ".", "", "!"];
    const intervals = calculateAllIntervals(wpm, punctuation, true);

    expect(intervals).toHaveLength(5);
    expect(intervals[0]).toBe(200); // base
    expect(intervals[1]).toBe(200 * PUNCTUATION_MULTIPLIERS.comma); // comma
    expect(intervals[2]).toBe(200 * PUNCTUATION_MULTIPLIERS.sentence); // period
    expect(intervals[3]).toBe(200); // base
    expect(intervals[4]).toBe(200 * PUNCTUATION_MULTIPLIERS.sentence); // exclamation
  });

  it("should return base intervals when punctuation pause disabled", () => {
    const wpm = 300;
    const punctuation = ["", ",", ".", "", "!"];
    const intervals = calculateAllIntervals(wpm, punctuation, false);

    expect(intervals).toHaveLength(5);
    intervals.forEach((interval) => {
      expect(interval).toBe(200); // all base intervals
    });
  });

  it("should handle empty punctuation array", () => {
    const intervals = calculateAllIntervals(300, [], true);
    expect(intervals).toHaveLength(0);
  });
});
