/**
 * SettingsSheet Component
 * Settings panel for user preferences
 * 
 * Features:
 * - WPM slider (primary control)
 * - Haptics selector (Off / Light / Crunchy)
 * - Thumb zone size slider (25-45%)
 * - Context line count slider (3-10)
 * - Punctuation pause toggle
 * - Chunk size selector (word/sentence)
 * - Scrub sensitivity setting (low/medium/high)
 * - Optional donation link
 * - Dark theme, minimal design
 */

"use client";

import { useCallback, useEffect } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import {
  MIN_WPM,
  MAX_WPM,
  WPM_STEP,
  MIN_THUMB_ZONE_PCT,
  MAX_THUMB_ZONE_PCT,
  MIN_CONTEXT_LINES,
  MAX_CONTEXT_LINES,
  HAPTICS_OPTIONS,
  SCRUB_SENSITIVITY_OPTIONS,
  CHUNK_SIZES,
  type HapticsOption,
  type ScrubSensitivity,
  type ChunkSize,
} from "@/lib/constants";
import { StatsDisplay } from "@/components/StatsDisplay";
import { isVibrationSupported } from "@/hooks/useHaptics";

interface SettingsSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsSheet({ isOpen, onClose }: SettingsSheetProps) {
  const { state, updatePrefs } = useAppState();
  const { prefs, playback } = state;
  const hapticsSupported = isVibrationSupported();

  // Force haptics to "off" if unsupported and user has a different setting
  useEffect(() => {
    if (!hapticsSupported && prefs.haptics !== "off") {
      updatePrefs({ haptics: "off" });
    }
  }, [hapticsSupported, prefs.haptics, updatePrefs]);

  // Handle WPM change
  const handleWpmChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const wpm = parseInt(e.target.value, 10);
      updatePrefs({ wpm });
    },
    [updatePrefs]
  );

  // Handle haptics change
  const handleHapticsChange = useCallback(
    (haptics: HapticsOption) => {
      updatePrefs({ haptics });
    },
    [updatePrefs]
  );

  // Handle thumb zone size change
  const handleThumbZoneChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const thumbZonePct = parseInt(e.target.value, 10);
      updatePrefs({ thumbZonePct });
    },
    [updatePrefs]
  );

  // Handle context lines change
  const handleContextLinesChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const contextLines = parseInt(e.target.value, 10);
      updatePrefs({ contextLines });
    },
    [updatePrefs]
  );

  // Handle punctuation pause toggle
  const handlePunctuationPauseChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      updatePrefs({ punctuationPauseEnabled: e.target.checked });
    },
    [updatePrefs]
  );

  // Handle chunk size change
  const handleChunkSizeChange = useCallback(
    (chunkSize: ChunkSize) => {
      updatePrefs({ chunkSize });
    },
    [updatePrefs]
  );

  // Handle scrub sensitivity change
  const handleScrubSensitivityChange = useCallback(
    (sensitivity: ScrubSensitivity) => {
      updatePrefs({ scrubSensitivity: sensitivity });
    },
    [updatePrefs]
  );

  if (!isOpen) {
    return null;
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Settings Sheet */}
      <div className="fixed bottom-0 left-0 right-0 bg-black border-t border-gray-800 z-50 max-h-[85vh] overflow-y-auto" data-testid="settings-sheet">
        <div className="px-4 py-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">Settings</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
              aria-label="Close settings"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* WPM Slider (Primary Control) */}
          <div className="space-y-2" id="wpm-section" data-testid="wpm-section">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-300">
                Reading Speed (WPM)
              </label>
              <span className="text-sm text-white font-mono">
                {prefs.wpm} WPM
              </span>
            </div>
            <input
              type="range"
              min={MIN_WPM}
              max={MAX_WPM}
              step={WPM_STEP}
              value={prefs.wpm}
              onChange={handleWpmChange}
              className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-red-600"
              aria-label="Reading Speed WPM"
              data-testid="wpm-slider"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>{MIN_WPM}</span>
              <span>{MAX_WPM}</span>
            </div>
          </div>

          {/* Haptics Selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Haptic Feedback
            </label>
            {!hapticsSupported && (
              <p className="text-xs text-gray-500 decoration-red-400 underline" data-testid="haptics-unsupported-notice">
                Haptic feedback is not supported on this device.
              </p>
            )}
            <div className="flex gap-2">
              {HAPTICS_OPTIONS.map((option) => {
                const isDisabled = !hapticsSupported && option !== "off";
                return (
                  <button
                    key={option}
                    onClick={() => !isDisabled && handleHapticsChange(option)}
                    disabled={isDisabled}
                    className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isDisabled
                        ? "bg-gray-900 text-gray-600 cursor-not-allowed opacity-50"
                        : prefs.haptics === option
                        ? "bg-red-600 text-white"
                        : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                    }`}
                    aria-disabled={isDisabled}
                  >
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Thumb Zone Size Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-300">
                Thumb Zone Size
              </label>
              <span className="text-sm text-white font-mono">
                {prefs.thumbZonePct}%
              </span>
            </div>
            <input
              type="range"
              min={MIN_THUMB_ZONE_PCT}
              max={MAX_THUMB_ZONE_PCT}
              step={1}
              value={prefs.thumbZonePct}
              onChange={handleThumbZoneChange}
              className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-red-600"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>{MIN_THUMB_ZONE_PCT}%</span>
              <span>{MAX_THUMB_ZONE_PCT}%</span>
            </div>
          </div>

          {/* Context Lines Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-300">
                Context Lines (During Scrub)
              </label>
              <span className="text-sm text-white font-mono">
                {prefs.contextLines} lines
              </span>
            </div>
            <input
              type="range"
              min={MIN_CONTEXT_LINES}
              max={MAX_CONTEXT_LINES}
              step={1}
              value={prefs.contextLines}
              onChange={handleContextLinesChange}
              className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-red-600"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>{MIN_CONTEXT_LINES}</span>
              <span>{MAX_CONTEXT_LINES}</span>
            </div>
          </div>

          {/* Punctuation Pause Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-300">
                Punctuation Pause
              </label>
              <p className="text-xs text-gray-500 mt-1">
                Pause longer at commas and periods
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.punctuationPauseEnabled}
                onChange={handlePunctuationPauseChange}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-800 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-red-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
            </label>
          </div>

          {/* Chunk Size Selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Display Mode
            </label>
            <div className="flex gap-2">
              {CHUNK_SIZES.map((size) => (
                <button
                  key={size}
                  onClick={() => handleChunkSizeChange(size)}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    prefs.chunkSize === size
                      ? "bg-red-600 text-white"
                      : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                  }`}
                >
                  {size.charAt(0).toUpperCase() + size.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Scrub Sensitivity */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">
              Scrub Sensitivity
            </label>
            <div className="flex gap-2">
              {SCRUB_SENSITIVITY_OPTIONS.map((sensitivity) => (
                <button
                  key={sensitivity}
                  onClick={() => handleScrubSensitivityChange(sensitivity)}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    prefs.scrubSensitivity === sensitivity
                      ? "bg-red-600 text-white"
                      : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                }`}
                >
                  {sensitivity.charAt(0).toUpperCase() + sensitivity.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Stats Display */}
          <div className="pt-4 border-t border-gray-800">
            <StatsDisplay />
          </div>

          {/* Optional Donation Link */}
          <div className="pt-4 border-t border-gray-800">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                // Placeholder for donation link - can be updated later
                alert("Donation link - to be configured");
              }}
              className="text-sm text-gray-400 hover:text-white transition-colors text-center block"
            >
              Support this project
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
