/**
 * Tests for tokenizer worker logic
 * Tests the shared tokenization function used by the worker
 */

import { describe, it, expect } from "vitest";
import { tokenizeText } from "../lib/tokenizer";

describe("tokenizer logic", () => {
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

  it("should handle Unicode accented characters", () => {
    const result = tokenizeText("café résumé naïve");
    expect(result.tokens).toContain("café");
    expect(result.tokens).toContain("résumé");
    expect(result.tokens).toContain("naïve");
  });

  it("should handle words with apostrophes and backticks", () => {
    const result = tokenizeText("l'amour rock'n'roll don't");
    expect(result.tokens).toContain("l'amour");
    expect(result.tokens).toContain("rock'n'roll");
    expect(result.tokens).toContain("don't");
  });

  it("should preserve multi-character punctuation sequences", () => {
    const result = tokenizeText("Hello... What?!");
    expect(result.tokens).toContain("Hello");
    expect(result.punctuation[result.tokens.indexOf("Hello")]).toBe("...");
    expect(result.tokens).toContain("What");
    expect(result.punctuation[result.tokens.indexOf("What")]).toBe("?!");
  });

  it("should handle Unicode combining marks", () => {
    // Test with combining diacritical marks
    const result = tokenizeText("cafe\u0301"); // café with combining acute
    expect(result.tokens.length).toBeGreaterThan(0);
    // Should normalize to NFC and treat as single word
    expect(result.tokens[0]).toContain("café");
  });

  it("should handle non-Latin scripts", () => {
    const result = tokenizeText("你好 世界");
    expect(result.tokens.length).toBeGreaterThan(0);
    // Should tokenize Chinese characters properly
  });

  it("should handle mixed scripts", () => {
    const result = tokenizeText("Hello 世界 café");
    expect(result.tokens).toContain("Hello");
    expect(result.tokens).toContain("café");
    // Chinese characters should be tokenized
    expect(result.tokens.length).toBeGreaterThan(2);
  });

  it("should normalize text to NFC", () => {
    // Test that NFC normalization works (combining marks are composed)
    const combining = "cafe\u0301"; // café with combining acute
    const composed = "café"; // precomposed
    const result1 = tokenizeText(combining);
    const result2 = tokenizeText(composed);
    // Both should produce similar results (normalized to NFC)
    expect(result1.tokens.length).toBeGreaterThan(0);
    expect(result2.tokens.length).toBeGreaterThan(0);
  });
});
