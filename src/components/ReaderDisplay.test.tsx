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
            id: null,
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

    const { container } = render(<TestComponent />, { wrapper });
    // Text may be split across elements (red middle letter), so check textContent
    expect(container.textContent).toContain("Hello");
  });

  it("should display sentence chunk when chunkSize is 'sentence'", async () => {
    const TestComponent = () => {
      const { setText, setChunkSize } = useAppState();
      const [ready, setReady] = React.useState(false);
      
      React.useEffect(() => {
        act(() => {
          setText({
            id: null,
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

    const { container } = render(<TestComponent />, { wrapper });
    
    // Wait for the sentence to be displayed (text may be split across elements)
    await waitFor(() => {
      expect(container.textContent).toContain("Hello world");
    }, { timeout: 1000 });
  });

  it("should render fixation line when text is loaded", () => {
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
            id: null,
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

    const { container } = render(<TestComponent />, { wrapper });
    // Text may be split across elements (red middle letter), so check textContent
    expect(container.textContent).toContain("world");
  });

  it("should render punctuation cue when punctuation exists and pauses are enabled", async () => {
    const TestComponent = () => {
      const { setText } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            id: null,
            raw: "Hello, world.",
            tokens: ["Hello", "world"],
            sentenceStarts: [0],
            punctuation: [",", "."],
            lineMap: [],
          });
        });
      }, [setText]);
      return <ReaderDisplay />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    
    await waitFor(() => {
      const cue = container.querySelector('[data-testid="punctuation-cue"]');
      expect(cue).toBeInTheDocument();
    }, { timeout: 1000 });
  });

  it("should not render punctuation cue when punctuation pauses are disabled", async () => {
    // Mock preferences with punctuation pauses disabled
    (getPreferences as ReturnType<typeof vi.fn>).mockReturnValue({
      haptics: "off",
      thumbZonePct: 35,
      contextLines: 5,
      scrubSensitivity: "medium",
      wpm: DEFAULT_WPM,
      chunkSize: "word",
      punctuationPauseEnabled: false, // Disabled for this test
    });

    const TestComponent = () => {
      const { setText } = useAppState();
      React.useEffect(() => {
        act(() => {
          setText({
            id: null,
            raw: "Hello, world.",
            tokens: ["Hello", "world"],
            sentenceStarts: [0],
            punctuation: [",", "."],
            lineMap: [],
          });
        });
      }, [setText]);
      
      return <ReaderDisplay />;
    };

    const { container } = render(<TestComponent />, { wrapper });
    
    // Wait a bit for component to render, then check cue is not present
    await waitFor(() => {
      const cue = container.querySelector('[data-testid="punctuation-cue"]');
      expect(cue).toBeNull();
    }, { timeout: 2000 });
  });
});
