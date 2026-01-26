/**
 * Text processing utilities for line wrapping and context display
 * Precomputes line maps for efficient context peek during scrubbing
 */

/**
 * Calculate line wrapping for text based on viewport width
 * Splits tokens into lines that fit within the specified width
 * @param tokens - Array of word tokens
 * @param viewportWidth - Width in pixels (defaults to typical mobile width)
 * @param fontSize - Font size in pixels (defaults to 16px for context lines)
 * @param padding - Horizontal padding in pixels (defaults to 32px total)
 * @returns Array of lines, each line is a string of space-separated tokens
 */
export function computeLineMap(
  tokens: string[],
  viewportWidth: number = 375, // Typical mobile viewport width
  fontSize: number = 16,
  padding: number = 32
): string[] {
  if (tokens.length === 0) {
    return [];
  }

  // Approximate character width (monospace approximation)
  // Average character width is roughly 0.6 * fontSize for most fonts
  const charWidth = fontSize * 0.6;
  const availableWidth = viewportWidth - padding;

  const lines: string[] = [];
  let currentLine: string[] = [];
  let currentLineWidth = 0;

  for (const token of tokens) {
    // Calculate width needed for this token (including space before it)
    const spaceWidth = currentLine.length > 0 ? charWidth : 0; // Space before token if not first
    const tokenWidth = token.length * charWidth;
    const totalWidth = currentLineWidth + spaceWidth + tokenWidth;

    if (totalWidth > availableWidth && currentLine.length > 0) {
      // Current line is full, start a new line
      lines.push(currentLine.join(" "));
      currentLine = [token];
      currentLineWidth = tokenWidth;
    } else {
      // Add token to current line
      currentLine.push(token);
      currentLineWidth = totalWidth;
    }
  }

  // Add the last line if it has content
  if (currentLine.length > 0) {
    lines.push(currentLine.join(" "));
  }

  return lines;
}

/**
 * Get context lines around a specific word index
 * Returns previous N and next N lines based on the word's position
 * @param lineMap - Precomputed line map (array of line strings)
 * @param wordIndex - Current word index
 * @param tokens - Array of tokens to map word index to line
 * @param contextLines - Number of lines to show before and after (default 5)
 * @returns Object with previousLines, nextLines, currentLineIndex, and currentWordInLine
 */
export function getContextLines(
  lineMap: string[],
  wordIndex: number,
  tokens: string[],
  contextLines: number = 5
): { 
  previousLines: string[]; 
  nextLines: string[]; 
  currentLineIndex: number;
  currentWordInLine: number; // Word index within the current line (0-based)
  currentWord: string; // The actual current word token
} {
  if (lineMap.length === 0 || tokens.length === 0) {
    return {
      previousLines: [],
      nextLines: [],
      currentLineIndex: 0,
      currentWordInLine: 0,
      currentWord: "",
    };
  }

  // Find which line contains the current word index
  let currentLineIndex = 0;
  let tokenCount = 0;
  let currentWordInLine = 0;

  for (let i = 0; i < lineMap.length; i++) {
    const lineTokens = lineMap[i].split(/\s+/).filter((t) => t.length > 0);
    const lineTokenCount = lineTokens.length;

    if (tokenCount + lineTokenCount > wordIndex) {
      currentLineIndex = i;
      currentWordInLine = wordIndex - tokenCount;
      break;
    }

    tokenCount += lineTokenCount;
  }

  // Clamp currentLineIndex to valid range
  currentLineIndex = Math.min(currentLineIndex, lineMap.length - 1);

  // Get the current word token
  const currentWord = wordIndex >= 0 && wordIndex < tokens.length ? tokens[wordIndex] : "";

  // Get previous lines
  const startIndex = Math.max(0, currentLineIndex - contextLines);
  const previousLines = lineMap.slice(startIndex, currentLineIndex);

  // Get next lines
  const endIndex = Math.min(
    lineMap.length,
    currentLineIndex + contextLines + 1
  );
  const nextLines = lineMap.slice(currentLineIndex + 1, endIndex);

  return {
    previousLines,
    nextLines,
    currentLineIndex,
    currentWordInLine,
    currentWord,
  };
}

/**
 * Find the line index that contains a given word index
 * @param lineMap - Precomputed line map
 * @param wordIndex - Word index to find
 * @param tokens - Array of tokens
 * @returns Line index, or -1 if not found
 */
export function findLineIndexForWord(
  lineMap: string[],
  wordIndex: number,
  tokens: string[]
): number {
  if (lineMap.length === 0 || tokens.length === 0 || wordIndex < 0) {
    return -1;
  }

  let tokenCount = 0;
  for (let i = 0; i < lineMap.length; i++) {
    const lineTokens = lineMap[i].split(/\s+/).filter((t) => t.length > 0);
    const lineTokenCount = lineTokens.length;

    if (tokenCount + lineTokenCount > wordIndex) {
      return i;
    }

    tokenCount += lineTokenCount;
  }

  // Word index is beyond the last line
  return lineMap.length - 1;
}

/**
 * Find the previous sentence start index from a given word index
 * Used for "jump back one sentence" functionality
 * 
 * Behavior:
 * - If wordIndex is exactly at a sentence start, return the previous sentence start
 * - Otherwise, return the start of the sentence containing wordIndex
 * - If at the first sentence, return 0
 * 
 * @param wordIndex - Current word index
 * @param sentenceStarts - Array of word indices where sentences start (sorted ascending)
 * @returns Word index of sentence start to jump to (current sentence start, or previous if at boundary)
 */
export function findPreviousSentenceStart(
  wordIndex: number,
  sentenceStarts: number[]
): number {
  // Handle edge cases
  if (sentenceStarts.length === 0) {
    return 0;
  }

  if (wordIndex < 0) {
    return 0;
  }

  // If wordIndex is before the first sentence start, return 0
  if (wordIndex < sentenceStarts[0]) {
    return 0;
  }

  // Find which sentence contains the current wordIndex
  // sentenceStarts is sorted ascending, so we iterate to find the last sentence start <= wordIndex
  let currentSentenceIndex = 0;
  for (let i = 0; i < sentenceStarts.length; i++) {
    if (wordIndex >= sentenceStarts[i]) {
      currentSentenceIndex = i;
    } else {
      // We've passed the sentence containing wordIndex
      break;
    }
  }

  // Check if wordIndex is exactly at a sentence start
  if (wordIndex === sentenceStarts[currentSentenceIndex]) {
    // At sentence boundary: return previous sentence start (or 0 if at first sentence)
    if (currentSentenceIndex === 0) {
      return 0;
    }
    return sentenceStarts[currentSentenceIndex - 1];
  }

  // WordIndex is within a sentence: return the start of that sentence
  // If we're in the first sentence (index 0), return 0
  if (currentSentenceIndex === 0) {
    return 0;
  }

  // Return the start of the current sentence
  return sentenceStarts[currentSentenceIndex];
}

/**
 * Strip leading and trailing punctuation from a word
 * Used for fixation line alignment (middle letter calculation)
 * 
 * @param word - Word token that may include punctuation
 * @returns Word with leading/trailing punctuation removed
 */
export function stripPunctuation(word: string): string {
  // Remove leading punctuation
  const withoutLeading = word.replace(/^[^\w]+/, "");
  // Remove trailing punctuation
  const withoutTrailing = withoutLeading.replace(/[^\w]+$/, "");
  return withoutTrailing;
}

/**
 * Find the middle letter index of a word (ignoring punctuation)
 * For even-length words, uses left-middle (e.g., "word" -> index 1, "hello" -> index 2)
 * 
 * @param word - Word token (may include punctuation)
 * @returns Index of the middle letter (0-based), or -1 if no letters found
 */
export function findMiddleLetterIndex(word: string): number {
  const stripped = stripPunctuation(word);
  if (stripped.length === 0) {
    return -1;
  }
  // For even length, use left-middle: Math.floor((length - 1) / 2)
  // Examples: "word" (4 chars) -> index 1, "hello" (5 chars) -> index 2
  return Math.floor((stripped.length - 1) / 2);
}

/**
 * Get the target word for fixation alignment
 * - Word mode: returns the current word
 * - Sentence mode: returns the first word of the sentence
 * 
 * @param wordIndex - Current word index
 * @param tokens - Array of word tokens
 * @param sentenceStarts - Array of sentence start indices
 * @param chunkSize - "word" or "sentence"
 * @returns Target word token for alignment, or empty string if not found
 */
export function getTargetWordForAlignment(
  wordIndex: number,
  tokens: string[],
  sentenceStarts: number[],
  chunkSize: "word" | "sentence"
): string {
  if (tokens.length === 0 || wordIndex < 0 || wordIndex >= tokens.length) {
    return "";
  }

  if (chunkSize === "word") {
    return tokens[wordIndex] || "";
  }

  // Sentence mode: find first word of current sentence
  let sentenceIndex = 0;
  for (let i = 0; i < sentenceStarts.length; i++) {
    if (wordIndex >= sentenceStarts[i]) {
      sentenceIndex = i;
    } else {
      break;
    }
  }

  const sentenceStart = sentenceStarts[sentenceIndex];
  if (sentenceStart >= 0 && sentenceStart < tokens.length) {
    return tokens[sentenceStart] || "";
  }

  return "";
}

/**
 * Split a sentence into phrase chunks at punctuation boundaries
 * Used when a sentence is too long to fit in the reading area
 * Splits at commas, semicolons, em dashes, and colons
 * 
 * @param tokens - Array of word tokens for the sentence
 * @param punctuation - Array of punctuation strings (one per token)
 * @param sentenceStart - Starting index of the sentence in the full token array
 * @param sentenceEnd - Ending index (exclusive) of the sentence
 * @returns Array of phrase chunks, each chunk is an array of token indices
 */
export function splitSentenceIntoPhrases(
  tokens: string[],
  punctuation: string[],
  sentenceStart: number,
  sentenceEnd: number
): number[][] {
  const phrases: number[][] = [];
  let currentPhrase: number[] = [];
  
  // Punctuation marks that can split phrases
  const phraseBoundaryPunctuation = /[,;:—–]/; // comma, semicolon, colon, em dash, en dash
  
  for (let i = sentenceStart; i < sentenceEnd; i++) {
    currentPhrase.push(i);
    
    // Check if this token has phrase-boundary punctuation
    const punct = punctuation[i] || "";
    if (phraseBoundaryPunctuation.test(punct)) {
      // End current phrase and start a new one
      if (currentPhrase.length > 0) {
        phrases.push([...currentPhrase]);
        currentPhrase = [];
      }
    }
  }
  
  // Add the last phrase if it has content
  if (currentPhrase.length > 0) {
    phrases.push(currentPhrase);
  }
  
  // If no phrase boundaries found, return the whole sentence as one phrase
  if (phrases.length === 0) {
    phrases.push(Array.from({ length: sentenceEnd - sentenceStart }, (_, i) => sentenceStart + i));
  }
  
  return phrases;
}

/**
 * Check if text fits within the specified number of lines
 * Uses canvas measurement to accurately determine line wrapping
 * 
 * @param text - Text to measure
 * @param maxLines - Maximum number of lines allowed (default 3)
 * @param fontSize - Font size in pixels
 * @param fontFamily - Font family
 * @param fontWeight - Font weight
 * @param viewportWidth - Viewport width in pixels
 * @param padding - Horizontal padding in pixels (total, will be split)
 * @returns Object with fits property and actual line count
 */
export function checkTextFitsInLines(
  text: string,
  maxLines: number = 3,
  fontSize: number = 48, // Default RSVP word size
  fontFamily: string = "system-ui, -apple-system, sans-serif",
  fontWeight: string = "500",
  viewportWidth: number = 375,
  padding: number = 64 // 32px on each side
): { fits: boolean; lineCount: number; needsScaling: boolean; scaleFactor: number } {
  if (!text || text.trim().length === 0) {
    return { fits: true, lineCount: 0, needsScaling: false, scaleFactor: 1.0 };
  }
  
  // Create canvas for measurement
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    // Fallback: assume it fits if we can't measure
    return { fits: true, lineCount: 1, needsScaling: false, scaleFactor: 1.0 };
  }
  
  context.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  const availableWidth = viewportWidth - padding;
  const lineHeight = fontSize * 1.2; // Approximate line height
  
  // Measure text and calculate line wrapping
  const words = text.split(/\s+/);
  let lineCount = 1;
  let currentLineWidth = 0;
  let maxLineWidth = 0;
  
  for (const word of words) {
    const wordWidth = context.measureText(word).width;
    const spaceWidth = currentLineWidth > 0 ? context.measureText(" ").width : 0;
    const totalWidth = currentLineWidth + spaceWidth + wordWidth;
    
    if (totalWidth > availableWidth && currentLineWidth > 0) {
      // Word doesn't fit on current line, wrap to next line
      lineCount++;
      currentLineWidth = wordWidth;
    } else {
      currentLineWidth = totalWidth;
    }
    
    maxLineWidth = Math.max(maxLineWidth, currentLineWidth);
  }
  
  // Check if a single word is too wide (needs scaling)
  let needsScaling = false;
  let scaleFactor = 1.0;
  
  if (words.length === 1 && maxLineWidth > availableWidth) {
    // Single word doesn't fit - calculate scale factor
    needsScaling = true;
    scaleFactor = Math.max(0.5, availableWidth / maxLineWidth); // Don't scale below 50%
  }
  
  const fits = lineCount <= maxLines && !needsScaling;
  
  return { fits, lineCount, needsScaling, scaleFactor };
}
