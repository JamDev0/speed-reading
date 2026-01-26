/**
 * Tests for ProgressBar component
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, renderHook, act } from "@testing-library/react";
import { ProgressBar } from "./ProgressBar";
import { AppStateProvider, useAppState } from "@/contexts/AppStateContext";
import { getPreferences, getStats } from "@/lib/storage";
import { DEFAULT_WPM } from "@/lib/constants";
import React from "react";

// Mock storage functions
vi.mock("@/lib/storage", () => ({
  getPreferences: vi.fn(),
  getStats: vi.fn(),
  savePreferences: vi.fn(),
  saveStats: vi.fn(),
}));

describe("ProgressBar", () => {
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

  it("should return null when no text is available", () => {
    const { container } = render(<ProgressBar />, { wrapper });
    expect(container.firstChild).toBeNull();
  });

  it("should show 0% progress at start (wordIndex 0)", () => {
    const TestComponent = () => {
      const { setText } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            id: null,
            raw: "Hello world test",
            tokens: ["Hello", "world", "test"],
            sentenceStarts: [0],
            punctuation: ["", "", ""],
            lineMap: [],
          });
        });
      }, [setText]);
      return <ProgressBar />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    const progressFill = container.querySelector("div[style*='width']");
    expect(progressFill).toBeInTheDocument();
    expect(progressFill?.getAttribute("style")).toContain("width: 0%");
  });

  it("should show correct progress based on wordIndex", () => {
    const TestComponent = () => {
      const { setText, setWordIndex } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            id: null,
            raw: "Hello world test",
            tokens: ["Hello", "world", "test"],
            sentenceStarts: [0],
            punctuation: ["", "", ""],
            lineMap: [],
          });
          // Set to middle word (index 1 of 3 = 33.33%)
          setWordIndex(1);
        });
      }, [setText, setWordIndex]);
      return <ProgressBar />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    const progressFill = container.querySelector("div[style*='width']");
    expect(progressFill).toBeInTheDocument();
    const style = progressFill?.getAttribute("style") || "";
    // Should be approximately 33.33% (1/3) - JavaScript calculates more precision
    expect(style).toMatch(/width:\s*33\.3\d+%/);
  });

  it("should show 100% progress at end", () => {
    const TestComponent = () => {
      const { setText, setWordIndex } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            id: null,
            raw: "Hello world",
            tokens: ["Hello", "world"],
            sentenceStarts: [0],
            punctuation: ["", ""],
            lineMap: [],
          });
          // Set to last word (index 2 of 2 = 100%)
          setWordIndex(2);
        });
      }, [setText, setWordIndex]);
      return <ProgressBar />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    const progressFill = container.querySelector("div[style*='width']");
    expect(progressFill).toBeInTheDocument();
    const style = progressFill?.getAttribute("style") || "";
    expect(style).toContain("width: 100%");
  });

  it("should update progress when wordIndex changes", () => {
    const TestComponent = () => {
      const { setText, setWordIndex } = useAppState();
      
      React.useEffect(() => {
        act(() => {
          setText({
            id: null,
            raw: "One two three four",
            tokens: ["One", "two", "three", "four"],
            sentenceStarts: [0],
            punctuation: ["", "", "", ""],
            lineMap: [],
          });
          // Set to word 2 of 4 = 50%
          setWordIndex(2);
        });
      }, [setText, setWordIndex]);

      return <ProgressBar />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    const progressFill = container.querySelector("div[style*='width']");
    expect(progressFill).toBeInTheDocument();
    
    // After moving to word 2 of 4, should be 50%
    const style = progressFill?.getAttribute("style") || "";
    expect(style).toMatch(/width:\s*50%/);
  });

  it("should clamp progress to 0-100% when wordIndex is out of bounds", () => {
    const TestComponent = () => {
      const { setText, setWordIndex } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            id: null,
            raw: "Hello",
            tokens: ["Hello"],
            sentenceStarts: [0],
            punctuation: [""],
            lineMap: [],
          });
          // Set wordIndex beyond tokens length
          setWordIndex(10);
        });
      }, [setText, setWordIndex]);
      return <ProgressBar />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    const progressFill = container.querySelector("div[style*='width']");
    expect(progressFill).toBeInTheDocument();
    const style = progressFill?.getAttribute("style") || "";
    // Should clamp to 100%
    expect(style).toContain("width: 100%");
  });

  it("should have smooth transition class for animation", () => {
    const TestComponent = () => {
      const { setText } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            id: null,
            raw: "Hello",
            tokens: ["Hello"],
            sentenceStarts: [0],
            punctuation: [""],
            lineMap: [],
          });
        });
      }, [setText]);
      return <ProgressBar />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    const progressFill = container.querySelector("div[style*='width']");
    expect(progressFill).toHaveClass("transition-all", "duration-150", "ease-out");
  });
});
