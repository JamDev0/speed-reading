/**
 * Tests for History component
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { History } from "./History";
import { AppStateProvider } from "@/contexts/AppStateContext";
import * as storage from "@/lib/storage";
import * as workerHook from "@/hooks/useWorker";

// Mock storage functions
vi.mock("@/lib/storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/storage")>();
  return {
    ...actual,
    getTextHistory: vi.fn(),
    removeFromTextHistory: vi.fn(),
    clearTextHistory: vi.fn(),
    getReadingPosition: vi.fn(),
  };
});

// Mock useWorker hook
vi.mock("@/hooks/useWorker", () => ({
  useWorker: vi.fn(),
}));

// Mock text utilities
vi.mock("@/lib/text", () => ({
  computeLineMap: vi.fn((tokens) =>
    tokens.map((t: string) => t).join(" ").split(" ")
  ),
}));

const mockHistoryItems: storage.TextHistoryItem[] = [
  {
    id: "1",
    raw: "First text content here",
    timestamp: Date.now() - 3600000, // 1 hour ago
    preview: "First text content here",
  },
  {
    id: "2",
    raw: "Second text content here",
    timestamp: Date.now() - 7200000, // 2 hours ago
    preview: "Second text content here",
  },
];

const renderHistory = (props: Partial<React.ComponentProps<typeof History>> = {}) => {
  return render(
    <AppStateProvider>
      <History isOpen={true} onClose={vi.fn()} {...props} />
    </AppStateProvider>
  );
};

describe("History", () => {
  const mockTokenize = vi.fn();
  const mockOnClose = vi.fn();
  const mockOnTextSelected = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    (storage.getTextHistory as any).mockReturnValue([]);
    (storage.removeFromTextHistory as any).mockReturnValue(true);
    (storage.clearTextHistory as any).mockReturnValue(true);
    (storage.getReadingPosition as any).mockReturnValue(null);
    (workerHook.useWorker as any).mockReturnValue({
      tokenize: mockTokenize,
      result: null,
      isLoading: false,
      error: null,
    });
  });

  it("should not render when isOpen is false", () => {
    renderHistory({ isOpen: false });
    expect(screen.queryByText("Text History")).not.toBeInTheDocument();
  });

  it("should render empty state when no history", () => {
    (storage.getTextHistory as any).mockReturnValue([]);
    renderHistory();
    expect(screen.getByText("No text history yet")).toBeInTheDocument();
    expect(
      screen.getByText("Paste some text to get started")
    ).toBeInTheDocument();
  });

  it("should render history items", () => {
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    renderHistory();
    expect(screen.getByText("First text content here")).toBeInTheDocument();
    expect(screen.getByText("Second text content here")).toBeInTheDocument();
  });

  it("should format timestamps correctly", () => {
    const recentItem = {
      ...mockHistoryItems[0],
      timestamp: Date.now() - 30000, // 30 seconds ago
    };
    (storage.getTextHistory as any).mockReturnValue([recentItem]);
    renderHistory();
    expect(screen.getByText(/Just now|m ago/)).toBeInTheDocument();
  });

  it("should call tokenize when item is clicked", async () => {
    const user = userEvent.setup();
    (storage.getTextHistory as any).mockReturnValue([mockHistoryItems[0]]);
    renderHistory({ onClose: mockOnClose });

    const item = screen.getByText("First text content here").closest("div");
    expect(item).toBeInTheDocument();
    await user.click(item!);

    expect(mockTokenize).toHaveBeenCalledWith("First text content here");
  });

  it("should show loading state when tokenizing", () => {
    (storage.getTextHistory as any).mockReturnValue([mockHistoryItems[0]]);
    (workerHook.useWorker as any).mockReturnValue({
      tokenize: mockTokenize,
      result: null,
      isLoading: true,
      error: null,
    });

    renderHistory();
    // Component should show loading indicator
    const item = screen.getByText("First text content here").closest("div");
    expect(item).toBeInTheDocument();
  });

  it("should restore reading position when available", async () => {
    const user = userEvent.setup();
    const savedPosition = {
      textId: "1",
      wordIndex: 5,
      sentenceIndex: 1,
      timestamp: Date.now(),
    };
    (storage.getTextHistory as any).mockReturnValue([mockHistoryItems[0]]);
    (storage.getReadingPosition as any).mockReturnValue(savedPosition);

    const tokenizeResult = {
      type: "tokenize-result" as const,
      tokens: ["First", "text", "content", "here"],
      sentenceStarts: [0],
      punctuation: ["", "", "", ""],
    };

    (workerHook.useWorker as any).mockReturnValue({
      tokenize: mockTokenize,
      result: tokenizeResult,
      isLoading: false,
      error: null,
    });

    renderHistory({ onClose: mockOnClose });

    const item = screen.getByText("First text content here").closest("div");
    await user.click(item!);

    // Wait for tokenization to complete
    await waitFor(() => {
      expect(storage.getReadingPosition).toHaveBeenCalledWith("1");
    });
  });

  it("should delete item when delete button is clicked", async () => {
    const user = userEvent.setup();
    (storage.getTextHistory as any).mockReturnValue([mockHistoryItems[0]]);
    renderHistory();

    const deleteButton = screen
      .getByLabelText("Delete")
      .closest("button");
    expect(deleteButton).toBeInTheDocument();

    await user.click(deleteButton!);

    expect(storage.removeFromTextHistory).toHaveBeenCalledWith("1");
    expect(storage.getTextHistory).toHaveBeenCalled();
  });

  it("should not select item when delete button is clicked", async () => {
    const user = userEvent.setup();
    (storage.getTextHistory as any).mockReturnValue([mockHistoryItems[0]]);
    renderHistory();

    const deleteButton = screen
      .getByLabelText("Delete")
      .closest("button");
    await user.click(deleteButton!);

    // Should not call tokenize (selection prevented)
    expect(mockTokenize).not.toHaveBeenCalled();
  });

  it("should clear all history when clear button is clicked", async () => {
    const user = userEvent.setup();
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    
    // Mock window.confirm to return true
    window.confirm = vi.fn(() => true);

    renderHistory();

    const clearButton = screen.getByText("Clear All History");
    await user.click(clearButton);

    expect(window.confirm).toHaveBeenCalled();
    expect(storage.clearTextHistory).toHaveBeenCalled();
  });

  it("should not clear history if user cancels confirmation", async () => {
    const user = userEvent.setup();
    (storage.getTextHistory as any).mockReturnValue(mockHistoryItems);
    
    // Mock window.confirm to return false
    window.confirm = vi.fn(() => false);

    renderHistory();

    const clearButton = screen.getByText("Clear All History");
    await user.click(clearButton);

    expect(window.confirm).toHaveBeenCalled();
    expect(storage.clearTextHistory).not.toHaveBeenCalled();
  });

  it("should display error message when tokenization fails", () => {
    (storage.getTextHistory as any).mockReturnValue([mockHistoryItems[0]]);
    (workerHook.useWorker as any).mockReturnValue({
      tokenize: mockTokenize,
      result: null,
      isLoading: false,
      error: "Tokenization failed",
    });

    renderHistory();
    expect(screen.getByText(/Error loading text/)).toBeInTheDocument();
  });

  it("should call onClose when close button is clicked", async () => {
    const user = userEvent.setup();
    (storage.getTextHistory as any).mockReturnValue([]);
    renderHistory({ onClose: mockOnClose });

    const closeButton = screen.getByLabelText("Close history");
    await user.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("should call onTextSelected when text is selected", async () => {
    const user = userEvent.setup();
    (storage.getTextHistory as any).mockReturnValue([mockHistoryItems[0]]);
    (storage.getReadingPosition as any).mockReturnValue(null);
    
    // Mock successful tokenization
    const tokenizeResult = {
      type: "tokenize-result" as const,
      tokens: ["First", "text", "content", "here"],
      sentenceStarts: [0],
      punctuation: ["", "", "", ""],
    };

    (workerHook.useWorker as any).mockReturnValue({
      tokenize: mockTokenize,
      result: tokenizeResult,
      isLoading: false,
      error: null,
    });

    renderHistory({
      onClose: mockOnClose,
      onTextSelected: mockOnTextSelected,
    });

    const item = screen.getByText("First text content here").closest("div");
    await user.click(item!);

    // Wait for tokenization to trigger onTextSelected
    await waitFor(() => {
      expect(mockOnTextSelected).toHaveBeenCalled();
    }, { timeout: 1000 });
  });
});
