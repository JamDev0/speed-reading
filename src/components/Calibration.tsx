/**
 * Calibration Component (Comprehension-Based)
 * Two-stage calibration flow that determines comfortable WPM using comprehension tests
 * 
 * Features:
 * - Stage 1: Read passage at baseline WPM, answer 4 questions, adjust WPM by +/-10%
 * - Stage 2: Retest at adjusted WPM, confirm or adjust once more
 * - Uses "Origins of Reading" passage and question sets
 * - Persists calibration results and updates preferred WPM
 * - Skippable at any time
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import { useWorker } from "@/hooks/useWorker";
import { computeLineMap } from "@/lib/text";
import { setCalibration, getCalibration, isOnboardingCompleted, type Calibration } from "@/lib/storage";
import { DEFAULT_WPM, MIN_WPM, MAX_WPM } from "@/lib/constants";

interface CalibrationProps {
  onComplete: () => void;
}

type CalibrationStage = "reading" | "questions" | "results" | "complete";

// Calibration passage from spec
const CALIBRATION_PASSAGE = {
  title: "How Reading Began",
  text: `Reading did not arrive as a single invention. It grew from the older need to count, record, and remember. Long before alphabetic letters, people pressed marks into clay or tied knots into cords to track grain, trade, and time. Those marks were not sentences, but they created a habit: signs could stand in for things and ideas.

In early cities, temple scribes began to draw pictures for common objects. A picture of a fish meant a fish, a picture of a jar meant a jar. Over time, the pictures simplified. The shapes became quicker to write and easier to repeat. When those symbols were used for their sounds instead of their pictures, true reading began to form.

The alphabet was a powerful shortcut. It broke language into a small set of repeatable sounds, which meant anyone could learn to read without memorizing thousands of symbols. This made literacy portable. Messages could travel, laws could be copied, and stories could outlive the storyteller.

Reading still changes how humans think. It trains attention, memory, and the ability to imagine the mind of another person. That is why reading is not only a tool for information, but also a technology for empathy.`,
};

// Questions from spec
const QUESTIONS = {
  stage1: [
    {
      id: "q1",
      question: "What did early people use marks or knots for?",
      options: [
        "Decorating clothing",
        "Tracking grain, trade, and time",
        "Mapping the stars",
        "Recording songs",
      ],
      correct: 1, // B
    },
    {
      id: "q2",
      question: "What changed when symbols began to represent sounds?",
      options: [
        "Reading began to form",
        "Writing became slower",
        "Pictures became more detailed",
        "Knots replaced clay",
      ],
      correct: 0, // A
    },
    {
      id: "q3",
      question: "Why was the alphabet a powerful shortcut?",
      options: [
        "It used pictures for every word",
        "It required thousands of symbols",
        "It reduced language to repeatable sounds",
        "It eliminated the need for memory",
      ],
      correct: 2, // C
    },
    {
      id: "q4",
      question: "What does reading train besides attention?",
      options: [
        "Strength and speed",
        "Memory and empathy",
        "Vision and hearing",
        "Painting and drawing",
      ],
      correct: 1, // B
    },
  ],
  stage2: [
    {
      id: "q5",
      question: "What came before alphabetic letters?",
      options: [
        "Printed books",
        "Clay marks and knotted cords",
        "Digital text",
        "Spoken poetry",
      ],
      correct: 1, // B
    },
    {
      id: "q6",
      question: "Why did simplified symbols help reading evolve?",
      options: [
        "They were easier to write and repeat",
        "They were more artistic",
        "They were larger",
        "They were louder",
      ],
      correct: 0, // A
    },
    {
      id: "q7",
      question: "What did literacy make portable?",
      options: [
        "Food and water",
        "Buildings and roads",
        "Messages, laws, and stories",
        "Coins and tools",
      ],
      correct: 2, // C
    },
    {
      id: "q8",
      question: "What is reading described as beyond information?",
      options: [
        "A sport",
        "A technology for empathy",
        "A puzzle",
        "A game",
      ],
      correct: 1, // B
    },
  ],
};

/**
 * Calculate WPM adjustment based on accuracy
 */
function calculateWpmAdjustment(currentWpm: number, accuracy: number): number {
  let adjustedWpm = currentWpm;
  
  if (accuracy >= 0.8) {
    // >= 80%: increase by 10%
    adjustedWpm = currentWpm * 1.1;
  } else if (accuracy < 0.6) {
    // < 60%: decrease by 10%
    adjustedWpm = currentWpm * 0.9;
  }
  // 60-79%: keep unchanged
  
  // Clamp to valid range
  return Math.max(MIN_WPM, Math.min(MAX_WPM, Math.round(adjustedWpm)));
}

/**
 * Calculate accuracy from answers
 */
function calculateAccuracy(answers: number[], correctAnswers: number[]): number {
  if (answers.length !== correctAnswers.length) {
    return 0;
  }
  const correct = answers.filter((ans, idx) => ans === correctAnswers[idx]).length;
  return correct / answers.length;
}

export function Calibration({ onComplete }: CalibrationProps) {
  const { state, setText, setWpm, setWordIndex } = useAppState();
  const { playback, text, position } = state;
  const { status, wpm } = playback;
  const { tokenize, result, isLoading } = useWorker();
  
  const [stage, setStage] = useState<1 | 2>(1);
  const [calibrationStage, setCalibrationStage] = useState<CalibrationStage>("reading");
  const [baselineWpm, setBaselineWpm] = useState<number>(wpm);
  const [stage1Answers, setStage1Answers] = useState<number[]>([]);
  const [stage2Answers, setStage2Answers] = useState<number[]>([]);
  const [stage1Wpm, setStage1Wpm] = useState<number>(wpm);
  const [stage2Wpm, setStage2Wpm] = useState<number>(wpm);
  const [hasLoadedPassage, setHasLoadedPassage] = useState(false);
  
  // Load calibration passage on mount
  useEffect(() => {
    if (!hasLoadedPassage && !isLoading && text.tokens.length === 0) {
      tokenize(CALIBRATION_PASSAGE.text);
      setHasLoadedPassage(true);
      setBaselineWpm(wpm);
      setStage1Wpm(wpm);
    }
  }, [hasLoadedPassage, isLoading, text.tokens.length, tokenize, wpm]);
  
  // Handle tokenization result
  useEffect(() => {
    if (result && hasLoadedPassage && text.tokens.length === 0) {
      const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 375;
      const lineMap = computeLineMap(result.tokens, viewportWidth);
      
      setText({
        id: null, // Calibration text is not in history
        raw: CALIBRATION_PASSAGE.text,
        tokens: result.tokens,
        sentenceStarts: result.sentenceStarts,
        punctuation: result.punctuation,
        lineMap,
      });
      
      // Reset position to start
      setWordIndex(0);
    }
  }, [result, hasLoadedPassage, text.tokens.length, setText, setWordIndex]);
  
  // Check if passage is complete (user reached the end)
  useEffect(() => {
    if (
      calibrationStage === "reading" &&
      text.tokens.length > 0 &&
      position.wordIndex >= text.tokens.length - 1
    ) {
      // Passage complete, enable questions
      setCalibrationStage("questions");
    }
  }, [calibrationStage, text.tokens.length, position.wordIndex]);
  
  // Handle stage 1 completion
  const handleStage1Complete = useCallback(() => {
    const correctAnswers = QUESTIONS.stage1.map((q) => q.correct);
    const accuracy = calculateAccuracy(stage1Answers, correctAnswers);
    const adjustedWpm = calculateWpmAdjustment(stage1Wpm, accuracy);
    
    // Update WPM for stage 2
    setStage2Wpm(adjustedWpm);
    setWpm(adjustedWpm);
    
    // Move to stage 2 reading
    setStage(2);
    setCalibrationStage("reading");
    setWordIndex(0);
  }, [stage1Answers, stage1Wpm, setWpm, setWordIndex]);
  
  // Handle stage 2 completion
  const handleStage2Complete = useCallback(() => {
    const correctAnswers = QUESTIONS.stage2.map((q) => q.correct);
    const accuracy = calculateAccuracy(stage2Answers, correctAnswers);
    
    let finalWpm = stage2Wpm;
    
    if (accuracy >= 0.8) {
      // >= 80%: accept adjusted WPM
      finalWpm = stage2Wpm;
    } else {
      // < 80%: apply same adjustment once more
      finalWpm = calculateWpmAdjustment(stage2Wpm, accuracy);
    }
    
    // Persist calibration results
    const calibration: Calibration = {
      baselineWpm,
      stage1Accuracy: calculateAccuracy(
        stage1Answers,
        QUESTIONS.stage1.map((q) => q.correct)
      ),
      stage2Accuracy: accuracy,
      finalWpm,
      completedAt: Date.now(),
      passageId: "origins-of-reading-v1",
      questionSetVersion: "v1",
      skipped: false,
    };
    
    setCalibration(calibration);
    
    // Update preferred WPM
    setWpm(finalWpm);
    
    // Show results
    setCalibrationStage("results");
  }, [
    stage2Answers,
    stage2Wpm,
    baselineWpm,
    stage1Answers,
    setWpm,
  ]);
  
  // Handle skip
  const handleSkip = useCallback(() => {
    const calibration: Calibration = {
      baselineWpm,
      stage1Accuracy: stage === 1 ? 0 : calculateAccuracy(
        stage1Answers,
        QUESTIONS.stage1.map((q) => q.correct)
      ),
      stage2Accuracy: stage === 1 ? null : calculateAccuracy(
        stage2Answers,
        QUESTIONS.stage2.map((q) => q.correct)
      ),
      finalWpm: wpm, // Keep current WPM
      completedAt: Date.now(),
      passageId: "origins-of-reading-v1",
      questionSetVersion: "v1",
      skipped: true,
    };
    
    setCalibration(calibration);
    onComplete();
  }, [baselineWpm, stage, stage1Answers, stage2Answers, wpm, onComplete]);
  
  // Handle answer selection
  const handleAnswerSelect = (questionIndex: number, answerIndex: number) => {
    if (stage === 1) {
      const newAnswers = [...stage1Answers];
      newAnswers[questionIndex] = answerIndex;
      setStage1Answers(newAnswers);
    } else {
      const newAnswers = [...stage2Answers];
      newAnswers[questionIndex] = answerIndex;
      setStage2Answers(newAnswers);
    }
  };
  
  // Check if all questions answered
  const allQuestionsAnswered =
    stage === 1
      ? stage1Answers.length === QUESTIONS.stage1.length &&
        stage1Answers.every((ans) => ans !== undefined)
      : stage2Answers.length === QUESTIONS.stage2.length &&
        stage2Answers.every((ans) => ans !== undefined);
  
  // Don't render until passage is loaded
  if (text.tokens.length === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center">
        <div className="text-white text-center">
          <p className="text-lg mb-2">Loading calibration passage...</p>
        </div>
      </div>
    );
  }
  
  const currentQuestions = stage === 1 ? QUESTIONS.stage1 : QUESTIONS.stage2;
  const currentAnswers = stage === 1 ? stage1Answers : stage2Answers;
  const currentWpm = stage === 1 ? stage1Wpm : stage2Wpm;
  
  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col" data-testid="calibration">
      {/* Header */}
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">{CALIBRATION_PASSAGE.title}</h2>
            <p className="text-sm text-gray-400">
              Stage {stage} / 2 • {calibrationStage === "reading" ? "Reading" : calibrationStage === "questions" ? "Questions" : "Results"}
            </p>
          </div>
          <button
            onClick={handleSkip}
            className="px-4 py-2 text-gray-400 hover:text-gray-300 text-sm transition-colors"
          >
            Skip
          </button>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {calibrationStage === "reading" && (
          <div className="p-4">
            <div className="max-w-2xl mx-auto">
              <div className="mb-4 p-4 bg-gray-900 rounded-lg border border-gray-800">
                <p className="text-gray-300 text-sm mb-2">
                  Read the passage using press-and-hold to play. You must read to the end to unlock the questions.
                </p>
                <p className="text-gray-400 text-xs">
                  Current WPM: {currentWpm} • Progress: {Math.round((position.wordIndex / text.tokens.length) * 100)}%
                </p>
              </div>
              
              {/* Reading area - uses main reader display */}
              <div className="min-h-[400px] flex items-center justify-center">
                <div className="text-center">
                  <p className="text-gray-400 text-sm mb-4">
                    Use the reader below to read the passage
                  </p>
                  <p className="text-gray-500 text-xs">
                    Press and hold in the thumb zone to play
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {calibrationStage === "questions" && (
          <div className="p-4">
            <div className="max-w-2xl mx-auto">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-2">
                  Stage {stage} Questions
                </h3>
                <p className="text-gray-400 text-sm">
                  Answer all {currentQuestions.length} questions to continue.
                </p>
              </div>
              
              <div className="space-y-6">
                {currentQuestions.map((question, qIdx) => (
                  <div
                    key={question.id}
                    className="p-4 bg-gray-900 rounded-lg border border-gray-800"
                  >
                    <p className="text-white font-medium mb-3">
                      {qIdx + 1}. {question.question}
                    </p>
                    <div className="space-y-2">
                      {question.options.map((option, optIdx) => {
                        const optionLabel = String.fromCharCode(65 + optIdx); // A, B, C, D
                        const isSelected = currentAnswers[qIdx] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            onClick={() => handleAnswerSelect(qIdx, optIdx)}
                            className={`w-full text-left p-3 rounded transition-colors ${
                              isSelected
                                ? "bg-red-600 text-white"
                                : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                            }`}
                          >
                            <span className="font-medium">{optionLabel}.</span> {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 flex justify-end">
                <button
                  onClick={stage === 1 ? handleStage1Complete : handleStage2Complete}
                  disabled={!allQuestionsAnswered}
                  className={`px-6 py-3 rounded transition-colors ${
                    allQuestionsAnswered
                      ? "bg-red-600 hover:bg-red-700 text-white"
                      : "bg-gray-800 text-gray-500 cursor-not-allowed"
                  }`}
                >
                  {stage === 1 ? "Continue to Stage 2" : "Complete Calibration"}
                </button>
              </div>
            </div>
          </div>
        )}
        
        {calibrationStage === "results" && (
          <div className="p-4">
            <div className="max-w-2xl mx-auto">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-2">
                  Calibration Complete
                </h3>
                <p className="text-gray-400 text-sm">
                  Your reading speed has been calibrated based on your comprehension.
                </p>
              </div>
              
              <div className="space-y-4 mb-6">
                <div className="p-4 bg-gray-900 rounded-lg border border-gray-800">
                  <p className="text-gray-400 text-sm mb-1">Baseline WPM</p>
                  <p className="text-white text-2xl font-bold">{baselineWpm}</p>
                </div>
                
                <div className="p-4 bg-gray-900 rounded-lg border border-gray-800">
                  <p className="text-gray-400 text-sm mb-1">Stage 1 Accuracy</p>
                  <p className="text-white text-xl">
                    {Math.round(
                      calculateAccuracy(
                        stage1Answers,
                        QUESTIONS.stage1.map((q) => q.correct)
                      ) * 100
                    )}
                    %
                  </p>
                </div>
                
                <div className="p-4 bg-gray-900 rounded-lg border border-gray-800">
                  <p className="text-gray-400 text-sm mb-1">Stage 2 Accuracy</p>
                  <p className="text-white text-xl">
                    {Math.round(
                      calculateAccuracy(
                        stage2Answers,
                        QUESTIONS.stage2.map((q) => q.correct)
                      ) * 100
                    )}
                    %
                  </p>
                </div>
                
                <div className="p-4 bg-red-900/20 rounded-lg border-2 border-red-600">
                  <p className="text-gray-400 text-sm mb-1">Recommended WPM</p>
                  <p className="text-red-400 text-3xl font-bold">
                    {getCalibration()?.finalWpm || stage2Wpm}
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end">
                <button
                  onClick={onComplete}
                  className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                >
                  Start Reading
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Hook to check if calibration should be shown
 */
export function useShouldShowCalibration(): boolean {
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    // Show calibration if onboarding is complete but calibration is not
    const onboardingComplete = isOnboardingCompleted();
    const calibration = getCalibration();
    // Show if onboarding is done but calibration hasn't been completed or skipped
    setShouldShow(onboardingComplete && calibration === null);
  }, []);

  return shouldShow;
}
