/**
 * Tests for text processing utilities
 */

import { describe, it, expect } from "vitest";
import {
  computeLineMap,
  getContextLines,
  findLineIndexForWord,
} from "./text";

describe("text utilities", () => {
  describe("computeLineMap", () => {
    it("should return empty array for empty tokens", () => {
      expect(computeLineMap([])).toEqual([]);
    });

    it("should wrap tokens into lines based on width", () => {
      const tokens = ["The", "quick", "brown", "fox", "jumps"];
      const lines = computeLineMap(tokens, 200, 16, 32);
      expect(lines.length).toBeGreaterThan(1);
      expect(lines[0]).toContain("The");
    });

    it("should handle single token", () => {
      const tokens = ["Hello"];
      const lines = computeLineMap(tokens);
      expect(lines).toEqual(["Hello"]);
    });

    it("should handle very long tokens", () => {
      const tokens = ["Supercalifragilisticexpialidocious"];
      const lines = computeLineMap(tokens, 100, 16, 32);
      expect(lines.length).toBeGreaterThanOrEqual(1);
    });

    it("should respect viewport width", () => {
      const tokens = Array(20).fill("word");
      const narrowLines = computeLineMap(tokens, 100, 16, 32);
      const wideLines = computeLineMap(tokens, 1000, 16, 32);
      expect(narrowLines.length).toBeGreaterThan(wideLines.length);
    });
  });

  describe("getContextLines", () => {
    const tokens = [
      "The",
      "quick",
      "brown",
      "fox",
      "jumps",
      "over",
      "the",
      "lazy",
      "dog",
    ];
    const lineMap = ["The quick brown", "fox jumps over", "the lazy dog"];

    it("should return context lines around word index", () => {
      const result = getContextLines(lineMap, 4, tokens, 1);
      expect(result.currentLineIndex).toBeGreaterThanOrEqual(0);
      expect(result.previousLines.length).toBeLessThanOrEqual(1);
      expect(result.nextLines.length).toBeLessThanOrEqual(1);
    });

    it("should handle word index at start", () => {
      const result = getContextLines(lineMap, 0, tokens, 2);
      expect(result.previousLines.length).toBe(0);
      expect(result.currentLineIndex).toBe(0);
    });

    it("should handle word index at end", () => {
      const result = getContextLines(lineMap, tokens.length - 1, tokens, 2);
      expect(result.nextLines.length).toBeLessThanOrEqual(2);
    });

    it("should handle empty lineMap", () => {
      const result = getContextLines([], 0, [], 5);
      expect(result.previousLines).toEqual([]);
      expect(result.nextLines).toEqual([]);
      expect(result.currentLineIndex).toBe(0);
    });

    it("should respect contextLines parameter", () => {
      const largeLineMap = Array(20).fill("line with multiple words");
      const result = getContextLines(largeLineMap, 10, tokens, 3);
      expect(result.previousLines.length).toBeLessThanOrEqual(3);
      expect(result.nextLines.length).toBeLessThanOrEqual(3);
    });
  });

  describe("findLineIndexForWord", () => {
    const tokens = ["The", "quick", "brown", "fox"];
    const lineMap = ["The quick", "brown fox"];

    it("should find correct line index for word", () => {
      expect(findLineIndexForWord(lineMap, 0, tokens)).toBe(0);
      expect(findLineIndexForWord(lineMap, 2, tokens)).toBe(1);
    });

    it("should return -1 for invalid word index", () => {
      expect(findLineIndexForWord(lineMap, -1, tokens)).toBe(-1);
    });

    it("should handle empty inputs", () => {
      expect(findLineIndexForWord([], 0, [])).toBe(-1);
      expect(findLineIndexForWord(lineMap, 0, [])).toBe(-1);
    });

    it("should handle word index beyond last line", () => {
      expect(findLineIndexForWord(lineMap, 100, tokens)).toBe(
        lineMap.length - 1
      );
    });
  });
});
