/**
 * Web Worker for text tokenization
 * Splits text into word tokens, detects sentence boundaries, and tracks sentence starts
 * Runs in a separate thread to avoid blocking the main UI thread
 */

import { tokenizeText as tokenizeTextShared, type TokenizeResult as SharedTokenizeResult } from "../lib/tokenizer";

export interface TokenizeMessage {
  type: "tokenize";
  text: string;
}

export interface TokenizeResult {
  type: "tokenize-result";
  tokens: string[];
  sentenceStarts: number[];
  punctuation: string[]; // Punctuation after each token (empty string if none)
}

export interface ErrorMessage {
  type: "error";
  error: string;
}

type WorkerMessage = TokenizeMessage | TokenizeResult | ErrorMessage;

/**
 * Tokenize text into words and detect sentence boundaries
 * Uses Unicode-aware tokenization with Intl.Segmenter when available
 * @param text - Raw text to tokenize
 * @returns Tokenization result with tokens, sentence starts, and punctuation
 */
function tokenizeText(text: string): TokenizeResult {
  const result: SharedTokenizeResult = tokenizeTextShared(text);
  return {
    type: "tokenize-result",
    tokens: result.tokens,
    sentenceStarts: result.sentenceStarts,
    punctuation: result.punctuation,
  };
}

// Worker message handler
self.addEventListener("message", (event: MessageEvent<TokenizeMessage>) => {
  try {
    const { type, text } = event.data;

    if (type === "tokenize") {
      const result = tokenizeText(text);
      self.postMessage(result);
    } else {
      self.postMessage({
        type: "error",
        error: `Unknown message type: ${type}`,
      } as ErrorMessage);
    }
  } catch (error) {
    self.postMessage({
      type: "error",
      error: error instanceof Error ? error.message : String(error),
    } as ErrorMessage);
  }
});

// Export for TypeScript type checking (not used at runtime)
export {};
