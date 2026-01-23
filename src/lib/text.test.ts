/**
 * Tests for text processing utilities
 */

import { describe, it, expect } from "vitest";
import {
  computeLineMap,
  getContextLines,
  findLineIndexForWord,
  findPreviousSentenceStart,
  stripPunctuation,
  findMiddleLetterIndex,
  getTargetWordForAlignment,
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

  describe("findPreviousSentenceStart", () => {
    it("should find previous sentence start for word in middle sentence", () => {
      // Sentence 0: words 0-4, Sentence 1: words 5-9, Sentence 2: words 10-14
      const sentenceStarts = [0, 5, 10];
      expect(findPreviousSentenceStart(7, sentenceStarts)).toBe(5);
      expect(findPreviousSentenceStart(12, sentenceStarts)).toBe(10);
    });

    it("should return 0 when at first sentence", () => {
      const sentenceStarts = [0, 5, 10];
      expect(findPreviousSentenceStart(0, sentenceStarts)).toBe(0);
      expect(findPreviousSentenceStart(3, sentenceStarts)).toBe(0);
      expect(findPreviousSentenceStart(4, sentenceStarts)).toBe(0);
    });

    it("should handle wordIndex exactly at sentence start", () => {
      const sentenceStarts = [0, 5, 10];
      // At sentence 1 start, should return sentence 0 start
      expect(findPreviousSentenceStart(5, sentenceStarts)).toBe(0);
      // At sentence 2 start, should return sentence 1 start
      expect(findPreviousSentenceStart(10, sentenceStarts)).toBe(5);
    });

    it("should handle empty sentenceStarts array", () => {
      expect(findPreviousSentenceStart(5, [])).toBe(0);
    });

    it("should handle wordIndex less than 0", () => {
      const sentenceStarts = [0, 5, 10];
      expect(findPreviousSentenceStart(-1, sentenceStarts)).toBe(0);
    });

    it("should handle wordIndex before first sentence start", () => {
      // Edge case: sentenceStarts might not start at 0 (though it should per our tokenizer)
      const sentenceStarts = [3, 8, 15];
      expect(findPreviousSentenceStart(1, sentenceStarts)).toBe(0);
    });

    it("should handle wordIndex beyond last sentence", () => {
      const sentenceStarts = [0, 5, 10];
      // Word index 100 is beyond last sentence, should return start of last sentence
      expect(findPreviousSentenceStart(100, sentenceStarts)).toBe(10);
    });

    it("should handle single sentence", () => {
      const sentenceStarts = [0];
      expect(findPreviousSentenceStart(0, sentenceStarts)).toBe(0);
      expect(findPreviousSentenceStart(5, sentenceStarts)).toBe(0);
      expect(findPreviousSentenceStart(100, sentenceStarts)).toBe(0);
    });

    it("should handle wordIndex at boundary between sentences", () => {
      const sentenceStarts = [0, 5, 10];
      // Word index 4 is last word of sentence 0, should return 0 (start of sentence 0)
      expect(findPreviousSentenceStart(4, sentenceStarts)).toBe(0);
      // Word index 5 is first word of sentence 1, should return 0 (previous sentence start)
      expect(findPreviousSentenceStart(5, sentenceStarts)).toBe(0);
      // Word index 6 is in sentence 1, should return 5 (start of sentence 1)
      expect(findPreviousSentenceStart(6, sentenceStarts)).toBe(5);
    });
  });

  describe("stripPunctuation", () => {
    it("should remove leading punctuation", () => {
      expect(stripPunctuation("'hello")).toBe("hello");
      expect(stripPunctuation('"world"')).toBe("world");
      expect(stripPunctuation("...test")).toBe("test");
    });

    it("should remove trailing punctuation", () => {
      expect(stripPunctuation("hello.")).toBe("hello");
      expect(stripPunctuation("world!")).toBe("world");
      expect(stripPunctuation("test?")).toBe("test");
    });

    it("should remove both leading and trailing punctuation", () => {
      expect(stripPunctuation("'hello.'")).toBe("hello");
      expect(stripPunctuation('"world!"')).toBe("world");
      expect(stripPunctuation("...test...")).toBe("test");
    });

    it("should handle words without punctuation", () => {
      expect(stripPunctuation("hello")).toBe("hello");
      expect(stripPunctuation("world")).toBe("world");
    });

    it("should handle words with only punctuation", () => {
      expect(stripPunctuation("...")).toBe("");
      expect(stripPunctuation("!!!")).toBe("");
    });

    it("should handle empty strings", () => {
      expect(stripPunctuation("")).toBe("");
    });
  });

  describe("findMiddleLetterIndex", () => {
    it("should find middle letter for odd-length words", () => {
      // "hello" (5 chars) -> index 2 (left-middle)
      expect(findMiddleLetterIndex("hello")).toBe(2);
      // "world" (5 chars) -> index 2
      expect(findMiddleLetterIndex("world")).toBe(2);
      // "test" (4 chars) -> index 1 (left-middle for even)
      expect(findMiddleLetterIndex("test")).toBe(1);
    });

    it("should find middle letter for even-length words (left-middle)", () => {
      // "word" (4 chars) -> index 1
      expect(findMiddleLetterIndex("word")).toBe(1);
      // "read" (4 chars) -> index 1
      expect(findMiddleLetterIndex("read")).toBe(1);
    });

    it("should ignore punctuation when finding middle", () => {
      // "hello." -> "hello" (5 chars) -> index 2
      expect(findMiddleLetterIndex("hello.")).toBe(2);
      // "'world'" -> "world" (5 chars) -> index 2
      expect(findMiddleLetterIndex("'world'")).toBe(2);
      // "...test..." -> "test" (4 chars) -> index 1
      expect(findMiddleLetterIndex("...test...")).toBe(1);
    });

    it("should return -1 for words with no letters", () => {
      expect(findMiddleLetterIndex("...")).toBe(-1);
      expect(findMiddleLetterIndex("!!!")).toBe(-1);
      expect(findMiddleLetterIndex("")).toBe(-1);
    });

    it("should handle single-letter words", () => {
      expect(findMiddleLetterIndex("a")).toBe(0);
      expect(findMiddleLetterIndex("'a'")).toBe(0);
    });

    it("should handle two-letter words", () => {
      // "hi" (2 chars) -> index 0 (left-middle)
      expect(findMiddleLetterIndex("hi")).toBe(0);
      expect(findMiddleLetterIndex("'hi'")).toBe(0);
    });
  });

  describe("getTargetWordForAlignment", () => {
    const tokens = ["Hello", "world", "How", "are", "you"];
    const sentenceStarts = [0, 2];

    it("should return current word in word mode", () => {
      expect(
        getTargetWordForAlignment(0, tokens, sentenceStarts, "word")
      ).toBe("Hello");
      expect(
        getTargetWordForAlignment(1, tokens, sentenceStarts, "word")
      ).toBe("world");
      expect(
        getTargetWordForAlignment(3, tokens, sentenceStarts, "word")
      ).toBe("are");
    });

    it("should return first word of sentence in sentence mode", () => {
      // Word index 0 is in sentence 0, first word is "Hello"
      expect(
        getTargetWordForAlignment(0, tokens, sentenceStarts, "sentence")
      ).toBe("Hello");
      // Word index 1 is in sentence 0, first word is "Hello"
      expect(
        getTargetWordForAlignment(1, tokens, sentenceStarts, "sentence")
      ).toBe("Hello");
      // Word index 2 is in sentence 1, first word is "How"
      expect(
        getTargetWordForAlignment(2, tokens, sentenceStarts, "sentence")
      ).toBe("How");
      // Word index 4 is in sentence 1, first word is "How"
      expect(
        getTargetWordForAlignment(4, tokens, sentenceStarts, "sentence")
      ).toBe("How");
    });

    it("should return empty string for invalid word index", () => {
      expect(
        getTargetWordForAlignment(-1, tokens, sentenceStarts, "word")
      ).toBe("");
      expect(
        getTargetWordForAlignment(100, tokens, sentenceStarts, "word")
      ).toBe("");
    });

    it("should return empty string for empty tokens", () => {
      expect(
        getTargetWordForAlignment(0, [], [], "word")
      ).toBe("");
    });
  });
});
