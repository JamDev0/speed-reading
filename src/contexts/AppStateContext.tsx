/**
 * React Context for app state management
 * Implements state shape per spec section 8 with localStorage persistence
 */

"use client";

import React, { createContext, useContext, useEffect, useReducer, useCallback } from "react";
import {
  getPreferences,
  savePreferences,
  getStats,
  saveStats,
  type Preferences,
  type Stats,
} from "@/lib/storage";
import {
  DEFAULT_WPM,
  type PlaybackStatus,
  type ChunkSize,
} from "@/lib/constants";

// State shape matching spec section 8
export interface PlaybackState {
  status: PlaybackStatus;
  wpm: number;
  chunkSize: ChunkSize;
  punctuationPauseEnabled: boolean;
}

export interface PositionState {
  wordIndex: number;
  sentenceIndex: number;
  history: number[]; // stack for jump-back
}

export interface TextState {
  id: string | null; // Text ID from history (null if not in history)
  raw: string;
  tokens: string[];
  sentenceStarts: number[];
  punctuation: string[]; // Punctuation after each token (empty string if none)
  lineMap: string[]; // precomputed lines for context
}

export interface AppState {
  playback: PlaybackState;
  position: PositionState;
  text: TextState;
  prefs: Preferences;
  stats: Stats;
}

// Action types for state updates
type PlaybackAction =
  | { type: "SET_STATUS"; status: PlaybackStatus }
  | { type: "SET_WPM"; wpm: number }
  | { type: "SET_CHUNK_SIZE"; chunkSize: ChunkSize }
  | { type: "SET_PUNCTUATION_PAUSE"; enabled: boolean }
  | { type: "UPDATE_PLAYBACK"; updates: Partial<PlaybackState> };

type PositionAction =
  | { type: "SET_WORD_INDEX"; wordIndex: number }
  | { type: "SET_SENTENCE_INDEX"; sentenceIndex: number }
  | { type: "PUSH_HISTORY"; wordIndex: number }
  | { type: "POP_HISTORY" }
  | { type: "RESET_POSITION" }
  | { type: "UPDATE_POSITION"; updates: Partial<PositionState> };

type TextAction =
  | { type: "SET_TEXT"; text: TextState }
  | { type: "CLEAR_TEXT" }
  | { type: "UPDATE_TEXT"; updates: Partial<TextState> };

type PrefsAction = { type: "UPDATE_PREFS"; prefs: Partial<Preferences> };

type StatsAction =
  | { type: "UPDATE_STATS"; stats: Partial<Stats> }
  | { type: "RESET_STATS" };

type AppAction =
  | PlaybackAction
  | PositionAction
  | TextAction
  | PrefsAction
  | StatsAction;

// Initial state
const initialState: AppState = {
  playback: {
    status: "idle",
    wpm: DEFAULT_WPM,
    chunkSize: "word",
    punctuationPauseEnabled: true,
  },
  position: {
    wordIndex: 0,
    sentenceIndex: 0,
    history: [],
  },
  text: {
    id: null,
    raw: "",
    tokens: [],
    sentenceStarts: [],
    punctuation: [],
    lineMap: [],
  },
  prefs: {
    haptics: "off",
    thumbZonePct: 35,
    contextLines: 5,
    scrubSensitivity: "medium",
    wpm: DEFAULT_WPM,
    chunkSize: "word",
    punctuationPauseEnabled: true,
  },
  stats: {
    timeMs: 0,
    wordsRead: 0,
    avgWpm: 0,
  },
};

// Reducer function
function appStateReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    // Playback actions
    case "SET_STATUS":
      return {
        ...state,
        playback: { ...state.playback, status: action.status },
      };
    case "SET_WPM":
      return {
        ...state,
        playback: { ...state.playback, wpm: action.wpm },
        prefs: { ...state.prefs, wpm: action.wpm },
      };
    case "SET_CHUNK_SIZE":
      return {
        ...state,
        playback: { ...state.playback, chunkSize: action.chunkSize },
        prefs: { ...state.prefs, chunkSize: action.chunkSize },
      };
    case "SET_PUNCTUATION_PAUSE":
      return {
        ...state,
        playback: {
          ...state.playback,
          punctuationPauseEnabled: action.enabled,
        },
        prefs: { ...state.prefs, punctuationPauseEnabled: action.enabled },
      };
    case "UPDATE_PLAYBACK":
      return {
        ...state,
        playback: { ...state.playback, ...action.updates },
      };

    // Position actions
    case "SET_WORD_INDEX":
      return {
        ...state,
        position: { ...state.position, wordIndex: action.wordIndex },
      };
    case "SET_SENTENCE_INDEX":
      return {
        ...state,
        position: { ...state.position, sentenceIndex: action.sentenceIndex },
      };
    case "PUSH_HISTORY":
      return {
        ...state,
        position: {
          ...state.position,
          history: [...state.position.history, action.wordIndex],
        },
      };
    case "POP_HISTORY": {
      const newHistory = [...state.position.history];
      const lastIndex = newHistory.pop();
      return {
        ...state,
        position: {
          ...state.position,
          history: newHistory,
          wordIndex: lastIndex !== undefined ? lastIndex : state.position.wordIndex,
        },
      };
    }
    case "RESET_POSITION":
      return {
        ...state,
        position: {
          wordIndex: 0,
          sentenceIndex: 0,
          history: [],
        },
      };
    case "UPDATE_POSITION":
      return {
        ...state,
        position: { ...state.position, ...action.updates },
      };

    // Text actions
    case "SET_TEXT":
      return {
        ...state,
        text: action.text,
        position: {
          wordIndex: 0,
          sentenceIndex: 0,
          history: [],
        },
      };
      case "CLEAR_TEXT":
      return {
        ...state,
        text: {
          id: null,
          raw: "",
          tokens: [],
          sentenceStarts: [],
          punctuation: [],
          lineMap: [],
        },
        position: {
          wordIndex: 0,
          sentenceIndex: 0,
          history: [],
        },
      };
    case "UPDATE_TEXT":
      return {
        ...state,
        text: { ...state.text, ...action.updates },
      };

    // Preferences actions
    case "UPDATE_PREFS": {
      const updatedPrefs = { ...state.prefs, ...action.prefs };
      // Sync playback state with prefs when relevant
      const updatedPlayback = { ...state.playback };
      if (action.prefs.wpm !== undefined) {
        updatedPlayback.wpm = action.prefs.wpm;
      }
      if (action.prefs.chunkSize !== undefined) {
        updatedPlayback.chunkSize = action.prefs.chunkSize;
      }
      if (action.prefs.punctuationPauseEnabled !== undefined) {
        updatedPlayback.punctuationPauseEnabled =
          action.prefs.punctuationPauseEnabled;
      }
      return {
        ...state,
        prefs: updatedPrefs,
        playback: updatedPlayback,
      };
    }

    // Stats actions
    case "UPDATE_STATS":
      return {
        ...state,
        stats: { ...state.stats, ...action.stats },
      };
    case "RESET_STATS":
      return {
        ...state,
        stats: {
          timeMs: 0,
          wordsRead: 0,
          avgWpm: 0,
        },
      };

    default:
      return state;
  }
}

// Context type
interface AppStateContextType {
  state: AppState;
  // Playback actions
  setStatus: (status: PlaybackStatus) => void;
  setWpm: (wpm: number) => void;
  setChunkSize: (chunkSize: ChunkSize) => void;
  setPunctuationPause: (enabled: boolean) => void;
  updatePlayback: (updates: Partial<PlaybackState>) => void;
  // Position actions
  setWordIndex: (wordIndex: number) => void;
  setSentenceIndex: (sentenceIndex: number) => void;
  pushHistory: (wordIndex: number) => void;
  popHistory: () => void;
  resetPosition: () => void;
  updatePosition: (updates: Partial<PositionState>) => void;
  // Text actions
  setText: (text: TextState) => void;
  clearText: () => void;
  updateText: (updates: Partial<TextState>) => void;
  // Preferences actions
  updatePrefs: (prefs: Partial<Preferences>) => void;
  // Stats actions
  updateStats: (stats: Partial<Stats>) => void;
  resetStats: () => void;
}

const AppStateContext = createContext<AppStateContextType | undefined>(
  undefined
);

// Provider component
export function AppStateProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, dispatch] = useReducer(appStateReducer, initialState);
  const [isInitialized, setIsInitialized] = React.useState(false);

  // Initialize state from localStorage on mount
  useEffect(() => {
    if (isInitialized) return;

    try {
      const storedPrefs = getPreferences();
      const storedStats = getStats();

      // Initialize preferences
      dispatch({
        type: "UPDATE_PREFS",
        prefs: storedPrefs,
      });

      // Initialize stats
      dispatch({
        type: "UPDATE_STATS",
        stats: storedStats,
      });

      setIsInitialized(true);
    } catch (error) {
      console.warn("Failed to initialize state from localStorage:", error);
      setIsInitialized(true);
    }
  }, [isInitialized]);

  // Persist preferences to localStorage when they change
  useEffect(() => {
    if (!isInitialized) return;
    savePreferences(state.prefs);
  }, [state.prefs, isInitialized]);

  // Persist stats to localStorage when they change
  useEffect(() => {
    if (!isInitialized) return;
    saveStats(state.stats);
  }, [state.stats, isInitialized]);

  // Action creators
  const setStatus = useCallback((status: PlaybackStatus) => {
    dispatch({ type: "SET_STATUS", status });
  }, []);

  const setWpm = useCallback((wpm: number) => {
    dispatch({ type: "SET_WPM", wpm });
  }, []);

  const setChunkSize = useCallback((chunkSize: ChunkSize) => {
    dispatch({ type: "SET_CHUNK_SIZE", chunkSize });
  }, []);

  const setPunctuationPause = useCallback((enabled: boolean) => {
    dispatch({ type: "SET_PUNCTUATION_PAUSE", enabled });
  }, []);

  const updatePlayback = useCallback((updates: Partial<PlaybackState>) => {
    dispatch({ type: "UPDATE_PLAYBACK", updates });
  }, []);

  const setWordIndex = useCallback((wordIndex: number) => {
    dispatch({ type: "SET_WORD_INDEX", wordIndex });
  }, []);

  const setSentenceIndex = useCallback((sentenceIndex: number) => {
    dispatch({ type: "SET_SENTENCE_INDEX", sentenceIndex });
  }, []);

  const pushHistory = useCallback((wordIndex: number) => {
    dispatch({ type: "PUSH_HISTORY", wordIndex });
  }, []);

  const popHistory = useCallback(() => {
    dispatch({ type: "POP_HISTORY" });
  }, []);

  const resetPosition = useCallback(() => {
    dispatch({ type: "RESET_POSITION" });
  }, []);

  const updatePosition = useCallback((updates: Partial<PositionState>) => {
    dispatch({ type: "UPDATE_POSITION", updates });
  }, []);

  const setText = useCallback((text: TextState) => {
    dispatch({ type: "SET_TEXT", text });
  }, []);

  const clearText = useCallback(() => {
    dispatch({ type: "CLEAR_TEXT" });
  }, []);

  const updateText = useCallback((updates: Partial<TextState>) => {
    dispatch({ type: "UPDATE_TEXT", updates });
  }, []);

  const updatePrefs = useCallback((prefs: Partial<Preferences>) => {
    dispatch({ type: "UPDATE_PREFS", prefs });
  }, []);

  const updateStats = useCallback((stats: Partial<Stats>) => {
    dispatch({ type: "UPDATE_STATS", stats });
  }, []);

  const resetStats = useCallback(() => {
    dispatch({ type: "RESET_STATS" });
  }, []);

  const value: AppStateContextType = {
    state,
    setStatus,
    setWpm,
    setChunkSize,
    setPunctuationPause,
    updatePlayback,
    setWordIndex,
    setSentenceIndex,
    pushHistory,
    popHistory,
    resetPosition,
    updatePosition,
    setText,
    clearText,
    updateText,
    updatePrefs,
    updateStats,
    resetStats,
  };

  return (
    <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
  );
}

// Hook to use the context
export function useAppState(): AppStateContextType {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
}
