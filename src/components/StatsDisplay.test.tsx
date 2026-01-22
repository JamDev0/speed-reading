/**
 * Tests for StatsDisplay component
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StatsDisplay } from "./StatsDisplay";
import { AppStateProvider } from "@/contexts/AppStateContext";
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

// Mock clipboard API
const mockClipboardWriteText = vi.fn().mockResolvedValue(undefined);

// Ensure navigator.clipboard exists before tests run
if (!navigator.clipboard) {
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: mockClipboardWriteText,
    },
    writable: true,
    configurable: true,
  });
} else {
  navigator.clipboard.writeText = mockClipboardWriteText;
}

// Mock URL.createObjectURL and revokeObjectURL
global.URL.createObjectURL = vi.fn(() => "blob:mock-url");
global.URL.revokeObjectURL = vi.fn();

describe("StatsDisplay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockClipboardWriteText.mockResolvedValue(undefined);
    // Ensure clipboard mock is set up
    if (navigator.clipboard) {
      navigator.clipboard.writeText = mockClipboardWriteText;
    }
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

  it("should display stats header", () => {
    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("Reading Statistics")).toBeInTheDocument();
  });

  it("should display time read", () => {
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 5000, // 5 seconds
      wordsRead: 0,
      avgWpm: 0,
    });

    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("Time Read")).toBeInTheDocument();
    expect(screen.getByText("5s")).toBeInTheDocument();
  });

  it("should format time correctly for minutes", () => {
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 125000, // 2 minutes 5 seconds
      wordsRead: 0,
      avgWpm: 0,
    });

    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("2m 5s")).toBeInTheDocument();
  });

  it("should format time correctly for hours", () => {
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 3665000, // 1 hour 1 minute 5 seconds
      wordsRead: 0,
      avgWpm: 0,
    });

    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("1h 1m 5s")).toBeInTheDocument();
  });

  it("should display words read", () => {
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 0,
      wordsRead: 150,
      avgWpm: 0,
    });

    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("Words Read")).toBeInTheDocument();
    expect(screen.getByText("150")).toBeInTheDocument();
  });

  it("should format large word counts with commas", () => {
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 0,
      wordsRead: 12345,
      avgWpm: 0,
    });

    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("12,345")).toBeInTheDocument();
  });

  it("should display average WPM", () => {
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 0,
      wordsRead: 0,
      avgWpm: 350,
    });

    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("Average Speed")).toBeInTheDocument();
    expect(screen.getByText("350 WPM")).toBeInTheDocument();
  });

  it("should display all stats together", () => {
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 120000, // 2 minutes
      wordsRead: 600,
      avgWpm: 300,
    });

    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("2m")).toBeInTheDocument();
    expect(screen.getByText("600")).toBeInTheDocument();
    expect(screen.getByText("300 WPM")).toBeInTheDocument();
  });

  it("should export stats to JSON when export button is clicked", async () => {
    const user = userEvent.setup();
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 60000, // 1 minute
      wordsRead: 300,
      avgWpm: 300,
    });

    const createElementSpy = vi.spyOn(document, "createElement");
    const appendChildSpy = vi.spyOn(document.body, "appendChild");
    const removeChildSpy = vi.spyOn(document.body, "removeChild");

    render(<StatsDisplay />, { wrapper });

    const exportButton = screen.getByText("Export JSON");
    await user.click(exportButton);

    await waitFor(() => {
      expect(createElementSpy).toHaveBeenCalledWith("a");
    });

    // Verify download link was created
    const anchorCalls = createElementSpy.mock.results.filter(
      (result) => result.value.tagName === "A"
    );
    expect(anchorCalls.length).toBeGreaterThan(0);
  });

  it("should export stats to clipboard when copy button is clicked", async () => {
    const user = userEvent.setup();
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 60000, // 1 minute
      wordsRead: 300,
      avgWpm: 300,
    });

    render(<StatsDisplay />, { wrapper });

    expect(screen.getByText("1m")).toBeInTheDocument();

    const copyButton = screen.getByText("Copy to Clipboard");
    await user.click(copyButton);

    await waitFor(() => {
      expect(mockClipboardWriteText).toHaveBeenCalled();
    });

    // Verify clipboard content includes stats
    const clipboardCall = mockClipboardWriteText.mock.calls[0][0];
    expect(clipboardCall).toContain("timeRead");
    expect(clipboardCall).toContain("wordsRead");
    expect(clipboardCall).toContain("averageWpm");
  });

  it("should handle clipboard API failure gracefully", async () => {
    const user = userEvent.setup();
    mockClipboardWriteText.mockRejectedValue(new Error("Clipboard API failed"));
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 60000,
      wordsRead: 300,
      avgWpm: 300,
    });

    // Mock execCommand as fallback (if available)
    const execCommandSpy = vi.fn().mockReturnValue(true);
    if (typeof document.execCommand === "function") {
      vi.spyOn(document, "execCommand").mockImplementation(execCommandSpy);
    } else {
      // Create a mock execCommand if it doesn't exist
      Object.defineProperty(document, "execCommand", {
        value: execCommandSpy,
        writable: true,
        configurable: true,
      });
    }

    render(<StatsDisplay />, { wrapper });

    expect(screen.getByText("1m")).toBeInTheDocument();

    const copyButton = screen.getByText("Copy to Clipboard");
    await user.click(copyButton);

    await waitFor(() => {
      // Should attempt clipboard API first
      expect(mockClipboardWriteText).toHaveBeenCalled();
      // Then fallback to execCommand
      expect(execCommandSpy).toHaveBeenCalledWith("copy");
    });
  });

  it("should display zero values correctly", () => {
    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("0s")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.getByText("0 WPM")).toBeInTheDocument();
  });

  it("should format time less than 1 second as 0s", () => {
    (getStats as ReturnType<typeof vi.fn>).mockReturnValue({
      timeMs: 500, // Less than 1 second
      wordsRead: 0,
      avgWpm: 0,
    });

    render(<StatsDisplay />, { wrapper });
    expect(screen.getByText("0s")).toBeInTheDocument();
  });
});
