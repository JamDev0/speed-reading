/**
 * TextInput Component
 * Handles text input and paste for RSVP reading
 * 
 * Features:
 * - Paste text input (textarea)
 * - Triggers tokenization via Web Worker
 * - Computes lineMap for context display
 * - Updates text history
 * - Auto-saves reading position
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import { useWorker } from "@/hooks/useWorker";
import { computeLineMap } from "@/lib/text";
import { addToTextHistory, saveReadingPosition, setLastActiveTextId } from "@/lib/storage";

export function TextInput() {
  const { state, setText, resetPosition } = useAppState();
  const { text } = state;
  const { tokenize, result, isLoading, error } = useWorker();
  const [inputText, setInputText] = useState("");
  const [hasText, setHasText] = useState(false);
  const [tokenizedText, setTokenizedText] = useState<string>("");

  // Check if we already have text loaded
  useEffect(() => {
    setHasText(text.tokens.length > 0);
  }, [text.tokens.length]);

  // Handle tokenization result
  useEffect(() => {
    if (!result || result.type !== "tokenize-result") {
      return;
    }

    // Use the text that was actually tokenized (not current inputText which may have changed)
    const rawText = tokenizedText;

    const { tokens, sentenceStarts, punctuation } = result;

    // Compute lineMap using viewport width (or default 375 for mobile)
    const viewportWidth =
      typeof window !== "undefined" ? window.innerWidth : 375;
    const lineMap = computeLineMap(tokens, viewportWidth);

    // Update text history first to get the text ID
    const textId = addToTextHistory(rawText);

    // Create complete TextState object
    const textState = {
      id: textId,
      raw: rawText,
      tokens,
      sentenceStarts,
      punctuation,
      lineMap,
    };

    // Set text in state
    setText(textState);

    // Reset position to start
    resetPosition();

    // Save last active text ID
    setLastActiveTextId(textId);

    // Auto-save reading position (at start)
    saveReadingPosition(textId, 0, 0);

    // Clear input after successful tokenization
    setInputText("");
    setTokenizedText("");
  }, [result, tokenizedText, setText, resetPosition]);

  // Handle paste event
  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      e.preventDefault();
      const pastedText = e.clipboardData.getData("text");
      if (pastedText.trim()) {
        setInputText(pastedText);
        setTokenizedText(pastedText);
        tokenize(pastedText);
      }
    },
    [tokenize]
  );

  // Handle manual input
  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
  }, []);

  // Handle submit
  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmedText = inputText.trim();
      if (trimmedText) {
        setTokenizedText(trimmedText);
        tokenize(trimmedText);
      }
    },
    [inputText, tokenize]
  );

  // If we already have text loaded, show a simple message or allow clearing
  if (hasText) {
    return (
      <div className="p-4 bg-gray-900/50 rounded-lg border border-gray-800">
        <p className="text-sm text-gray-400 mb-2">
          Text loaded ({text.tokens.length} words)
        </p>
        <button
          onClick={() => {
            setText({
              id: null,
              raw: "",
              tokens: [],
              sentenceStarts: [],
              punctuation: [],
              lineMap: [],
            });
            resetPosition();
            setHasText(false);
          }}
          className="text-xs text-red-400 hover:text-red-300 underline"
        >
          Clear text
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 bg-gray-900/50 rounded-lg border border-gray-800">
      <form onSubmit={handleSubmit} className="space-y-3">
        <label htmlFor="text-input" className="block text-sm font-medium text-gray-300">
          Paste or type text to begin reading
        </label>
        <textarea
          id="text-input"
          data-testid="text-input"
          value={inputText}
          onChange={handleChange}
          onPaste={handlePaste}
          placeholder="Paste your text here or type it..."
          className="w-full min-h-[120px] px-3 py-2 bg-gray-950 border border-gray-700 rounded text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
          disabled={isLoading}
        />
        {error && (
          <p className="text-sm text-red-400" role="alert">
            Error: {error}
          </p>
        )}
        {isLoading && (
          <p className="text-sm text-gray-400">Processing text...</p>
        )}
        {!isLoading && inputText.trim() && (
          <button
            type="submit"
            className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-medium transition-colors"
          >
            Start Reading
          </button>
        )}
      </form>
    </div>
  );
}
