/**
 * StatsDisplay Component
 * Displays reading statistics and provides export functionality
 * 
 * Features:
 * - Time read (formatted as readable duration)
 * - Words read count
 * - Average WPM
 * - Export to JSON
 * - Export to clipboard
 */

"use client";

import { useCallback } from "react";
import { useAppState } from "@/contexts/AppStateContext";

/**
 * Format milliseconds as readable duration
 * Examples: "5m 23s", "1h 15m", "45s"
 */
function formatDuration(timeMs: number): string {
  if (timeMs < 1000) {
    return "0s";
  }

  const totalSeconds = Math.floor(timeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  if (minutes > 0) {
    parts.push(`${minutes}m`);
  }
  if (seconds > 0 || parts.length === 0) {
    parts.push(`${seconds}s`);
  }

  return parts.join(" ");
}

/**
 * Format stats as JSON string
 */
function formatStatsAsJson(stats: { timeMs: number; wordsRead: number; avgWpm: number }): string {
  return JSON.stringify(
    {
      timeRead: formatDuration(stats.timeMs),
      timeMs: stats.timeMs,
      wordsRead: stats.wordsRead,
      averageWpm: stats.avgWpm,
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

export function StatsDisplay() {
  const { state } = useAppState();
  const { stats } = state;

  // Export to JSON (download)
  const handleExportJson = useCallback(() => {
    const json = formatStatsAsJson(stats);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reading-stats-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [stats]);

  // Export to clipboard
  const handleExportClipboard = useCallback(async () => {
    const json = formatStatsAsJson(stats);
    try {
      await navigator.clipboard.writeText(json);
      // Visual feedback could be added here (toast notification)
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = json;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
      } catch (fallbackErr) {
        console.error("Fallback copy failed:", fallbackErr);
      }
      document.body.removeChild(textarea);
    }
  }, [stats]);

  return (
    <div className="space-y-4" data-testid="stats-display">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Reading Statistics</h3>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4">
        {/* Time Read */}
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="text-sm text-gray-400 mb-1">Time Read</div>
          <div className="text-2xl font-bold text-white">{formatDuration(stats.timeMs)}</div>
        </div>

        {/* Words Read */}
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="text-sm text-gray-400 mb-1">Words Read</div>
          <div className="text-2xl font-bold text-white">{stats.wordsRead.toLocaleString()}</div>
        </div>

        {/* Average WPM */}
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="text-sm text-gray-400 mb-1">Average Speed</div>
          <div className="text-2xl font-bold text-white">{stats.avgWpm} WPM</div>
        </div>
      </div>

      {/* Export Buttons */}
      <div className="flex gap-2 pt-2">
        <button
          onClick={handleExportJson}
          className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm font-medium transition-colors"
        >
          Export JSON
        </button>
        <button
          onClick={handleExportClipboard}
          className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm font-medium transition-colors"
          aria-label="Copy stats to clipboard"
        >
          Copy to Clipboard
        </button>
      </div>
    </div>
  );
}
