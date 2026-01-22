/**
 * Tests for ReaderDisplay component
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, renderHook, act, waitFor } from "@testing-library/react";
import { ReaderDisplay } from "./ReaderDisplay";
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

describe("ReaderDisplay", () => {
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

  it("should display 'No text loaded' when no text is available", () => {
    render(<ReaderDisplay />, { wrapper });
    expect(screen.getByText("No text loaded")).toBeInTheDocument();
  });

  it("should display current word when text is loaded", () => {
    const TestComponent = () => {
      const { setText } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            raw: "Hello world",
            tokens: ["Hello", "world"],
            sentenceStarts: [0],
            punctuation: ["", ""],
            lineMap: [],
          });
        });
      }, [setText]);
      return <ReaderDisplay />;
    };

    render(<TestComponent />, { wrapper });
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });

  it("should display sentence chunk when chunkSize is 'sentence'", async () => {
    const TestComponent = () => {
      const { setText, setChunkSize } = useAppState();
      const [ready, setReady] = React.useState(false);
      
      React.useEffect(() => {
        act(() => {
          setText({
            raw: "Hello world. How are you?",
            tokens: ["Hello", "world", "How", "are", "you"],
            sentenceStarts: [0, 2],
            punctuation: [".", "", "?", "", ""],
            lineMap: [],
          });
        });
        // Set chunkSize after text is set
        setTimeout(() => {
          act(() => {
            setChunkSize("sentence");
            setReady(true);
          });
        }, 0);
      }, [setText, setChunkSize]);
      
      return <ReaderDisplay />;
    };

    render(<TestComponent />, { wrapper });
    
    // Wait for the sentence to be displayed
    await screen.findByText("Hello world", {}, { timeout: 1000 });
    expect(screen.getByText("Hello world")).toBeInTheDocument();
  });

  it("should render fixation line when text is loaded", () => {
    const TestComponent = () => {
      const { setText } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            raw: "Hello",
            tokens: ["Hello"],
            sentenceStarts: [0],
            punctuation: [""],
            lineMap: [],
          });
        });
      }, [setText]);
      return <ReaderDisplay />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    const fixationLine = container.querySelector('[aria-hidden="true"]');
    expect(fixationLine).not.toBeNull();
  });

  it("should update displayed word when wordIndex changes", () => {
    const TestComponent = () => {
      const { setText, setWordIndex } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            raw: "Hello world test",
            tokens: ["Hello", "world", "test"],
            sentenceStarts: [0],
            punctuation: ["", "", ""],
            lineMap: [],
          });
          setWordIndex(1);
        });
      }, [setText, setWordIndex]);
      return <ReaderDisplay />;
    };

    render(<TestComponent />, { wrapper });
    expect(screen.getByText("world")).toBeInTheDocument();
  });
});
