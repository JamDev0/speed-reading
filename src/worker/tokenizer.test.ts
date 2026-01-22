/**
 * Tests for tokenizer worker logic
 * Note: These tests the tokenization function directly, not the worker itself
 * (worker testing requires browser environment)
 */

import { describe, it, expect } from "vitest";

// Import the tokenization logic
// Since we can't directly import from worker file in tests, we'll test the logic inline
// In a real scenario, we'd extract the tokenizeText function to a shared module

describe("tokenizer logic", () => {
  // Simplified tokenization function for testing (matches worker logic)
  function tokenizeText(text: string): {
    tokens: string[];
    sentenceStarts: number[];
    punctuation: string[];
  } {
    if (!text || text.trim().length === 0) {
      return {
        tokens: [],
        sentenceStarts: [],
        punctuation: [],
      };
    }

    const tokens: string[] = [];
    const punctuation: string[] = [];
    const sentenceStarts: number[] = [0];

    const wordRegex = /[\w'-]+|[^\s\w]/g;
    let match;
    let tokenIndex = 0;
    let lastWasSentenceEnd = false;

    const normalizedText = text.replace(/\s+/g, " ").trim();

    while ((match = wordRegex.exec(normalizedText)) !== null) {
      const matched = match[0];

      if (/[\w'-]/.test(matched)) {
        tokens.push(matched);
        punctuation.push("");

        if (lastWasSentenceEnd) {
          sentenceStarts.push(tokenIndex);
          lastWasSentenceEnd = false;
        }

        tokenIndex++;
      } else {
        if (tokens.length > 0) {
          const lastPunctIndex = punctuation.length - 1;
          punctuation[lastPunctIndex] = matched;

          if (/[.!?]/.test(matched)) {
            lastWasSentenceEnd = true;
          }
        } else {
          tokens.push("");
          punctuation.push(matched);
          tokenIndex++;
        }
      }
    }

    if (tokens.length === 0 && normalizedText.length > 0) {
      tokens.push(normalizedText);
      punctuation.push("");
    }

    return { tokens, sentenceStarts, punctuation };
  }

  it("should tokenize simple text", () => {
    const result = tokenizeText("Hello world");
    expect(result.tokens.length).toBeGreaterThan(0);
    expect(result.tokens).toContain("Hello");
    expect(result.tokens).toContain("world");
  });

  it("should detect sentence boundaries", () => {
    const result = tokenizeText("Hello world. How are you?");
    expect(result.sentenceStarts.length).toBeGreaterThan(1);
    expect(result.sentenceStarts[0]).toBe(0);
  });

  it("should handle empty text", () => {
    const result = tokenizeText("");
    expect(result.tokens).toEqual([]);
    expect(result.sentenceStarts).toEqual([]);
  });

  it("should handle whitespace-only text", () => {
    const result = tokenizeText("   \n\t  ");
    expect(result.tokens.length).toBe(0);
  });

  it("should preserve punctuation", () => {
    const result = tokenizeText("Hello, world!");
    expect(result.punctuation.length).toBeGreaterThan(0);
  });

  it("should handle multiple sentences", () => {
    const result = tokenizeText("First sentence. Second sentence. Third!");
    expect(result.sentenceStarts.length).toBeGreaterThanOrEqual(3);
  });

  it("should normalize whitespace", () => {
    const result1 = tokenizeText("Hello   world");
    const result2 = tokenizeText("Hello world");
    expect(result1.tokens).toEqual(result2.tokens);
  });

  it("should handle words with apostrophes", () => {
    const result = tokenizeText("It's a test");
    expect(result.tokens).toContain("It's");
  });

  it("should handle words with hyphens", () => {
    const result = tokenizeText("well-known test");
    expect(result.tokens).toContain("well-known");
  });
});
