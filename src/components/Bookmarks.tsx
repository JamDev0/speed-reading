/**
 * Bookmarks Component
 * Displays bookmarks list and allows bookmark management
 * 
 * Features:
 * - Display list of bookmarks (filtered by current text)
 * - Create bookmark from current position
 * - Navigate to bookmarked positions
 * - Delete bookmarks
 */

"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import {
  getBookmarks,
  getBookmarksForText,
  addBookmark,
  removeBookmark,
  getTextHistory,
  type Bookmark,
} from "@/lib/storage";

interface BookmarksProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Bookmarks({ isOpen, onClose }: BookmarksProps) {
  const { state, setWordIndex, setSentenceIndex } = useAppState();
  const { text, position } = state;
  const { raw, tokens } = text;
  const { wordIndex, sentenceIndex } = position;
  
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [showAllBookmarks, setShowAllBookmarks] = useState(false);

  // Find current textId by matching raw text with history
  const currentTextId = useMemo(() => {
    if (!raw || raw.length === 0) {
      return null;
    }
    const history = getTextHistory();
    const matchingItem = history.find((item) => item.raw === raw);
    return matchingItem?.id || null;
  }, [raw]);

  // Load bookmarks when opened
  useEffect(() => {
    if (isOpen) {
      if (currentTextId && !showAllBookmarks) {
        // Show bookmarks for current text only
        setBookmarks(getBookmarksForText(currentTextId));
      } else {
        // Show all bookmarks
        setBookmarks(getBookmarks());
      }
    }
  }, [isOpen, currentTextId, showAllBookmarks]);

  // Handle bookmark creation
  const handleCreateBookmark = useCallback(() => {
    if (!currentTextId || tokens.length === 0) {
      return;
    }

    // Generate preview: show surrounding words (5 before, 5 after)
    const startIdx = Math.max(0, wordIndex - 5);
    const endIdx = Math.min(tokens.length, wordIndex + 6);
    const previewTokens = tokens.slice(startIdx, endIdx);
    const preview = previewTokens.join(" ");

    // Create bookmark
    const bookmarkId = addBookmark(
      currentTextId,
      wordIndex,
      sentenceIndex,
      preview
    );

    // Refresh bookmarks list
    if (currentTextId && !showAllBookmarks) {
      setBookmarks(getBookmarksForText(currentTextId));
    } else {
      setBookmarks(getBookmarks());
    }
  }, [currentTextId, tokens, wordIndex, sentenceIndex, showAllBookmarks]);

  // Handle bookmark navigation
  const handleNavigateToBookmark = useCallback(
    (bookmark: Bookmark) => {
      // Check if bookmark is for current text
      if (bookmark.textId !== currentTextId) {
        // Bookmark is for a different text - user can still see it but can't navigate
        // The UI already shows "(Different text)" indicator
        return;
      }

      // Navigate to bookmark position
      setWordIndex(bookmark.wordIndex);
      setSentenceIndex(bookmark.sentenceIndex);
      
      // Close bookmarks panel
      onClose();
    },
    [currentTextId, setWordIndex, setSentenceIndex, onClose]
  );

  // Handle delete bookmark
  const handleDeleteBookmark = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation(); // Prevent navigation when clicking delete
      if (removeBookmark(id)) {
        // Refresh bookmarks list
        if (currentTextId && !showAllBookmarks) {
          setBookmarks(getBookmarksForText(currentTextId));
        } else {
          setBookmarks(getBookmarks());
        }
      }
    },
    [currentTextId, showAllBookmarks]
  );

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

  const hasCurrentText = currentTextId !== null && tokens.length > 0;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-lg w-full max-w-md max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-lg font-semibold text-gray-100">Bookmarks</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 transition-colors"
            aria-label="Close bookmarks"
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

        {/* Create bookmark button */}
        {hasCurrentText && (
          <div className="p-4 border-b border-gray-800">
            <button
              onClick={handleCreateBookmark}
              className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-medium transition-colors flex items-center justify-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                />
              </svg>
              Bookmark Current Position
            </button>
          </div>
        )}

        {/* Filter toggle */}
        {hasCurrentText && bookmarks.length > 0 && (
          <div className="p-2 border-b border-gray-800">
            <button
              onClick={() => setShowAllBookmarks(!showAllBookmarks)}
              className="text-sm text-gray-400 hover:text-gray-200 transition-colors"
            >
              {showAllBookmarks ? "Show current text only" : "Show all bookmarks"}
            </button>
          </div>
        )}

        {/* Bookmarks list */}
        <div className="flex-1 overflow-y-auto p-2">
          {bookmarks.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No bookmarks yet</p>
              {hasCurrentText && (
                <p className="text-sm mt-2">Create a bookmark at your current position</p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {bookmarks.map((bookmark) => {
                const isCurrentText = bookmark.textId === currentTextId;
                return (
                  <div
                    key={bookmark.id}
                    onClick={() => handleNavigateToBookmark(bookmark)}
                    className={`
                      p-3 rounded border transition-colors
                      ${
                        isCurrentText
                          ? "bg-gray-950 border-gray-800 hover:border-gray-700 hover:bg-gray-900 cursor-pointer"
                          : "bg-gray-950/50 border-gray-800/50 opacity-75 cursor-not-allowed"
                      }
                    `}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-300 line-clamp-2 mb-1">
                          {bookmark.preview}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span>Word {bookmark.wordIndex + 1}</span>
                          {!isCurrentText && (
                            <span className="text-gray-600">(Different text)</span>
                          )}
                          <span>•</span>
                          <span>{formatTimestamp(bookmark.timestamp)}</span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => handleDeleteBookmark(bookmark.id, e)}
                        className="text-gray-500 hover:text-red-400 transition-colors p-1 flex-shrink-0"
                        aria-label="Delete bookmark"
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
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
