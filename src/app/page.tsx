"use client";

import { useState, useEffect } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import { usePlayback } from "@/hooks/usePlayback";
import { TextInput } from "@/components/TextInput";
import { ReaderDisplay } from "@/components/ReaderDisplay";
import { ThumbZone } from "@/components/ThumbZone";
import { ContextOverlay } from "@/components/ContextOverlay";
import { ProgressBar } from "@/components/ProgressBar";
import { SettingsSheet } from "@/components/SettingsSheet";
import { History } from "@/components/History";
import { Bookmarks } from "@/components/Bookmarks";
import { Onboarding, useShouldShowOnboarding } from "@/components/Onboarding";
import { Calibration, useShouldShowCalibration } from "@/components/Calibration";

export default function Home() {
  const { state } = useAppState();
  const { text } = state;
  const hasText = text.tokens.length > 0;
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const shouldShowOnboarding = useShouldShowOnboarding();
  const [showOnboarding, setShowOnboarding] = useState(shouldShowOnboarding);
  const shouldShowCalibration = useShouldShowCalibration();
  const [showCalibration, setShowCalibration] = useState(false);

  // Sync showOnboarding with hook value (fixes timing issue where useState captures initial false)
  // Only sync to true if onboarding hasn't been manually closed (completed)
  useEffect(() => {
    // Only sync to show onboarding on initial load, not after it's been dismissed
    if (shouldShowOnboarding && !showOnboarding) {
      // Check localStorage directly to avoid reopening after completion
      const isCompleted = typeof window !== 'undefined' && localStorage.getItem('speed-reading-onboarding-completed') === 'true';
      if (!isCompleted) {
        setShowOnboarding(true);
      }
    }
  }, [shouldShowOnboarding, showOnboarding]);
  
  // Show calibration after onboarding completes
  useEffect(() => {
    if (!showOnboarding && shouldShowCalibration) {
      setShowCalibration(true);
    }
  }, [showOnboarding, shouldShowCalibration]);

  // Initialize playback hook (manages RSVP loop)
  usePlayback();

  return (
    <main className="min-h-screen bg-black flex flex-col overflow-hidden">
      {/* Top ~65%: Reading area */}
      <div className="flex-1 flex items-center justify-center relative" style={{ height: "65vh" }}>
        {hasText ? (
          <>
            <ReaderDisplay />
            <ContextOverlay />
          </>
        ) : (
          <div className="w-full max-w-md px-4">
            <TextInput />
          </div>
        )}
      </div>

      {/* Bottom ~35%: Thumb control band */}
      {hasText && (
        <div className="relative" style={{ height: "35vh" }}>
          <ThumbZone />
        </div>
      )}

      {/* Progress bar at bottom */}
      {hasText && <ProgressBar />}

      {/* History button - floating button in top-left corner */}
      <button
        onClick={() => setIsHistoryOpen(true)}
        className="fixed top-4 left-4 w-10 h-10 rounded-full bg-gray-800 hover:bg-gray-700 active:bg-gray-600 flex items-center justify-center transition-colors z-30"
        aria-label="Open history"
        title="Text History"
      >
        <svg
          className="w-5 h-5 text-gray-300"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </button>

      {/* Bookmarks button - floating button below history */}
      {hasText && (
        <button
          onClick={() => setIsBookmarksOpen(true)}
          className="fixed top-16 left-4 w-10 h-10 rounded-full bg-gray-800 hover:bg-gray-700 active:bg-gray-600 flex items-center justify-center transition-colors z-30"
          aria-label="Open bookmarks"
          title="Bookmarks"
        >
          <svg
            className="w-5 h-5 text-gray-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
            />
          </svg>
        </button>
      )}

      {/* Settings button - floating button in top-right corner */}
      <button
        onClick={() => setIsSettingsOpen(true)}
        className="fixed top-4 right-4 w-10 h-10 rounded-full bg-gray-800 hover:bg-gray-700 active:bg-gray-600 flex items-center justify-center transition-colors z-30"
        aria-label="Open settings"
        title="Settings"
        data-testid="settings-button"
      >
        <svg
          className="w-5 h-5 text-gray-300"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      </button>

      {/* Settings Sheet */}
      <SettingsSheet
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* History */}
      <History
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onTextSelected={() => setIsHistoryOpen(false)}
      />

      {/* Bookmarks */}
      <Bookmarks
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
      />

      {/* Onboarding */}
      {showOnboarding && (
        <Onboarding
          onComplete={() => setShowOnboarding(false)}
          isSettingsOpen={isSettingsOpen}
        />
      )}

      {/* Calibration */}
      {showCalibration && (
        <Calibration
          onComplete={() => setShowCalibration(false)}
        />
      )}
    </main>
  );
}
