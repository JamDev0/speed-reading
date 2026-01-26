/**
 * ReaderDisplay Component
 * Displays the current word/chunk for RSVP reading with vertical fixation line
 * 
 * Features:
 * - Centered word display (large, high-contrast)
 * - Vertical fixation line (red, subtle) aligned to middle letter of target word
 * - Dark theme aesthetic (black background)
 * - Supports word vs sentence chunk size
 * - Optimized for 60fps performance (minimal reflows)
 */

"use client";

import { useMemo, useRef, useEffect, useState } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import {
  getTargetWordForAlignment,
  findMiddleLetterIndex,
  stripPunctuation,
  splitSentenceIntoPhrases,
  checkTextFitsInLines,
} from "@/lib/text";
import { PunctuationCue } from "./PunctuationCue";

export function ReaderDisplay() {
  const { state } = useAppState();
  const { text, position, playback } = state;
  const { tokens, sentenceStarts, punctuation } = text;
  const { wordIndex } = position;
  const { chunkSize, punctuationPauseEnabled, wpm, status } = playback;
  const textRef = useRef<HTMLParagraphElement>(null);
  const [fixationOffset, setFixationOffset] = useState(0);
  const [fontScale, setFontScale] = useState(1.0);
  
  // Get punctuation for current word
  const currentPunctuation = useMemo(() => {
    if (wordIndex >= 0 && wordIndex < punctuation.length) {
      return punctuation[wordIndex] || "";
    }
    return "";
  }, [wordIndex, punctuation]);

  // Get current word or chunk to display (with sentence-fit logic)
  const displayText = useMemo(() => {
    if (tokens.length === 0 || wordIndex >= tokens.length) {
      return "";
    }

    if (chunkSize === "sentence") {
      // Find which sentence we're in
      let sentenceIndex = 0;
      for (let i = 0; i < sentenceStarts.length; i++) {
        if (wordIndex >= sentenceStarts[i]) {
          sentenceIndex = i;
        } else {
          break;
        }
      }

      // Get the start and end of the current sentence
      const sentenceStart = sentenceStarts[sentenceIndex];
      const sentenceEnd =
        sentenceIndex < sentenceStarts.length - 1
          ? sentenceStarts[sentenceIndex + 1]
          : tokens.length;

      // Get full sentence text
      const fullSentence = tokens.slice(sentenceStart, sentenceEnd).join(" ");
      
      // Check if sentence fits in 3 lines (default max)
      // We'll check this in useEffect after render to get actual font metrics
      // For now, try to split into phrases if sentence is very long
      const sentenceTokenCount = sentenceEnd - sentenceStart;
      
      // If sentence has more than 15 words, try splitting into phrases
      if (sentenceTokenCount > 15) {
        const phrases = splitSentenceIntoPhrases(
          tokens,
          punctuation,
          sentenceStart,
          sentenceEnd
        );
        
        // Find which phrase contains the current wordIndex
        for (const phrase of phrases) {
          if (phrase.includes(wordIndex)) {
            // Return this phrase
            const phraseTokens = phrase.map(i => tokens[i]);
            return phraseTokens.join(" ");
          }
        }
      }
      
      // Return full sentence (will be checked for fit in useEffect)
      return fullSentence;
    } else {
      // Word mode: display single word
      return tokens[wordIndex] || "";
    }
  }, [tokens, wordIndex, chunkSize, sentenceStarts, punctuation]);
  
  // Check if display text fits and adjust font scale if needed
  useEffect(() => {
    if (!textRef.current || !displayText) {
      setFontScale(1.0);
      return;
    }
    
    try {
      const computedStyle = window.getComputedStyle(textRef.current);
      const fontSize = parseFloat(computedStyle.fontSize);
      const fontFamily = computedStyle.fontFamily;
      const fontWeight = computedStyle.fontWeight;
      const viewportWidth = window.innerWidth || 375;
      
      const fitResult = checkTextFitsInLines(
        displayText,
        3, // max 3 lines
        fontSize,
        fontFamily,
        fontWeight,
        viewportWidth,
        64 // 32px padding on each side
      );
      
      if (fitResult.needsScaling) {
        setFontScale(fitResult.scaleFactor);
      } else {
        setFontScale(1.0);
      }
    } catch (error) {
      // Fallback: don't scale if measurement fails
      setFontScale(1.0);
    }
  }, [displayText]);

  // Get target word for fixation alignment
  const targetWord = useMemo(() => {
    return getTargetWordForAlignment(
      wordIndex,
      tokens,
      sentenceStarts,
      chunkSize
    );
  }, [wordIndex, tokens, sentenceStarts, chunkSize]);

  // Render display text with red middle letter
  const renderDisplayText = useMemo(() => {
    if (!displayText || !targetWord) {
      return displayText || "";
    }

    // Find middle letter index in target word
    const middleIndex = findMiddleLetterIndex(targetWord);
    if (middleIndex === -1) {
      return displayText;
    }

    const strippedWord = stripPunctuation(targetWord);
    if (strippedWord.length === 0) {
      return displayText;
    }

    // Find the position of the target word in displayText
    let targetWordStart = -1;
    let targetWordEnd = -1;

    if (chunkSize === "word") {
      // Word mode: displayText is the target word itself
      targetWordStart = 0;
      targetWordEnd = displayText.length;
    } else {
      // Sentence mode: find first word (target word) in displayText
      const firstWordMatch = displayText.match(new RegExp(`\\b${targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`));
      if (firstWordMatch && firstWordMatch.index !== undefined) {
        targetWordStart = firstWordMatch.index;
        targetWordEnd = targetWordStart + targetWord.length;
      } else {
        // Fallback: try to find word without word boundary
        const index = displayText.indexOf(targetWord);
        if (index !== -1) {
          targetWordStart = index;
          targetWordEnd = index + targetWord.length;
        }
      }
    }

    if (targetWordStart === -1) {
      return displayText;
    }

    // Find the position of the middle letter in displayText
    // Need to account for leading punctuation in targetWord
    const leadingPunctuation = targetWord.match(/^[^\w]+/)?.[0] || "";
    const leadingPunctuationLength = leadingPunctuation.length;
    const middleLetterPositionInWord = leadingPunctuationLength + middleIndex;
    const middleLetterPositionInDisplay = targetWordStart + middleLetterPositionInWord;

    // Split displayText and insert red span around middle letter
    const beforeMiddle = displayText.substring(0, middleLetterPositionInDisplay);
    const middleLetter = displayText.substring(middleLetterPositionInDisplay, middleLetterPositionInDisplay + 1);
    const afterMiddle = displayText.substring(middleLetterPositionInDisplay + 1);

    return (
      <>
        {beforeMiddle}
        <span style={{ color: "rgb(255, 0, 0)" }}>{middleLetter}</span>
        {afterMiddle}
      </>
    );
  }, [displayText, targetWord, chunkSize]);

  // Calculate fixation line offset to align with middle letter
  useEffect(() => {
    if (!textRef.current || !targetWord || targetWord.length === 0) {
      setFixationOffset(0);
      return;
    }

    try {
      // Get computed styles to match the actual rendered font
      const computedStyle = window.getComputedStyle(textRef.current);
      const fontSize = parseFloat(computedStyle.fontSize);
      const fontFamily = computedStyle.fontFamily;
      const fontWeight = computedStyle.fontWeight;

      // Create a canvas to measure text width accurately
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) {
        setFixationOffset(0);
        return;
      }

      context.font = `${fontWeight} ${fontSize}px ${fontFamily}`;

      // Find middle letter index
      const middleIndex = findMiddleLetterIndex(targetWord);
      if (middleIndex === -1) {
        setFixationOffset(0);
        return;
      }

      // Strip punctuation to get the actual word for measurement
      const strippedWord = stripPunctuation(targetWord);
      if (strippedWord.length === 0) {
        setFixationOffset(0);
        return;
      }

      // Measure text up to and including the middle letter
      const textBeforeMiddle = strippedWord.substring(0, middleIndex + 1);
      const textUpToMiddle = context.measureText(textBeforeMiddle);
      const textUpToMiddleBefore = context.measureText(
        strippedWord.substring(0, middleIndex)
      );

      // Calculate the center of the middle letter
      // The offset is from the start of the stripped word
      const middleLetterCenter =
        textUpToMiddleBefore.width +
        (textUpToMiddle.width - textUpToMiddleBefore.width) / 2;

      // Measure the full display text to find where the target word starts
      // For word mode, displayText is the target word itself
      // For sentence mode, we need to find where the first word starts
      let targetWordStart = 0;
      if (chunkSize === "sentence" && displayText) {
        // Find the first word in the sentence
        let sentenceIndex = 0;
        for (let i = 0; i < sentenceStarts.length; i++) {
          if (wordIndex >= sentenceStarts[i]) {
            sentenceIndex = i;
          } else {
            break;
          }
        }
        const sentenceStart = sentenceStarts[sentenceIndex];
        const firstWord = tokens[sentenceStart] || "";

        // Find position of first word in displayText
        const firstWordIndex = displayText.indexOf(firstWord);
        if (firstWordIndex !== -1) {
          // Measure text up to the first word
          const textBeforeFirstWord = displayText.substring(0, firstWordIndex);
          targetWordStart = context.measureText(textBeforeFirstWord).width;

          // Add offset for leading punctuation if any
          const leadingPunctuation = firstWord.match(/^[^\w]+/)?.[0] || "";
          if (leadingPunctuation) {
            targetWordStart += context.measureText(leadingPunctuation).width;
          }
        }
      }

      // Total offset from center: targetWordStart + middleLetterCenter - (full text width / 2)
      const fullTextWidth = context.measureText(displayText || "").width;
      const offset = targetWordStart + middleLetterCenter - fullTextWidth / 2;

      setFixationOffset(offset);
    } catch (error) {
      // Fallback to centered alignment if measurement fails (e.g., in test environment)
      setFixationOffset(0);
    }
  }, [displayText, targetWord, chunkSize, tokens, sentenceStarts, wordIndex]);

  // Don't render if no text
  if (tokens.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-foreground/50 text-lg">No text loaded</p>
      </div>
    );
  }

  return (
    <div className="relative flex items-center justify-center h-full w-full" data-testid="reader-display">
      {/* Vertical fixation line - aligned to middle letter, subtle red */}
      <div
        className="absolute top-0 bottom-0 w-px bg-fixation/30 pointer-events-none"
        style={{
          left: "50%",
          transform: `translateX(calc(-50% + ${fixationOffset}px))`,
        }}
        aria-hidden="true"
      />

      {/* Word display - centered, large, high-contrast */}
      <div className="relative z-10 px-8">
        <p
          ref={textRef}
          className="text-foreground font-medium text-rsvp-word-mobile md:text-rsvp-word text-center rsvp-word-transition"
          style={{
            // Use will-change for better performance
            willChange: "contents",
            // Prevent layout shifts
            minHeight: "4rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            // Apply font scaling if needed (for oversized single words)
            transform: fontScale !== 1.0 ? `scale(${fontScale})` : undefined,
            transformOrigin: "center",
          }}
          aria-live="polite"
          aria-atomic="true"
        >
          {renderDisplayText || "\u00A0"}
        </p>
        {/* Punctuation visual cue */}
        <PunctuationCue
          punctuation={currentPunctuation}
          wpm={wpm}
          punctuationPauseEnabled={punctuationPauseEnabled}
          isPlaying={status === "playing"}
        />
      </div>
    </div>
  );
}
