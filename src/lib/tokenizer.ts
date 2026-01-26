/**
 * Shared tokenization logic for use in worker and tests
 * Unicode-aware tokenization with Intl.Segmenter support
 */

export interface TokenizeResult {
  tokens: string[];
  sentenceStarts: number[];
  punctuation: string[]; // Punctuation after each token (empty string if none)
}

/**
 * Check if a character is a Unicode letter (including accented characters)
 * Uses Unicode property escapes for better Unicode support
 */
function isUnicodeLetter(char: string): boolean {
  // Unicode letter categories: \p{L} includes all Unicode letters
  // Also includes combining marks (\p{M}) that are part of accented characters
  return /\p{L}/u.test(char);
}

/**
 * Check if a character is punctuation
 */
function isPunctuation(char: string): boolean {
  // Unicode punctuation categories
  return /\p{P}/u.test(char);
}

/**
 * Check if a character is whitespace
 */
function isWhitespace(char: string): boolean {
  return /\s/.test(char);
}

/**
 * Tokenize text using Intl.Segmenter when available (Unicode-aware)
 * Falls back to Unicode regex for older browsers
 * @param text - Raw text to tokenize (will be normalized to NFC)
 * @returns Tokenization result with tokens, sentence starts, and punctuation
 */
function tokenizeWithSegmenter(text: string): TokenizeResult {
  const tokens: string[] = [];
  const punctuation: string[] = [];
  const sentenceStarts: number[] = [0];
  let tokenIndex = 0;
  let lastWasSentenceEnd = false;

  // Normalize to NFC (canonical composition) for consistent Unicode handling
  const normalizedText = text.normalize("NFC").replace(/\s+/g, " ").trim();

  if (!normalizedText) {
    return {
      tokens: [],
      sentenceStarts: [],
      punctuation: [],
    };
  }

  try {
    // Try to use Intl.Segmenter if available (Chrome 87+, Firefox 125+, Safari 16.4+)
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
      const segmenter = new Intl.Segmenter("en", {
        granularity: "word",
      });

      const segments = Array.from(segmenter.segment(normalizedText));
      let currentWord = "";
      let currentPunct = "";
      let lastWasWordLike = false;

      for (let i = 0; i < segments.length; i++) {
        const segment = segments[i];
        const char = segment.segment;

        if (segment.isWordLike) {
          // Word-like segment
          if (currentWord && lastWasWordLike) {
            // If we already have a word and this is also word-like, combine them
            // (handles cases where Intl.Segmenter splits hyphenated words)
            currentWord += char;
          } else {
            currentWord += char;
          }
          lastWasWordLike = true;
        } else if (char === "-" || char === "'" || char === "`") {
          // Hyphen, apostrophe, or backtick - treat as part of word if between word-like segments
          if (currentWord && i + 1 < segments.length) {
            // Check if next segment is word-like
            const nextSegment = segments[i + 1];
            if (nextSegment.isWordLike) {
              // Hyphen/apostrophe between words - include in current word
              currentWord += char;
              lastWasWordLike = true;
              continue;
            }
          }
          // Standalone hyphen/apostrophe - treat as punctuation
          currentPunct += char;
          lastWasWordLike = false;
        } else if (isPunctuation(char)) {
          // Punctuation character
          currentPunct += char;
          lastWasWordLike = false;
        } else if (isWhitespace(char)) {
          // Whitespace - end current word if any
          if (currentWord) {
            tokens.push(currentWord);
            punctuation.push("");
            if (lastWasSentenceEnd) {
              sentenceStarts.push(tokenIndex);
              lastWasSentenceEnd = false;
            }
            tokenIndex++;
            currentWord = "";
          }
          // Attach accumulated punctuation to previous token
          if (currentPunct && tokens.length > 0) {
            punctuation[punctuation.length - 1] = currentPunct;
            // Check if punctuation ends a sentence
            if (/[.!?]/.test(currentPunct)) {
              lastWasSentenceEnd = true;
            }
            currentPunct = "";
          }
          lastWasWordLike = false;
        } else {
          lastWasWordLike = false;
        }
      }

      // Handle remaining word and punctuation at end
      if (currentWord) {
        tokens.push(currentWord);
        punctuation.push(currentPunct || "");
        if (lastWasSentenceEnd) {
          sentenceStarts.push(tokenIndex);
        }
      } else if (currentPunct && tokens.length === 0) {
        // Punctuation at start
        tokens.push("");
        punctuation.push(currentPunct);
      } else if (currentPunct && tokens.length > 0) {
        punctuation[punctuation.length - 1] = currentPunct;
        if (/[.!?]/.test(currentPunct)) {
          lastWasSentenceEnd = true;
        }
      }
    } else {
      // Fallback: Unicode-aware regex tokenization
      return tokenizeWithUnicodeRegex(normalizedText);
    }
  } catch (error) {
    // If Intl.Segmenter fails, fall back to regex
    return tokenizeWithUnicodeRegex(normalizedText);
  }

  // Ensure we have at least one token if text exists
  if (tokens.length === 0 && normalizedText.length > 0) {
    tokens.push(normalizedText);
    punctuation.push("");
  }

  return {
    tokens,
    sentenceStarts,
    punctuation,
  };
}

/**
 * Fallback tokenization using Unicode-aware regex
 * Handles Unicode letters, apostrophes/backticks in words, and multi-punctuation
 */
function tokenizeWithUnicodeRegex(text: string): TokenizeResult {
  const tokens: string[] = [];
  const punctuation: string[] = [];
  const sentenceStarts: number[] = [0];
  let tokenIndex = 0;
  let lastWasSentenceEnd = false;

  // Unicode-aware regex:
  // - \p{L} matches Unicode letters
  // - \p{M} matches combining marks (accents)
  // - \p{N} matches Unicode numbers
  // - Allow apostrophes, backticks, and hyphens within words
  // - Match punctuation sequences separately
  const unicodeWordRegex = /[\p{L}\p{M}\p{N}]+(?:[''`-][\p{L}\p{M}\p{N}]+)*/gu;
  const punctuationRegex = /\p{P}+/gu;

  let lastIndex = 0;
  const textLength = text.length;
  let wordMatch: RegExpExecArray | null;
  let punctMatch: RegExpExecArray | null;

  // Reset regex lastIndex
  unicodeWordRegex.lastIndex = 0;
  punctuationRegex.lastIndex = 0;

  while (lastIndex < textLength) {
    // Find next word or punctuation
    unicodeWordRegex.lastIndex = lastIndex;
    punctuationRegex.lastIndex = lastIndex;

    wordMatch = unicodeWordRegex.exec(text);
    punctMatch = punctuationRegex.exec(text);

    // Determine which comes first
    let nextWordIndex = wordMatch ? wordMatch.index : textLength;
    let nextPunctIndex = punctMatch ? punctMatch.index : textLength;

    if (nextWordIndex < nextPunctIndex && wordMatch) {
      // Process word
      const word = wordMatch[0];
      tokens.push(word);
      punctuation.push("");
      if (lastWasSentenceEnd) {
        sentenceStarts.push(tokenIndex);
        lastWasSentenceEnd = false;
      }
      tokenIndex++;
      lastIndex = wordMatch.index + word.length;
    } else if (nextPunctIndex < nextWordIndex && punctMatch) {
      // Process punctuation (may be multi-character sequence)
      const punct = punctMatch[0];
      if (tokens.length > 0) {
        // Attach to previous token
        punctuation[punctuation.length - 1] = punct;
        if (/[.!?]/.test(punct)) {
          lastWasSentenceEnd = true;
        }
      } else {
        // Punctuation at start
        tokens.push("");
        punctuation.push(punct);
        tokenIndex++;
      }
      lastIndex = punctMatch.index + punct.length;
    } else {
      // Skip whitespace
      lastIndex++;
    }
  }

  // Ensure we have at least one token if text exists
  if (tokens.length === 0 && text.length > 0) {
    tokens.push(text);
    punctuation.push("");
  }

  return {
    tokens,
    sentenceStarts,
    punctuation,
  };
}

/**
 * Tokenize text into words and detect sentence boundaries
 * Uses Unicode-aware tokenization with Intl.Segmenter when available
 * @param text - Raw text to tokenize
 * @returns Tokenization result with tokens, sentence starts, and punctuation
 */
export function tokenizeText(text: string): TokenizeResult {
  if (!text || text.trim().length === 0) {
    return {
      tokens: [],
      sentenceStarts: [],
      punctuation: [],
    };
  }

  return tokenizeWithSegmenter(text);
}
