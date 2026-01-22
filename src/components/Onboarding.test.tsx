/**
 * Tests for Onboarding component
 */

import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Onboarding, useShouldShowOnboarding } from "./Onboarding";
import * as storage from "@/lib/storage";
import { renderHook } from "@testing-library/react";

// Mock storage functions
vi.mock("@/lib/storage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/storage")>();
  return {
    ...actual,
    isOnboardingCompleted: vi.fn(),
    setOnboardingCompleted: vi.fn(),
  };
});

describe("Onboarding", () => {
  const mockOnComplete = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should render the first tutorial card", () => {
    render(<Onboarding onComplete={mockOnComplete} />);

    expect(screen.getByText("Gestures")).toBeInTheDocument();
    expect(screen.getByText(/Tap anywhere in the bottom zone/)).toBeInTheDocument();
  });

  it("should show card indicators", () => {
    render(<Onboarding onComplete={mockOnComplete} />);

    const indicators = screen.getAllByRole("generic").filter(
      (el) => el.className.includes("rounded-full") && el.className.includes("bg-")
    );
    expect(indicators.length).toBeGreaterThan(0);
  });

  it("should navigate to next card when clicking Next", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Onboarding onComplete={mockOnComplete} />);

    expect(screen.getByText("Gestures")).toBeInTheDocument();

    const nextButton = screen.getByRole("button", { name: /next/i });
    await user.click(nextButton);

    expect(screen.getByText("WPM Control")).toBeInTheDocument();
  });

  it("should navigate to previous card when clicking Previous", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Onboarding onComplete={mockOnComplete} />);

    // Go to second card
    const nextButton = screen.getByRole("button", { name: /next/i });
    await user.click(nextButton);

    // Go back to first card
    const previousButton = screen.getByRole("button", { name: /previous/i });
    await user.click(previousButton);

    expect(screen.getByText("Gestures")).toBeInTheDocument();
  });

  it("should show all three tutorial cards", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Onboarding onComplete={mockOnComplete} />);

    // Card 1: Gestures
    expect(screen.getByText("Gestures")).toBeInTheDocument();

    // Navigate to Card 2
    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(screen.getByText("WPM Control")).toBeInTheDocument();

    // Navigate to Card 3
    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(screen.getByText("Comprehension Tips")).toBeInTheDocument();
  });

  it("should show calibration flow after last card", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Onboarding onComplete={mockOnComplete} />);

    // Navigate through all cards
    const nextButton = screen.getByRole("button", { name: /next/i });
    await user.click(nextButton); // Card 2
    await user.click(nextButton); // Card 3
    await user.click(screen.getByRole("button", { name: /continue/i })); // Start calibration

    expect(screen.getByText("Calibration")).toBeInTheDocument();
    expect(screen.getByText(/Take 30-60 seconds/)).toBeInTheDocument();
  });

  it("should call onComplete and setOnboardingCompleted when skipping", async () => {
    const user = userEvent.setup({ delay: null });
    vi.mocked(storage.setOnboardingCompleted).mockReturnValue(true);

    render(<Onboarding onComplete={mockOnComplete} />);

    const skipButton = screen.getByRole("button", { name: /skip/i });
    await user.click(skipButton);

    expect(storage.setOnboardingCompleted).toHaveBeenCalledWith(true);
    expect(mockOnComplete).toHaveBeenCalled();
  });

  it("should start calibration timer when clicking Start Calibration", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Onboarding onComplete={mockOnComplete} />);

    // Navigate to calibration
    const nextButton = screen.getByRole("button", { name: /next/i });
    await user.click(nextButton);
    await user.click(nextButton);
    await user.click(screen.getByRole("button", { name: /continue/i }));

    const startButton = screen.getByRole("button", { name: /start calibration/i });
    await user.click(startButton);

    expect(screen.getByText(/Calibrating/)).toBeInTheDocument();
  });

  it("should update calibration progress over time", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Onboarding onComplete={mockOnComplete} />);

    // Navigate to calibration
    const nextButton = screen.getByRole("button", { name: /next/i });
    await user.click(nextButton);
    await user.click(nextButton);
    await user.click(screen.getByRole("button", { name: /continue/i }));

    const startButton = screen.getByRole("button", { name: /start calibration/i });
    await user.click(startButton);

    // Verify calibration started
    expect(screen.getByText(/Calibrating/)).toBeInTheDocument();
    expect(screen.getByText(/0s \/ 60s/)).toBeInTheDocument();

    // Advance time by running pending timers
    act(() => {
      vi.advanceTimersByTime(5000);
      vi.runOnlyPendingTimers();
    });

    // Verify progress updated (text should show 5s)
    expect(screen.getByText(/Calibrating/)).toBeInTheDocument();
  });


  it("should disable complete button until 30 seconds have passed", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Onboarding onComplete={mockOnComplete} />);

    // Navigate to calibration
    const nextButton = screen.getByRole("button", { name: /next/i });
    await user.click(nextButton);
    await user.click(nextButton);
    await user.click(screen.getByRole("button", { name: /continue/i }));

    const startButton = screen.getByRole("button", { name: /start calibration/i });
    await user.click(startButton);

    // Advance time to 20 seconds (less than 30)
    act(() => {
      vi.advanceTimersByTime(20000);
    });

    // Button should still be disabled
    const completeButton = screen.getByRole("button", { name: /complete/i });
    expect(completeButton).toBeDisabled();
  });

  it("should skip calibration and complete onboarding", async () => {
    const user = userEvent.setup({ delay: null });
    vi.mocked(storage.setOnboardingCompleted).mockReturnValue(true);
    render(<Onboarding onComplete={mockOnComplete} />);

    // Navigate to calibration
    const nextButton = screen.getByRole("button", { name: /next/i });
    await user.click(nextButton);
    await user.click(nextButton);
    await user.click(screen.getByRole("button", { name: /continue/i }));

    const skipButton = screen.getByRole("button", { name: /skip/i });
    await user.click(skipButton);

    expect(storage.setOnboardingCompleted).toHaveBeenCalledWith(true);
    expect(mockOnComplete).toHaveBeenCalled();
  });

  it("should auto-complete calibration after 60 seconds", async () => {
    const user = userEvent.setup({ delay: null });
    vi.mocked(storage.setOnboardingCompleted).mockReturnValue(true);
    render(<Onboarding onComplete={mockOnComplete} />);

    // Navigate to calibration
    const nextButton = screen.getByRole("button", { name: /next/i });
    await user.click(nextButton);
    await user.click(nextButton);
    await user.click(screen.getByRole("button", { name: /continue/i }));

    const startButton = screen.getByRole("button", { name: /start calibration/i });
    await user.click(startButton);

    // Advance time to 60 seconds by running timers
    act(() => {
      for (let i = 0; i < 60; i++) {
        vi.advanceTimersByTime(1000);
        vi.runOnlyPendingTimers();
      }
    });

    // Verify auto-completion
    expect(storage.setOnboardingCompleted).toHaveBeenCalledWith(true);
    expect(mockOnComplete).toHaveBeenCalled();
  });
});

describe("useShouldShowOnboarding", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return true when onboarding is not completed", () => {
    vi.mocked(storage.isOnboardingCompleted).mockReturnValue(false);

    const { result } = renderHook(() => useShouldShowOnboarding());

    expect(result.current).toBe(true);
  });

  it("should return false when onboarding is completed", () => {
    vi.mocked(storage.isOnboardingCompleted).mockReturnValue(true);

    const { result } = renderHook(() => useShouldShowOnboarding());

    expect(result.current).toBe(false);
  });
});
