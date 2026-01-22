/**
 * Onboarding Component
 * Tutorial flow for first-time users
 * 
 * Features:
 * - 3-card tutorial: gestures, WPM, comprehension tips
 * - Skippable calibration flow (30-60s)
 * - Subtle tips on subvocalization reduction
 * - Stores completion status in localStorage
 * - Shows only on first visit
 */

"use client";

import { useState, useEffect } from "react";
import { isOnboardingCompleted, setOnboardingCompleted } from "@/lib/storage";

interface OnboardingProps {
  onComplete: () => void;
}

type CardIndex = 0 | 1 | 2;

const TUTORIAL_CARDS = [
  {
    title: "Gestures",
    content: (
      <div className="space-y-4">
        <p className="text-gray-300">
          Tap anywhere in the bottom zone to play or pause reading.
        </p>
        <p className="text-gray-300">
          Press and hold, then drag horizontally to scrub through text word-by-word.
        </p>
        <p className="text-gray-300">
          Use the jump back button to return to the previous sentence.
        </p>
      </div>
    ),
  },
  {
    title: "WPM Control",
    content: (
      <div className="space-y-4">
        <p className="text-gray-300">
          Adjust your reading speed with the WPM slider in settings.
        </p>
        <p className="text-gray-300">
          Start slower (200-300 WPM) and gradually increase as you get comfortable.
        </p>
        <p className="text-gray-300">
          Find your optimal speed where comprehension stays high.
        </p>
      </div>
    ),
  },
  {
    title: "Comprehension Tips",
    content: (
      <div className="space-y-4">
        <p className="text-gray-300">
          Focus on the fixation line—let your eyes rest there.
        </p>
        <p className="text-gray-300">
          Try to reduce subvocalization (saying words in your head).
        </p>
        <p className="text-gray-300">
          Use scrubbing to review context when needed.
        </p>
      </div>
    ),
  },
];

export function Onboarding({ onComplete }: OnboardingProps) {
  const [currentCard, setCurrentCard] = useState<CardIndex>(0);
  const [showCalibration, setShowCalibration] = useState(false);
  const [calibrationTime, setCalibrationTime] = useState(0);
  const [isCalibrating, setIsCalibrating] = useState(false);

  // Handle card navigation
  const handleNext = () => {
    if (currentCard < 2) {
      setCurrentCard((prev) => (prev + 1) as CardIndex);
    } else {
      setShowCalibration(true);
    }
  };

  const handlePrevious = () => {
    if (currentCard > 0) {
      setCurrentCard((prev) => (prev - 1) as CardIndex);
    }
  };

  const handleSkip = () => {
    setOnboardingCompleted(true);
    onComplete();
  };

  const handleSkipCalibration = () => {
    setOnboardingCompleted(true);
    onComplete();
  };

  // Calibration flow (30-60s)
  const handleStartCalibration = () => {
    setIsCalibrating(true);
    setCalibrationTime(0);
    
    const interval = setInterval(() => {
      setCalibrationTime((prev) => {
        const next = prev + 1;
        if (next >= 60) {
          clearInterval(interval);
          setIsCalibrating(false);
          setOnboardingCompleted(true);
          onComplete();
          return 60;
        }
        return next;
      });
    }, 1000);
  };

  const handleCompleteCalibration = () => {
    setIsCalibrating(false);
    setOnboardingCompleted(true);
    onComplete();
  };

  if (showCalibration) {
    return (
      <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
        <div className="bg-gray-900 rounded-lg p-6 max-w-md w-full border border-gray-800">
          <h2 className="text-2xl font-bold text-white mb-4">Calibration</h2>
          
          {!isCalibrating ? (
            <div className="space-y-4">
              <p className="text-gray-300">
                Take 30-60 seconds to find your comfortable reading speed.
              </p>
              <p className="text-gray-400 text-sm">
                Paste some text and adjust the WPM slider until reading feels natural.
              </p>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleStartCalibration}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                >
                  Start Calibration
                </button>
                <button
                  onClick={handleSkipCalibration}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                >
                  Skip
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-gray-300">
                Calibrating... ({calibrationTime}s / 60s)
              </p>
              <div className="w-full bg-gray-800 rounded-full h-2">
                <div
                  className="bg-red-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(calibrationTime / 60) * 100}%` }}
                />
              </div>
              <p className="text-gray-400 text-sm">
                Adjust your WPM in settings and read at a comfortable pace.
              </p>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleCompleteCalibration}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                  disabled={calibrationTime < 30}
                >
                  Complete ({calibrationTime >= 30 ? "Ready" : `${30 - calibrationTime}s left`})
                </button>
                <button
                  onClick={handleSkipCalibration}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                >
                  Skip
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4" data-testid="onboarding">
      <div className="bg-gray-900 rounded-lg p-6 max-w-md w-full border border-gray-800">
        {/* Card indicator */}
        <div className="flex justify-center gap-2 mb-6">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className={`h-2 rounded-full transition-all ${
                index === currentCard
                  ? "bg-red-600 w-8"
                  : "bg-gray-700 w-2"
              }`}
            />
          ))}
        </div>

        {/* Card content */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-4">
            {TUTORIAL_CARDS[currentCard].title}
          </h2>
          <div className="text-gray-300">
            {TUTORIAL_CARDS[currentCard].content}
          </div>
        </div>

        {/* Navigation buttons */}
        <div className="flex gap-3">
          {currentCard > 0 && (
            <button
              onClick={handlePrevious}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
            >
              Previous
            </button>
          )}
          <div className="flex-1" />
          <button
            onClick={handleSkip}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
          >
            Skip
          </button>
          <button
            onClick={handleNext}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
          >
            {currentCard === 2 ? "Continue" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Hook to check if onboarding should be shown
 */
export function useShouldShowOnboarding(): boolean {
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    // Check onboarding status on mount
    const completed = isOnboardingCompleted();
    setShouldShow(!completed);
  }, []);

  return shouldShow;
}
