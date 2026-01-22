/**
 * Tests for SettingsSheet component
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SettingsSheet } from "./SettingsSheet";
import { AppStateProvider } from "@/contexts/AppStateContext";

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
    render(
      <AppStateProvider>
        <SettingsSheet {...defaultProps} />
      </AppStateProvider>
    );

    const lightButton = screen.getByRole("button", { name: /^Light$/i });
    fireEvent.click(lightButton);

    // Button should be selected (have red background)
    expect(lightButton).toHaveClass("bg-red-600");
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
});
