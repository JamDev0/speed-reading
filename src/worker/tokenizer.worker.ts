/**
 * Web Worker for text tokenization
 * Splits text into word tokens, detects sentence boundaries, and tracks sentence starts
 * Runs in a separate thread to avoid blocking the main UI thread
 */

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
 * @param text - Raw text to tokenize
 * @returns Tokenization result with tokens, sentence starts, and punctuation
 */
function tokenizeText(text: string): TokenizeResult {
  if (!text || text.trim().length === 0) {
    return {
      type: "tokenize-result",
      tokens: [],
      sentenceStarts: [],
      punctuation: [],
    };
  }

  const tokens: string[] = [];
  const punctuation: string[] = [];
  const sentenceStarts: number[] = [0]; // First token is always a sentence start

  // Regex to match words and punctuation
  // Matches: word characters, apostrophes in words, hyphens in words
  // Also captures trailing punctuation
  const wordRegex = /[\w'-]+|[^\s\w]/g;
  let match;
  let tokenIndex = 0;
  let lastWasSentenceEnd = false;

  // Normalize whitespace: replace multiple spaces/newlines with single space
  const normalizedText = text.replace(/\s+/g, " ").trim();

  while ((match = wordRegex.exec(normalizedText)) !== null) {
    const matched = match[0];

    // Check if this is a word (contains word characters)
    if (/[\w'-]/.test(matched)) {
      // It's a word token
      tokens.push(matched);
      punctuation.push("");

      // Check if previous token ended a sentence
      if (lastWasSentenceEnd) {
        sentenceStarts.push(tokenIndex);
        lastWasSentenceEnd = false;
      }

      tokenIndex++;
    } else {
      // It's punctuation
      // Attach to previous token if exists, otherwise create empty token
      if (tokens.length > 0) {
        // Attach punctuation to the last token's punctuation
        const lastPunctIndex = punctuation.length - 1;
        punctuation[lastPunctIndex] = matched;

        // Check if this punctuation ends a sentence
        if (/[.!?]/.test(matched)) {
          lastWasSentenceEnd = true;
        }
      } else {
        // Punctuation at start - create empty token
        tokens.push("");
        punctuation.push(matched);
        tokenIndex++;
      }
    }
  }

  // Handle edge case: if text ends with punctuation but no word after
  // This is already handled above

  // Ensure we have at least one token if text exists
  if (tokens.length === 0 && normalizedText.length > 0) {
    tokens.push(normalizedText);
    punctuation.push("");
    // sentenceStarts already initialized with [0] above
  }

  return {
    type: "tokenize-result",
    tokens,
    sentenceStarts,
    punctuation,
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
