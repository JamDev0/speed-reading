/**
 * Interactive Onboarding Component
 * Step-based overlay that guides real interactions in the main UI
 * 
 * Features:
 * - Step 1: Press-and-hold to play for at least 2 seconds
 * - Step 2: Press-and-hold + drag to enter scrubbing
 * - Step 3: Open settings and adjust WPM
 * - Uses sample text if no user text is loaded (not saved to history)
 * - Skippable at any time
 * - Spotlight overlay highlights real controls
 */

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { isOnboardingCompleted, setOnboardingCompleted } from "@/lib/storage";
import { useAppState } from "@/contexts/AppStateContext";
import { useWorker } from "@/hooks/useWorker";
import { computeLineMap } from "@/lib/text";

interface OnboardingProps {
  onComplete: () => void;
  isSettingsOpen?: boolean;
}

type OnboardingStep = 1 | 2 | 3 | "complete";

// Sample text for onboarding (not saved to history)
const SAMPLE_TEXT = `Speed reading helps you process information faster. The key is to reduce subvocalization and eye movement. Focus on the fixation line and let words flow naturally. Practice regularly to improve your comprehension and speed.`;

const STEP_DESCRIPTIONS = {
  1: {
    title: "Press and Hold to Play",
    description: "Press and hold in the thumb zone below to start reading. Keep holding for at least 2 seconds.",
    target: "thumb-zone",
  },
  2: {
    title: "Scrub Through Text",
    description: "While holding, drag horizontally to scrub through the text word-by-word. This lets you navigate quickly.",
    target: "thumb-zone",
  },
  3: {
    title: "Adjust Your Speed",
    description: "Open settings and adjust the WPM slider to find your comfortable reading speed.",
    target: "settings-button",
  },
};

export function Onboarding({ onComplete, isSettingsOpen = false }: OnboardingProps) {
  const { state, setText } = useAppState();
  const { playback, text, prefs } = state;
  const { status, wpm } = playback;
  const { thumbZonePct } = prefs;
  const { tokenize, result, isLoading } = useWorker();
  
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(1);
  const [hasLoadedSampleText, setHasLoadedSampleText] = useState(false);
  const [playStartTime, setPlayStartTime] = useState<number | null>(null);
  const [initialWpm, setInitialWpm] = useState<number>(0); // Start at 0, will be set when step 3 starts
  const [hasAdjustedWpm, setHasAdjustedWpm] = useState(false);
  const [wpmSectionRect, setWpmSectionRect] = useState<DOMRect | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [step2ScrubDuration, setStep2ScrubDuration] = useState<number>(0); // Use state to trigger re-renders
  
  const step1PlayDurationRef = useRef<number>(0);
  const step1CheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const step2ScrubStartTimeRef = useRef<number | null>(null);
  const step2ScrubCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const step3InitialWpmSetRef = useRef<boolean>(false);
  const step3CompleteTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Track WPM section position when settings are open in step 3
  useEffect(() => {
    if (currentStep === 3 && isSettingsOpen) {
      const updateRect = () => {
        const wpmSection = document.getElementById('wpm-section');
        if (wpmSection) {
          setWpmSectionRect(wpmSection.getBoundingClientRect());
        }
      };
      // Initial check after a short delay to let settings sheet render
      const timeoutId = setTimeout(updateRect, 100);
      // Also update on scroll/resize
      window.addEventListener('resize', updateRect);
      return () => {
        clearTimeout(timeoutId);
        window.removeEventListener('resize', updateRect);
      };
    } else {
      setWpmSectionRect(null);
    }
  }, [currentStep, isSettingsOpen]);

  // Load sample text if no user text is loaded
  useEffect(() => {
    if (text.tokens.length === 0 && !hasLoadedSampleText && !isLoading) {
      tokenize(SAMPLE_TEXT);
      setHasLoadedSampleText(true);
    }
  }, [text.tokens.length, hasLoadedSampleText, isLoading, tokenize]);

  // Handle tokenization result for sample text
  useEffect(() => {
    if (result && hasLoadedSampleText && text.tokens.length === 0) {
      const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 375;
      const lineMap = computeLineMap(result.tokens, viewportWidth);
      
      setText({
        raw: SAMPLE_TEXT,
        tokens: result.tokens,
        sentenceStarts: result.sentenceStarts,
        punctuation: result.punctuation,
        lineMap,
      });
    }
  }, [result, hasLoadedSampleText, text.tokens.length, setText]);


  // Track initial WPM when entering step 3 (capture baseline before any changes)
  // Note: initialWpm is now captured directly when setCurrentStep(3) is called
  // This useEffect is a fallback in case step 3 is reached another way
  useEffect(() => {
    if (currentStep === 3 && !step3InitialWpmSetRef.current) {
      // Fallback: Capture initial WPM if not already set
      setInitialWpm(wpm);
      step3InitialWpmSetRef.current = true;
    } else if (currentStep !== 3) {
      // Reset flag when leaving step 3
      step3InitialWpmSetRef.current = false;
    }
  }, [currentStep]); // Removed wpm dependency to avoid race conditions

  const handleComplete = useCallback(() => {
    console.log('[Onboarding] handleComplete called', {
      hasLoadedSampleText,
      textRaw: text.raw,
      isSampleText: text.raw === SAMPLE_TEXT,
    });
    
    // Clean up sample text if it was loaded
    if (hasLoadedSampleText && text.raw === SAMPLE_TEXT) {
      setText({
        raw: "",
        tokens: [],
        sentenceStarts: [],
        punctuation: [],
        lineMap: [],
      });
    }
    console.log('[Onboarding] Setting onboarding completed and calling onComplete');
    setOnboardingCompleted(true);
    // Note: Calibration will be shown by parent component after onboarding completes
    onComplete();
  }, [hasLoadedSampleText, text.raw, setText, onComplete]);

  // Step 1: Monitor press-to-play for 2 seconds
  useEffect(() => {
    if (currentStep === 1) {
      if (status === "playing" && playStartTime === null) {
        // Playback just started
        setPlayStartTime(Date.now());
      } else if (status !== "playing" && playStartTime !== null) {
        // Playback stopped, reset
        setPlayStartTime(null);
        step1PlayDurationRef.current = 0;
      }

      // Check if we've played for 2 seconds
      if (status === "playing" && playStartTime !== null) {
        // Clear any existing interval before setting a new one
        if (step1CheckIntervalRef.current) {
          clearInterval(step1CheckIntervalRef.current);
          step1CheckIntervalRef.current = null;
        }
        
        step1CheckIntervalRef.current = setInterval(() => {
          const elapsed = Date.now() - playStartTime;
          step1PlayDurationRef.current = elapsed;
          
          if (elapsed >= 2000) {
            // Step 1 complete
            if (step1CheckIntervalRef.current) {
              clearInterval(step1CheckIntervalRef.current);
              step1CheckIntervalRef.current = null;
            }
            setCurrentStep(2);
            setPlayStartTime(null);
          }
        }, 100);
      } else {
        if (step1CheckIntervalRef.current) {
          clearInterval(step1CheckIntervalRef.current);
          step1CheckIntervalRef.current = null;
        }
      }
    }

    return () => {
      if (step1CheckIntervalRef.current) {
        clearInterval(step1CheckIntervalRef.current);
        step1CheckIntervalRef.current = null;
      }
    };
  }, [currentStep, status, playStartTime]);

  // Collapse card when user interacts (playing or settings open)
  useEffect(() => {
    if (currentStep === 1 || currentStep === 2) {
      // Collapse when playback starts (after 160ms hold threshold)
      if (status === "playing") {
        setIsCollapsed(true);
      }
    } else if (currentStep === 3) {
      // Collapse when settings opens
      if (isSettingsOpen) {
        setIsCollapsed(true);
      }
    }
  }, [currentStep, status, isSettingsOpen]);

  // Expand card when step changes and reset step-specific state
  useEffect(() => {
    setIsCollapsed(false);
    
    // Reset step 2 scrubbing state when leaving step 2
    if (currentStep !== 2) {
      step2ScrubStartTimeRef.current = null;
      setStep2ScrubDuration(0);
      if (step2ScrubCheckIntervalRef.current) {
        clearInterval(step2ScrubCheckIntervalRef.current);
        step2ScrubCheckIntervalRef.current = null;
      }
    }
    
    // Reset step 3 initial WPM flag and cleanup timeout when leaving step 3
    if (currentStep !== 3) {
      step3InitialWpmSetRef.current = false;
      if (step3CompleteTimeoutRef.current) {
        clearTimeout(step3CompleteTimeoutRef.current);
        step3CompleteTimeoutRef.current = null;
      }
    }
  }, [currentStep]);

  // Step 2: Monitor scrubbing and require minimum duration (1.5 seconds)
  useEffect(() => {
    if (currentStep === 2) {
      if (status === "scrubbing" && step2ScrubStartTimeRef.current === null) {
        // Scrubbing just started - record start time
        step2ScrubStartTimeRef.current = Date.now();
        
        // Start checking if user has scrubbed for minimum duration
        step2ScrubCheckIntervalRef.current = setInterval(() => {
          if (step2ScrubStartTimeRef.current !== null) {
            const elapsed = Date.now() - step2ScrubStartTimeRef.current;
            setStep2ScrubDuration(elapsed); // Update state to trigger re-render
            
            // Require 1.5 seconds of scrubbing before advancing
            if (elapsed >= 1500) {
              // Step 2 complete - user has scrubbed for sufficient time
              if (step2ScrubCheckIntervalRef.current) {
                clearInterval(step2ScrubCheckIntervalRef.current);
                step2ScrubCheckIntervalRef.current = null;
              }
              // Capture initial WPM immediately when moving to step 3
              if (!step3InitialWpmSetRef.current) {
                console.log('[Onboarding Step 2->3] Capturing initialWpm:', wpm);
                setInitialWpm(wpm);
                step3InitialWpmSetRef.current = true;
              }
              console.log('[Onboarding Step 2->3] Moving to step 3, current wpm:', wpm);
              setCurrentStep(3);
              step2ScrubStartTimeRef.current = null;
              setStep2ScrubDuration(0);
            }
          }
        }, 100);
      } else if (status !== "scrubbing" && step2ScrubStartTimeRef.current !== null) {
        // User exited scrubbing before completing step - reset
        step2ScrubStartTimeRef.current = null;
        setStep2ScrubDuration(0);
        if (step2ScrubCheckIntervalRef.current) {
          clearInterval(step2ScrubCheckIntervalRef.current);
          step2ScrubCheckIntervalRef.current = null;
        }
      }
    }

    return () => {
      if (step2ScrubCheckIntervalRef.current) {
        clearInterval(step2ScrubCheckIntervalRef.current);
        step2ScrubCheckIntervalRef.current = null;
      }
    };
  }, [currentStep, status]);

  // Step 3: Monitor WPM adjustment
  useEffect(() => {
    // Debug: Log state when on step 3
    if (currentStep === 3) {
      console.log('[Onboarding Step 3 Debug]', {
        currentStep,
        isSettingsOpen,
        hasAdjustedWpm,
        initialWpm,
        currentWpm: wpm,
        wpmDiff: Math.abs(wpm - initialWpm),
        conditionMet: currentStep === 3 && isSettingsOpen && !hasAdjustedWpm && initialWpm > 0,
      });
    }
    
    // Only check if we're on step 3, settings are open, haven't adjusted yet, and have a baseline
    if (currentStep === 3 && isSettingsOpen && !hasAdjustedWpm && initialWpm > 0) {
      // Check if WPM changed from baseline
      const wpmDiff = Math.abs(wpm - initialWpm);
      const wpmChanged = wpmDiff > 0.5;
      
      console.log('[Onboarding Step 3] Checking WPM change:', {
        initialWpm,
        currentWpm: wpm,
        wpmDiff,
        wpmChanged,
      });
      
      if (wpmChanged) {
        console.log('[Onboarding Step 3] WPM changed! Setting hasAdjustedWpm and scheduling completion...');
        setHasAdjustedWpm(true);
        
        // Clear any existing timeout
        if (step3CompleteTimeoutRef.current) {
          clearTimeout(step3CompleteTimeoutRef.current);
        }
        
        // Wait a moment then complete to give user feedback
        step3CompleteTimeoutRef.current = setTimeout(() => {
          console.log('[Onboarding Step 3] Calling handleComplete');
          handleComplete();
          step3CompleteTimeoutRef.current = null;
        }, 1000);
      }
    }
  }, [currentStep, isSettingsOpen, wpm, initialWpm, hasAdjustedWpm, handleComplete]);

  const handleSkip = () => {
    // Clean up sample text if it was loaded
    if (hasLoadedSampleText && text.raw === SAMPLE_TEXT) {
      setText({
        raw: "",
        tokens: [],
        sentenceStarts: [],
        punctuation: [],
        lineMap: [],
      });
    }
    setOnboardingCompleted(true);
    onComplete();
  };

  // Don't render if no text loaded yet
  if (text.tokens.length === 0) {
    return null;
  }

  const stepInfo = STEP_DESCRIPTIONS[currentStep as keyof typeof STEP_DESCRIPTIONS];
  if (!stepInfo) {
    return null;
  }

  // Calculate spotlight position based on target
  const getSpotlightStyle = () => {
    if (currentStep === 1 || currentStep === 2) {
      // Highlight thumb zone (bottom 35% of screen)
      return {
        position: "fixed" as const,
        bottom: 0,
        left: 0,
        right: 0,
        height: "35vh",
        pointerEvents: "none" as const,
      };
    } else if (currentStep === 3) {
      // When settings are open, highlight the WPM section
      if (isSettingsOpen && wpmSectionRect) {
        return {
          position: "fixed" as const,
          top: `${wpmSectionRect.top - 8}px`,
          left: `${wpmSectionRect.left - 8}px`,
          width: `${wpmSectionRect.width + 16}px`,
          height: `${wpmSectionRect.height + 16}px`,
          pointerEvents: "none" as const,
        };
      }
      // Otherwise highlight settings button (top-right)
      return {
        position: "fixed" as const,
        top: "1rem",
        right: "1rem",
        width: "2.5rem",
        height: "2.5rem",
        pointerEvents: "none" as const,
      };
    }
    return {};
  };

  const spotlightStyle = getSpotlightStyle();

  return (
    <div className="fixed inset-0 z-50 pointer-events-none" data-testid="onboarding">
      {/* Dark overlay with cutout for spotlight */}
      <div className="absolute inset-0 bg-black/80" />
      
      {/* Spotlight highlight */}
      {currentStep !== "complete" && (
        <div
          className="absolute bg-white/20 rounded-lg border-2 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.5)] transition-all duration-300"
          style={spotlightStyle}
        />
      )}

      {/* Step indicator and instructions */}
      <div
        className={`transition-all duration-150 ease-out ${
          isCollapsed
            ? "fixed top-4 left-1/2 -translate-x-1/2 p-0"
            : "absolute left-0 right-0 p-6 pointer-events-none"
        }`}
        style={
          !isCollapsed
            ? {
                bottom: `calc(${thumbZonePct}% + 1rem)`, // Position above thumb zone with 1rem padding
              }
            : undefined
        }
      >
        <div
          className={`bg-gray-900 rounded-lg border border-gray-800 transition-all duration-150 ease-out ${
            isCollapsed
              ? "max-w-[300px] px-3 py-2 pointer-events-auto"
              : "p-6 max-w-md mx-auto pointer-events-none"
          }`}
        >
          {isCollapsed ? (
            // Collapsed: Compact toast layout
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                {currentStep === 1 && status === "playing" && playStartTime !== null ? (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-800 rounded-full h-1.5 min-w-[60px]">
                      <div
                        className="bg-red-600 h-1.5 rounded-full transition-all duration-100"
                        style={{ width: `${Math.min((step1PlayDurationRef.current / 2000) * 100, 100)}%` }}
                      />
                    </div>
                    <span className="text-gray-300 text-xs whitespace-nowrap">
                      {Math.min(Math.round(step1PlayDurationRef.current / 1000), 2)}s / 2s
                    </span>
                  </div>
                ) : currentStep === 2 && status === "scrubbing" && step2ScrubStartTimeRef.current !== null ? (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-800 rounded-full h-1.5 min-w-[60px]">
                      <div
                        className="bg-red-600 h-1.5 rounded-full transition-all duration-100"
                        style={{ width: `${Math.min((step2ScrubDuration / 1500) * 100, 100)}%` }}
                      />
                    </div>
                    <span className="text-gray-300 text-xs whitespace-nowrap">
                      {Math.min(step2ScrubDuration / 1000, 1.5).toFixed(1)}s / 1.5s
                    </span>
                  </div>
                ) : currentStep === 2 ? (
                  <p className="text-gray-300 text-sm truncate">Drag left/right to scrub</p>
                ) : currentStep === 3 ? (
                  <p className="text-gray-300 text-sm truncate">Adjust WPM slider</p>
                ) : null}
              </div>
              <button
                onClick={handleSkip}
                className="text-gray-400 hover:text-gray-300 text-sm transition-colors whitespace-nowrap pointer-events-auto"
              >
                Skip
              </button>
            </div>
          ) : (
            // Expanded: Full card layout
            <>
              {/* Step indicator */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex gap-2">
                  {[1, 2, 3].map((step) => (
                    <div
                      key={step}
                      className={`h-2 rounded-full transition-all ${
                        step === currentStep
                          ? "bg-red-600 w-8"
                          : typeof currentStep === "number" && step < currentStep
                          ? "bg-green-600 w-2"
                          : "bg-gray-700 w-2"
                      }`}
                    />
                  ))}
                </div>
                <button
                  onClick={handleSkip}
                  className="text-gray-400 hover:text-gray-300 text-sm transition-colors pointer-events-auto"
                >
                  Skip
                </button>
              </div>

              {/* Step content */}
              <div className="mb-4">
                <h2 className="text-xl font-bold text-white mb-2">
                  {stepInfo.title}
                </h2>
                <p className="text-gray-300 text-sm">
                  {stepInfo.description}
                </p>
                
                {/* Step 1 progress indicator */}
                {currentStep === 1 && status === "playing" && playStartTime !== null && (
                  <div className="mt-4">
                    <div className="w-full bg-gray-800 rounded-full h-2">
                      <div
                        className="bg-red-600 h-2 rounded-full transition-all duration-100"
                        style={{ width: `${Math.min((step1PlayDurationRef.current / 2000) * 100, 100)}%` }}
                      />
                    </div>
                    <p className="text-gray-400 text-xs mt-2 text-center">
                      {Math.min(Math.round(step1PlayDurationRef.current / 1000), 2)}s / 2s
                    </p>
                  </div>
                )}
                
                {/* Step 2 progress indicator */}
                {currentStep === 2 && status === "scrubbing" && step2ScrubStartTimeRef.current !== null && (
                  <div className="mt-4">
                    <div className="w-full bg-gray-800 rounded-full h-2">
                      <div
                        className="bg-red-600 h-2 rounded-full transition-all duration-100"
                        style={{ width: `${Math.min((step2ScrubDuration / 1500) * 100, 100)}%` }}
                      />
                    </div>
                    <p className="text-gray-400 text-xs mt-2 text-center">
                      {Math.min(step2ScrubDuration / 1000, 1.5).toFixed(1)}s / 1.5s
                    </p>
                  </div>
                )}
              </div>

              {/* Navigation */}
              <div className="flex gap-3">
                {typeof currentStep === "number" && currentStep > 1 && (
                  <button
                    onClick={() => {
                      const prevStep = (currentStep - 1) as OnboardingStep;
                      setCurrentStep(prevStep);
                      setPlayStartTime(null);
                      step1PlayDurationRef.current = 0;
                      setHasAdjustedWpm(false);
                    }}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                  >
                    Previous
                  </button>
                )}
                <div className="flex-1" />
                {currentStep === 3 && hasAdjustedWpm && (
                  <button
                    onClick={handleComplete}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                  >
                    Complete
                  </button>
                )}
              </div>
            </>
          )}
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
