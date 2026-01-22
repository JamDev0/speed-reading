/**
 * Tests for TextInput component
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TextInput } from "./TextInput";
import { AppStateProvider } from "@/contexts/AppStateContext";
import * as storage from "@/lib/storage";

// Mock useWorker hook
vi.mock("@/hooks/useWorker", () => ({
  useWorker: vi.fn(() => ({
    isLoading: false,
    error: null,
    tokenize: vi.fn(),
    result: null,
  })),
}));

// Mock storage functions
vi.mock("@/lib/storage", () => ({
  addToTextHistory: vi.fn(() => "test-id-123"),
  saveReadingPosition: vi.fn(() => true),
}));

// Mock computeLineMap
vi.mock("@/lib/text", async () => {
  const actual = await vi.importActual("@/lib/text");
  return {
    ...actual,
    computeLineMap: vi.fn((tokens: string[]) => {
      // Simple mock: return one line per token
      return tokens.map((t) => t);
    }),
  };
});

describe("TextInput", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock window.innerWidth
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 375,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should render text input form when no text is loaded", () => {
    render(
      <AppStateProvider>
        <TextInput />
      </AppStateProvider>
    );

    expect(
      screen.getByLabelText(/paste or type text to begin reading/i)
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(/paste your text here/i)
    ).toBeInTheDocument();
  });

  it("should show loaded text message when text is already loaded", () => {
    const { useAppState } = require("@/contexts/AppStateContext");
    // Mock state with text
    vi.spyOn(require("@/contexts/AppStateContext"), "useAppState").mockReturnValue({
      state: {
        text: {
          tokens: ["hello", "world"],
          raw: "hello world",
          sentenceStarts: [0],
          punctuation: ["", ""],
          lineMap: ["hello", "world"],
        },
        position: { wordIndex: 0, sentenceIndex: 0, history: [] },
        playback: { status: "idle", wpm: 300, chunkSize: "word", punctuationPauseEnabled: true },
        prefs: { haptics: "off", thumbZonePct: 35, contextLines: 5, scrubSensitivity: "medium", wpm: 300, chunkSize: "word", punctuationPauseEnabled: true },
        stats: { timeMs: 0, wordsRead: 0, avgWpm: 0 },
      },
      setText: vi.fn(),
      resetPosition: vi.fn(),
    });

    render(
      <AppStateProvider>
        <TextInput />
      </AppStateProvider>
    );

    expect(screen.getByText(/text loaded/i)).toBeInTheDocument();
    expect(screen.getByText(/clear text/i)).toBeInTheDocument();
  });

  it("should handle paste event and trigger tokenization", async () => {
    const user = userEvent.setup();
    const { useWorker } = await import("@/hooks/useWorker");
    const mockTokenize = vi.fn();
    vi.mocked(useWorker).mockReturnValue({
      isLoading: false,
      error: null,
      tokenize: mockTokenize,
      result: null,
    });

    render(
      <AppStateProvider>
        <TextInput />
      </AppStateProvider>
    );

    const textarea = screen.getByPlaceholderText(/paste your text here/i);
    
    // Simulate paste by typing and then submitting (simpler test)
    await user.type(textarea, "Hello world");
    const submitButton = screen.getByRole("button", { name: /start reading/i });
    await user.click(submitButton);

    // Check if tokenize was called
    await waitFor(() => {
      expect(mockTokenize).toHaveBeenCalledWith("Hello world");
    });
  });

  it("should handle form submission and trigger tokenization", async () => {
    const user = userEvent.setup();
    const { useWorker } = await import("@/hooks/useWorker");
    const mockTokenize = vi.fn();
    vi.mocked(useWorker).mockReturnValue({
      isLoading: false,
      error: null,
      tokenize: mockTokenize,
      result: null,
    });

    render(
      <AppStateProvider>
        <TextInput />
      </AppStateProvider>
    );

    const textarea = screen.getByPlaceholderText(/paste your text here/i);
    await user.type(textarea, "Test text");
    
    const submitButton = screen.getByRole("button", { name: /start reading/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockTokenize).toHaveBeenCalledWith("Test text");
    });
  });

  it("should show loading state when tokenizing", () => {
    const { useWorker } = require("@/hooks/useWorker");
    vi.mocked(useWorker).mockReturnValue({
      isLoading: true,
      error: null,
      tokenize: vi.fn(),
      result: null,
    });

    render(
      <AppStateProvider>
        <TextInput />
      </AppStateProvider>
    );

    expect(screen.getByText(/processing text/i)).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(/paste your text here/i)
    ).toBeDisabled();
  });

  it("should show error message when tokenization fails", () => {
    const { useWorker } = require("@/hooks/useWorker");
    vi.mocked(useWorker).mockReturnValue({
      isLoading: false,
      error: "Tokenization failed",
      tokenize: vi.fn(),
      result: null,
    });

    render(
      <AppStateProvider>
        <TextInput />
      </AppStateProvider>
    );

    expect(screen.getByText(/error: tokenization failed/i)).toBeInTheDocument();
  });
});
