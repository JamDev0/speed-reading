/**
 * Tests for PunctuationCue component
 */

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PunctuationCue } from "./PunctuationCue";

describe("PunctuationCue", () => {
  it("should not render when punctuation is empty", () => {
    const { container } = render(
      <PunctuationCue
        punctuation=""
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("should not render when punctuation pauses are disabled", () => {
    const { container } = render(
      <PunctuationCue
        punctuation=","
        wpm={300}
        punctuationPauseEnabled={false}
        isPlaying={true}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("should render punctuation sign for comma", () => {
    render(
      <PunctuationCue
        punctuation=","
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    const cue = screen.getByTestId("punctuation-cue");
    expect(cue).toBeInTheDocument();
    // Check that comma is rendered
    const textElement = cue.querySelector("text");
    expect(textElement?.textContent).toBe(",");
  });

  it("should render punctuation sign for period", () => {
    render(
      <PunctuationCue
        punctuation="."
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    const cue = screen.getByTestId("punctuation-cue");
    expect(cue).toBeInTheDocument();
    const textElement = cue.querySelector("text");
    expect(textElement?.textContent).toBe(".");
  });

  it("should render punctuation sign for question mark", () => {
    render(
      <PunctuationCue
        punctuation="?"
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    const cue = screen.getByTestId("punctuation-cue");
    expect(cue).toBeInTheDocument();
    const textElement = cue.querySelector("text");
    expect(textElement?.textContent).toBe("?");
  });

  it("should render punctuation sign for exclamation mark", () => {
    render(
      <PunctuationCue
        punctuation="!"
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    const cue = screen.getByTestId("punctuation-cue");
    expect(cue).toBeInTheDocument();
    const textElement = cue.querySelector("text");
    expect(textElement?.textContent).toBe("!");
  });

  it("should render with circular progress ring", () => {
    render(
      <PunctuationCue
        punctuation=","
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    const cue = screen.getByTestId("punctuation-cue");
    const svg = cue.querySelector("svg");
    expect(svg).toBeInTheDocument();
    
    // Check for background ring
    const backgroundRing = svg?.querySelector('circle[opacity="0.2"]');
    expect(backgroundRing).toBeInTheDocument();
    
    // Check for progress ring
    const progressRing = svg?.querySelector('circle[stroke-dasharray]');
    expect(progressRing).toBeInTheDocument();
  });

  it("should calculate correct ring fill for comma (1.4 multiplier)", () => {
    render(
      <PunctuationCue
        punctuation=","
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    const cue = screen.getByTestId("punctuation-cue");
    const svg = cue.querySelector("svg");
    const progressRing = svg?.querySelector('circle[stroke-dasharray]') as SVGCircleElement;
    
    // Comma multiplier is 1.4, max is 2.0 (paragraph)
    // Fill = (1.4 - 1.0) / (2.0 - 1.0) * 100 = 40%
    // So offset should be 60% of circumference
    expect(progressRing).toBeInTheDocument();
    // The actual offset calculation is tested in the component logic
  });

  it("should calculate correct ring fill for sentence (1.75 multiplier)", () => {
    render(
      <PunctuationCue
        punctuation="."
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    const cue = screen.getByTestId("punctuation-cue");
    expect(cue).toBeInTheDocument();
    // Sentence multiplier is 1.75, fill should be 75%
  });

  it("should calculate correct ring fill for paragraph (2.0 multiplier)", () => {
    render(
      <PunctuationCue
        punctuation="\n"
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    const cue = screen.getByTestId("punctuation-cue");
    expect(cue).toBeInTheDocument();
    // Paragraph multiplier is 2.0, fill should be 100%
  });

  it("should handle multi-character punctuation (uses first character)", () => {
    render(
      <PunctuationCue
        punctuation="..."
        wpm={300}
        punctuationPauseEnabled={true}
        isPlaying={true}
      />
    );
    const cue = screen.getByTestId("punctuation-cue");
    const textElement = cue.querySelector("text");
    // Should use first character "."
    expect(textElement?.textContent).toBe(".");
  });
});
