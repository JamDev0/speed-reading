/**
 * History Component
 * Displays text history list and allows restoring previous texts
 * 
 * Features:
 * - Display list of past texts via getTextHistory()
 * - Allow selection of previous text
 * - On selection: restore text and reading position
 * - Delete/clear history options
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import { useWorker } from "@/hooks/useWorker";
import { computeLineMap } from "@/lib/text";
import {
  getTextHistory,
  removeFromTextHistory,
  clearTextHistory,
  getReadingPosition,
  setLastActiveTextId,
  type TextHistoryItem,
} from "@/lib/storage";

interface HistoryProps {
  isOpen: boolean;
  onClose: () => void;
  onTextSelected?: () => void; // Called when text is selected (to close history)
}

export function History({ isOpen, onClose, onTextSelected }: HistoryProps) {
  const { setText, setWordIndex, setSentenceIndex } = useAppState();
  const { tokenize, result, isLoading, error } = useWorker();
  const [history, setHistory] = useState<TextHistoryItem[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [loadingTextId, setLoadingTextId] = useState<string | null>(null);

  // Load history on mount and when opened
  useEffect(() => {
    if (isOpen) {
      setHistory(getTextHistory());
    }
  }, [isOpen]);

  // Handle tokenization result
  useEffect(() => {
    if (!result || result.type !== "tokenize-result" || !selectedTextId) {
      return;
    }

    // Find the selected history item
    const historyItem = history.find((h) => h.id === selectedTextId);
    if (!historyItem) {
      return;
    }

    const { tokens, sentenceStarts, punctuation } = result;

    // Compute lineMap using viewport width
    const viewportWidth =
      typeof window !== "undefined" ? window.innerWidth : 375;
    const lineMap = computeLineMap(tokens, viewportWidth);

    // Create complete TextState object
    const textState = {
      id: selectedTextId,
      raw: historyItem.raw,
      tokens,
      sentenceStarts,
      punctuation,
      lineMap,
    };

    // Set text in state
    setText(textState);

    // Save last active text ID
    setLastActiveTextId(selectedTextId);

    // Restore reading position if available
    const savedPosition = getReadingPosition(selectedTextId);
    if (savedPosition) {
      setWordIndex(savedPosition.wordIndex);
      setSentenceIndex(savedPosition.sentenceIndex);
    } else {
      // Start from beginning if no saved position
      setWordIndex(0);
      setSentenceIndex(0);
    }

    // Reset loading state
    setLoadingTextId(null);
    setSelectedTextId(null);

    // Close history and notify parent
    onClose();
    onTextSelected?.();
  }, [
    result,
    selectedTextId,
    history,
    setText,
    setWordIndex,
    setSentenceIndex,
    onClose,
    onTextSelected,
  ]);

  // Handle history item selection
  const handleSelectText = useCallback(
    (item: TextHistoryItem) => {
      setSelectedTextId(item.id);
      setLoadingTextId(item.id);
      tokenize(item.raw);
    },
    [tokenize]
  );

  // Handle delete item
  const handleDeleteItem = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation(); // Prevent selection when clicking delete
      if (removeFromTextHistory(id)) {
        setHistory(getTextHistory());
      }
    },
    []
  );

  // Handle clear all
  const handleClearAll = useCallback(() => {
    if (window.confirm("Clear all text history? This cannot be undone.")) {
      if (clearTextHistory()) {
        setHistory([]);
      }
    }
  }, []);

  // Format timestamp
  const formatTimestamp = useCallback((timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {
      return "Just now";
    } else if (diffMins < 60) {
      return `${diffMins}m ago`;
    } else if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else if (diffDays < 7) {
      return `${diffDays}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  }, []);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-lg w-full max-w-md max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-lg font-semibold text-gray-100">Text History</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 transition-colors"
            aria-label="Close history"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-4 bg-red-900/20 border-b border-red-800">
            <p className="text-sm text-red-400" role="alert">
              Error loading text: {error}
            </p>
          </div>
        )}

        {/* History list */}
        <div className="flex-1 overflow-y-auto p-2">
          {history.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No text history yet</p>
              <p className="text-sm mt-2">Paste some text to get started</p>
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((item) => {
                const isLoading = loadingTextId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => !isLoading && handleSelectText(item)}
                    className={`
                      p-3 rounded border cursor-pointer transition-colors
                      ${
                        isLoading
                          ? "bg-gray-800 border-gray-700 cursor-wait"
                          : "bg-gray-950 border-gray-800 hover:border-gray-700 hover:bg-gray-900"
                      }
                    `}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-300 line-clamp-2 mb-1">
                          {item.preview}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatTimestamp(item.timestamp)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isLoading && (
                          <div className="w-4 h-4 border-2 border-gray-600 border-t-gray-300 rounded-full animate-spin" />
                        )}
                        <button
                          onClick={(e) => handleDeleteItem(item.id, e)}
                          className="text-gray-500 hover:text-red-400 transition-colors p-1"
                          aria-label="Delete"
                          disabled={isLoading}
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {history.length > 0 && (
          <div className="p-4 border-t border-gray-800">
            <button
              onClick={handleClearAll}
              className="w-full px-4 py-2 text-sm text-red-400 hover:text-red-300 transition-colors"
            >
              Clear All History
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
