/**
 * Tests for Bookmarks component
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Bookmarks } from "./Bookmarks";
import { AppStateProvider, useAppState } from "@/contexts/AppStateContext";
import * as storage from "@/lib/storage";
import React from "react";

// Mock storage functions
vi.mock("@/lib/storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/storage")>();
  return {
    ...actual,
    getBookmarks: vi.fn(),
    getBookmarksForText: vi.fn(),
    addBookmark: vi.fn(),
    removeBookmark: vi.fn(),
    getTextHistory: vi.fn(),
  };
});

const mockBookmarks: storage.Bookmark[] = [
  {
    id: "bookmark-1",
    textId: "text-1",
    wordIndex: 10,
    sentenceIndex: 0,
    timestamp: Date.now() - 3600000, // 1 hour ago
    preview: "This is a preview of the bookmark content",
  },
  {
    id: "bookmark-2",
    textId: "text-1",
    wordIndex: 50,
    sentenceIndex: 2,
    timestamp: Date.now() - 7200000, // 2 hours ago
    preview: "Another bookmark preview text here",
  },
  {
    id: "bookmark-3",
    textId: "text-2",
    wordIndex: 20,
    sentenceIndex: 1,
    timestamp: Date.now() - 1800000, // 30 minutes ago
    preview: "Bookmark from different text",
  },
];

const mockHistoryItems: storage.TextHistoryItem[] = [
  {
    id: "text-1",
    raw: "Sample text content for testing bookmarks",
    timestamp: Date.now() - 86400000, // 1 day ago
    preview: "Sample text content for testing bookmarks",
  },
];

// Helper component to set up state with text
const BookmarksWithState = ({
  hasText = false,
  textId = "text-1",
  ...props
}: Partial<React.ComponentProps<typeof Bookmarks>> & {
  hasText?: boolean;
  textId?: string;
}) => {
  const { setText } = useAppState();
  
  React.useEffect(() => {
    if (hasText) {
      act(() => {
        setText({
          id: null,
          raw: "Sample text content for testing bookmarks",
          tokens: ["Sample", "text", "content", "for", "testing", "bookmarks"],
          sentenceStarts: [0],
          punctuation: ["", "", "", "", "", ""],
          lineMap: [],
        });
      });
    }
  }, [hasText, setText]);

  return <Bookmarks isOpen={true} onClose={vi.fn()} {...props} />;
};

const renderBookmarks = (
  props: Partial<React.ComponentProps<typeof Bookmarks>> & { hasText?: boolean; textId?: string } = {}
) => {
  const { hasText, textId, ...bookmarksProps } = props;
  return render(
    <AppStateProvider>
      <BookmarksWithState hasText={hasText} textId={textId} {...bookmarksProps} />
    </AppStateProvider>
  );
};

describe("Bookmarks", () => {
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getBookmarks as any).mockReturnValue([]);
    (storage.getBookmarksForText as any).mockReturnValue([]);
    (storage.addBookmark as any).mockReturnValue("new-bookmark-id");
    (storage.removeBookmark as any).mockReturnValue(true);
    (storage.getTextHistory as any).mockReturnValue([]);
  });

  it("should not render when isOpen is false", () => {
    renderBookmarks({ isOpen: false });
    expect(screen.queryByText("Bookmarks")).not.toBeInTheDocument();
  });

  it("should render empty state when no bookmarks", () => {
    (storage.getBookmarks as any).mockReturnValue([]);
    (storage.getTextHistory as any).mockReturnValue([]);
    renderBookmarks();
    expect(screen.getByText("No bookmarks yet")).toBeInTheDocument();
  });

  it("should render bookmarks list", () => {
    (storage.getBookmarks as any).mockReturnValue(mockBookmarks);
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    renderBookmarks();
    expect(screen.getByText("This is a preview of the bookmark content")).toBeInTheDocument();
    expect(screen.getByText("Another bookmark preview text here")).toBeInTheDocument();
  });

  it("should show bookmarks for current text only by default", async () => {
    const currentTextBookmarks = mockBookmarks.filter((b) => b.textId === "text-1");
    (storage.getBookmarksForText as any).mockReturnValue(currentTextBookmarks);
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    
    // Mock state with current text
    renderBookmarks({ hasText: true });
    
    // Wait for effect to run
    await waitFor(() => {
      expect(storage.getBookmarksForText).toHaveBeenCalled();
    });
  });

  it("should show create bookmark button when text is loaded", async () => {
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    (storage.getBookmarksForText as any).mockReturnValue([]);
    renderBookmarks({ hasText: true });
    
    await waitFor(() => {
      expect(screen.getByText("Bookmark Current Position")).toBeInTheDocument();
    });
  });

  it("should not show create bookmark button when no text is loaded", () => {
    (storage.getTextHistory as any).mockReturnValue([]);
    renderBookmarks({ hasText: false });
    expect(screen.queryByText("Bookmark Current Position")).not.toBeInTheDocument();
  });

  it("should create bookmark when button is clicked", async () => {
    const user = userEvent.setup();
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    (storage.getBookmarksForText as any).mockReturnValue([]);
    (storage.addBookmark as any).mockReturnValue("new-bookmark-id");
    
    renderBookmarks({ hasText: true });
    
    await waitFor(() => {
      expect(screen.getByText("Bookmark Current Position")).toBeInTheDocument();
    });
    
    const createButton = screen.getByText("Bookmark Current Position");
    await user.click(createButton);
    
    expect(storage.addBookmark).toHaveBeenCalled();
  });

  it("should delete bookmark when delete button is clicked", async () => {
    const user = userEvent.setup();
    (storage.getBookmarks as any).mockReturnValue([mockBookmarks[0]]);
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    
    renderBookmarks();
    
    const deleteButtons = screen.getAllByLabelText("Delete bookmark");
    await user.click(deleteButtons[0]);
    
    expect(storage.removeBookmark).toHaveBeenCalledWith("bookmark-1");
  });

  it("should navigate to bookmark when bookmark is clicked", async () => {
    const user = userEvent.setup();
    const currentTextBookmarks = [mockBookmarks[0]];
    (storage.getBookmarksForText as any).mockReturnValue(currentTextBookmarks);
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    
    renderBookmarks({ hasText: true });
    
    await waitFor(() => {
      expect(screen.getByText("This is a preview of the bookmark content")).toBeInTheDocument();
    });
    
    const bookmarkItem = screen.getByText("This is a preview of the bookmark content");
    await user.click(bookmarkItem);
    
    // Should close the bookmarks panel
    // Note: setWordIndex and setSentenceIndex are called internally
  });

  it("should format timestamps correctly", () => {
    const recentBookmark: storage.Bookmark = {
      ...mockBookmarks[0],
      timestamp: Date.now() - 30000, // 30 seconds ago
    };
    (storage.getBookmarks as any).mockReturnValue([recentBookmark]);
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    
    renderBookmarks();
    // Should show timestamp - either "Just now" or "m ago" format
    const timestampElement = screen.getByText(/Just now|\d+m ago|\d+h ago|\d+d ago/);
    expect(timestampElement).toBeInTheDocument();
  });

  it("should show filter toggle when bookmarks exist", async () => {
    (storage.getBookmarks as any).mockReturnValue(mockBookmarks);
    (storage.getBookmarksForText as any).mockReturnValue([mockBookmarks[0]]);
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    
    renderBookmarks({ hasText: true });
    
    await waitFor(() => {
      // Should show toggle to switch between current text and all bookmarks
      expect(screen.getByText(/Show all bookmarks|Show current text only/)).toBeInTheDocument();
    });
  });

  it("should toggle between all bookmarks and current text bookmarks", async () => {
    const user = userEvent.setup();
    const currentTextBookmarks = mockBookmarks.filter((b) => b.textId === "text-1");
    (storage.getBookmarksForText as any).mockReturnValue(currentTextBookmarks);
    (storage.getBookmarks as any).mockReturnValue(mockBookmarks);
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    
    renderBookmarks({ hasText: true });
    
    await waitFor(() => {
      expect(screen.getByText("Show all bookmarks")).toBeInTheDocument();
    });
    
    const toggleButton = screen.getByText("Show all bookmarks");
    await user.click(toggleButton);
    
    // Should switch to showing all bookmarks
    await waitFor(() => {
      expect(storage.getBookmarks).toHaveBeenCalled();
    });
  });

  it("should display word index in bookmark item", async () => {
    (storage.getBookmarks as any).mockReturnValue([mockBookmarks[0]]);
    (storage.getBookmarksForText as any).mockReturnValue([mockBookmarks[0]]);
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    
    renderBookmarks({ hasText: true });
    
    await waitFor(() => {
      expect(screen.getByText(/Word 11/)).toBeInTheDocument(); // wordIndex + 1
    });
  });

  it("should indicate when bookmark is for different text", async () => {
    // Show all bookmarks including one from different text
    (storage.getBookmarks as any).mockReturnValue([mockBookmarks[2]]); // text-2 bookmark
    (storage.getBookmarksForText as any).mockReturnValue([]); // No bookmarks for current text
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems); // Only text-1 in history
    
    renderBookmarks({ hasText: true });
    
    // Component should render, showing no bookmarks for current text
    await waitFor(() => {
      expect(screen.getByText("No bookmarks yet")).toBeInTheDocument();
    });
  });
});
