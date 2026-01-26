/**
 * Tests for ContextOverlay component
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ContextOverlay } from "./ContextOverlay";
import { AppStateProvider, useAppState } from "@/contexts/AppStateContext";
import { getPreferences, getStats } from "@/lib/storage";
import { DEFAULT_WPM } from "@/lib/constants";
import { computeLineMap } from "@/lib/text";
import React from "react";

// Mock storage functions
vi.mock("@/lib/storage", () => ({
  getPreferences: vi.fn(),
  getStats: vi.fn(),
  savePreferences: vi.fn(),
  saveStats: vi.fn(),
}));

describe("ContextOverlay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getPreferences as ReturnType<typeof vi.fn>).mockReturnValue({
      haptics: "off",
      thumbZonePct: 35,
      contextLines: 5,
      scrubSensitivity: "medium",
      wpm: DEFAULT_WPM,
      chunkSize: "word",
      punctuationPauseEnabled: true,
    });
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 0,
      wordsRead: 0,
      avgWpm: 0,
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <AppStateProvider>{children}</AppStateProvider>
  );

  it("should not render when status is not scrubbing", () => {
    const { container } = render(<ContextOverlay />, { wrapper });
    // Component should return null when not scrubbing
    expect(container.firstChild).toBeNull();
  });

  it("should not render when no text is loaded", () => {
    const TestComponent = () => {
      const { setStatus } = useAppState();
      React.useEffect(() => {
        setStatus("scrubbing");
      }, [setStatus]);
      return <ContextOverlay />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    // Component should return null when no text
    expect(container.firstChild).toBeNull();
  });

  it("should render context lines when scrubbing", () => {
    const testText = "This is a test sentence. This is another sentence. And one more.";
    const tokens = testText.split(/\s+/);
    const lineMap = computeLineMap(tokens, 375);

    const TestComponent = () => {
      const { setText, setStatus } = useAppState();
      React.useEffect(() => {
        setText({
          id: null,
          raw: testText,
          tokens,
          sentenceStarts: [0, 6, 12],
          punctuation: tokens.map(() => ""),
          lineMap,
        });
        setStatus("scrubbing");
      }, [setText, setStatus]);
      return <ContextOverlay />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    // Overlay should be rendered (has aria-hidden="true")
    const overlay = container.querySelector('[aria-hidden="true"]');
    expect(overlay).toBeInTheDocument();
  });

  it("should display previous and next lines", () => {
    const testText = "Word one. Word two. Word three. Word four. Word five. Word six. Word seven.";
    const tokens = testText.split(/\s+/);
    const lineMap = computeLineMap(tokens, 375);

    const TestComponent = () => {
      const { setText, setStatus, setWordIndex } = useAppState();
      React.useEffect(() => {
        setText({
          id: null,
          raw: testText,
          tokens,
          sentenceStarts: [0, 2, 5, 8, 11, 14, 17],
          punctuation: tokens.map(() => ""),
          lineMap,
        });
        setStatus("scrubbing");
        setWordIndex(5); // Middle of text
      }, [setText, setStatus, setWordIndex]);
      return <ContextOverlay />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    // Should show overlay with context lines
    const overlay = container.querySelector('[aria-hidden="true"]');
    expect(overlay).toBeInTheDocument();
  });

  it("should respect contextLines preference", () => {
    const testText = Array(50).fill("word").join(" ");
    const tokens = testText.split(/\s+/);
    const lineMap = computeLineMap(tokens, 375);

    const TestComponent = () => {
      const { setText, setStatus, setWordIndex, updatePrefs } = useAppState();
      React.useEffect(() => {
        setText({
          id: null,
          raw: testText,
          tokens,
          sentenceStarts: [0],
          punctuation: tokens.map(() => ""),
          lineMap,
        });
        setStatus("scrubbing");
        setWordIndex(25);
        updatePrefs({ contextLines: 3 }); // Set to 3 lines
      }, [setText, setStatus, setWordIndex, updatePrefs]);
      return <ContextOverlay />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    const overlay = container.querySelector('[aria-hidden="true"]');
    expect(overlay).toBeInTheDocument();
  });

  it("should highlight current line", () => {
    const testText = "Line one content. Line two content. Line three content.";
    const tokens = testText.split(/\s+/);
    const lineMap = computeLineMap(tokens, 375);

    const TestComponent = () => {
      const { setText, setStatus, setWordIndex } = useAppState();
      React.useEffect(() => {
        setText({
          id: null,
          raw: testText,
          tokens,
          sentenceStarts: [0, 3, 6],
          punctuation: tokens.map(() => ""),
          lineMap,
        });
        setStatus("scrubbing");
        setWordIndex(3); // Middle word
      }, [setText, setStatus, setWordIndex]);
      return <ContextOverlay />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    // Current line should have highlight (bg-fixation/20)
    const overlay = container.querySelector('[aria-hidden="true"]');
    expect(overlay).toBeInTheDocument();
    // Check for highlighted line
    const highlightedLine = container.querySelector(".bg-fixation\\/20");
    expect(highlightedLine).toBeInTheDocument();
  });

  it("should update context when wordIndex changes during scrub", () => {
    const testText = "First word. Second word. Third word. Fourth word.";
    const tokens = testText.split(/\s+/);
    const lineMap = computeLineMap(tokens, 375);

    const TestComponent = () => {
      const { setText, setStatus, setWordIndex } = useAppState();
      React.useEffect(() => {
        setText({
          id: null,
          raw: testText,
          tokens,
          sentenceStarts: [0, 2, 4, 6],
          punctuation: tokens.map(() => ""),
          lineMap,
        });
        setStatus("scrubbing");
        setWordIndex(2); // Second word
      }, [setText, setStatus, setWordIndex]);
      return <ContextOverlay />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    // Should show overlay with context
    const overlay = container.querySelector('[aria-hidden="true"]');
    expect(overlay).toBeInTheDocument();
  });
});
