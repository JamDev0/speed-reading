/**
 * Tests for SettingsSheet component
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { SettingsSheet } from "./SettingsSheet";
import { AppStateProvider } from "@/contexts/AppStateContext";
import * as useHapticsModule from "@/hooks/useHaptics";

describe("SettingsSheet", () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
  };

  it("should not render when isOpen is false", () => {
    render(
      <AppStateProvider>
        <SettingsSheet isOpen={false} onClose={vi.fn()} />
      </AppStateProvider>
    );

    expect(screen.queryByText("Settings")).not.toBeInTheDocument();
  });

  it("should render settings panel when isOpen is true", () => {
    render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    expect(screen.getByText("Settings")).toBeInTheDocument();
    expect(screen.getByText("Reading Speed (WPM)")).toBeInTheDocument();
    expect(screen.getByText("Haptic Feedback")).toBeInTheDocument();
  });

  it("should call onClose when close button is clicked", () => {
    const onClose = vi.fn();
    render(
      <AppStateProvider>
        <SettingsSheet isOpen={true} onClose={onClose} />
      </AppStateProvider>
    );

    const closeButton = screen.getByLabelText("Close settings");
    fireEvent.click(closeButton);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should call onClose when backdrop is clicked", () => {
    const onClose = vi.fn();
    const { container } = render(
      <AppStateProvider>
        <SettingsSheet isOpen={true} onClose={onClose} />
      </AppStateProvider>
    );

    const backdrop = container.querySelector(".fixed.inset-0.bg-black\\/60");
    if (backdrop) {
      fireEvent.click(backdrop);
      expect(onClose).toHaveBeenCalledTimes(1);
    }
  });

  it("should update WPM when slider is changed", () => {
    const { container } = render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    const wpmSlider = container.querySelector(
      'input[type="range"][min="100"][max="1000"]'
    ) as HTMLInputElement;
    expect(wpmSlider).toBeInTheDocument();

    if (wpmSlider) {
      fireEvent.change(wpmSlider, { target: { value: "500" } });
      expect(screen.getByText("500 WPM")).toBeInTheDocument();
    }
  });

  it("should update haptics when option is clicked", () => {
    // Mock haptics as supported for this test
    vi.spyOn(useHapticsModule, "isVibrationSupported").mockReturnValue(true);

    render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    const lightButton = screen.getByRole("button", { name: /^Light$/i });
    fireEvent.click(lightButton);

    // Button should be selected (have red background)
    expect(lightButton).toHaveClass("bg-red-600");

    vi.restoreAllMocks();
  });

  it("should update thumb zone size when slider is changed", () => {
    const { container } = render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    const thumbZoneSlider = container.querySelector(
      'input[type="range"][min="25"][max="45"]'
    ) as HTMLInputElement;

    if (thumbZoneSlider) {
      fireEvent.change(thumbZoneSlider, { target: { value: "40" } });
      expect(screen.getByText("40%")).toBeInTheDocument();
    }
  });

  it("should update context lines when slider is changed", () => {
    const { container } = render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    const contextLinesSlider = container.querySelector(
      'input[type="range"][min="3"][max="10"]'
    ) as HTMLInputElement;

    if (contextLinesSlider) {
      fireEvent.change(contextLinesSlider, { target: { value: "7" } });
      expect(screen.getByText("7 lines")).toBeInTheDocument();
    }
  });

  it("should toggle punctuation pause when checkbox is clicked", () => {
    const { container } = render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    const checkbox = container.querySelector(
      'input[type="checkbox"]'
    ) as HTMLInputElement;

    if (checkbox) {
      const initialChecked = checkbox.checked;
      fireEvent.change(checkbox, { target: { checked: !initialChecked } });
      expect(checkbox.checked).toBe(!initialChecked);
    }
  });

  it("should update chunk size when option is clicked", () => {
    render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    const sentenceButton = screen.getByRole("button", { name: /^Sentence$/i });
    fireEvent.click(sentenceButton);

    // Button should be selected
    expect(sentenceButton).toHaveClass("bg-red-600");
  });

  it("should update scrub sensitivity when option is clicked", () => {
    render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    const highButton = screen.getByRole("button", { name: /^High$/i });
    fireEvent.click(highButton);

    // Button should be selected
    expect(highButton).toHaveClass("bg-red-600");
  });

  it("should display all haptic options", () => {
    render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    expect(screen.getByRole("button", { name: /^Off$/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Light$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Crunchy$/i })
    ).toBeInTheDocument();
  });

  it("should display all chunk size options", () => {
    render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    expect(
      screen.getByRole("button", { name: /^Word$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Sentence$/i })
    ).toBeInTheDocument();
  });

  it("should display all scrub sensitivity options", () => {
    render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    expect(
      screen.getByRole("button", { name: /^Low$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Medium$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^High$/i })
    ).toBeInTheDocument();
  });

  it("should display donation link", () => {
    render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    expect(screen.getByText("Support this project")).toBeInTheDocument();
  });

  describe("Haptics unsupported", () => {
    const originalIsVibrationSupported = useHapticsModule.isVibrationSupported;

    beforeEach(() => {
      // Mock isVibrationSupported to return false
      vi.spyOn(useHapticsModule, "isVibrationSupported").mockReturnValue(false);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("should show notice when haptics are unsupported", () => {
      render(
        <AppStateProvider>
          <SettingsSheet {...defaultProps} />
        </AppStateProvider>
      );

      expect(
        screen.getByTestId("haptics-unsupported-notice")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Haptic feedback is not supported on this device.")
      ).toBeInTheDocument();
    });

    it("should disable light and crunchy buttons when haptics are unsupported", () => {
      render(
        <AppStateProvider>
          <SettingsSheet {...defaultProps} />
        </AppStateProvider>
      );

      const lightButton = screen.getByRole("button", { name: /^Light$/i });
      const crunchyButton = screen.getByRole("button", { name: /^Crunchy$/i });

      expect(lightButton).toBeDisabled();
      expect(lightButton).toHaveAttribute("aria-disabled", "true");
      expect(lightButton).toHaveClass("cursor-not-allowed", "opacity-50");

      expect(crunchyButton).toBeDisabled();
      expect(crunchyButton).toHaveAttribute("aria-disabled", "true");
      expect(crunchyButton).toHaveClass("cursor-not-allowed", "opacity-50");
    });

    it("should keep off button enabled when haptics are unsupported", () => {
      render(
        <AppStateProvider>
          <SettingsSheet {...defaultProps} />
        </AppStateProvider>
      );

      const offButton = screen.getByRole("button", { name: /^Off$/i });

      expect(offButton).not.toBeDisabled();
      expect(offButton).not.toHaveAttribute("aria-disabled", "true");
    });

    it("should auto-set haptics to off when unsupported and user has different setting", async () => {
      // First render with haptics supported, set to "light"
      vi.spyOn(useHapticsModule, "isVibrationSupported").mockReturnValue(true);
      
      const { rerender } = render(
        <AppStateProvider>
          <SettingsSheet {...defaultProps} />
        </AppStateProvider>
      );

      const lightButton = screen.getByRole("button", { name: /^Light$/i });
      fireEvent.click(lightButton);
      expect(lightButton).toHaveClass("bg-red-600");

      // Now mock as unsupported and re-render to trigger useEffect
      vi.spyOn(useHapticsModule, "isVibrationSupported").mockReturnValue(false);
      
      rerender(
        <AppStateProvider>
          <SettingsSheet {...defaultProps} />
        </AppStateProvider>
      );

      await waitFor(() => {
        const offButtons = screen.getAllByRole("button", { name: /^Off$/i });
        // Should have at least one Off button selected
        const selectedOffButton = offButtons.find(btn => 
          btn.className.includes("bg-red-600")
        );
        expect(selectedOffButton).toBeTruthy();
      });
    });

    it("should not allow clicking disabled haptics buttons", () => {
      render(
        <AppStateProvider>
          <SettingsSheet {...defaultProps} />
        </AppStateProvider>
      );

      const lightButton = screen.getByRole("button", { name: /^Light$/i });
      const initialClass = lightButton.className;

      // Try to click disabled button
      fireEvent.click(lightButton);

      // Button should remain disabled (class shouldn't change to selected state)
      expect(lightButton).toHaveClass("cursor-not-allowed", "opacity-50");
      expect(lightButton).not.toHaveClass("bg-red-600");
    });
  });
});
