/**
 * Application constants and default values
 */

// WPM (Words Per Minute) settings
export const DEFAULT_WPM = 300;
export const MIN_WPM = 100;
export const MAX_WPM = 1000;
export const WPM_STEP = 10;

// Thumb zone settings
export const DEFAULT_THUMB_ZONE_PCT = 35;
export const MIN_THUMB_ZONE_PCT = 25;
export const MAX_THUMB_ZONE_PCT = 45;

// Context peek settings
export const DEFAULT_CONTEXT_LINES = 5;
export const MIN_CONTEXT_LINES = 3;
export const MAX_CONTEXT_LINES = 10;

// Gesture thresholds (in milliseconds)
export const HOLD_THRESHOLD_MS = 160; // 140-180ms range, using middle value
export const DRAG_THRESHOLD_PX = 12; // Horizontal drag threshold for scrub activation

// Punctuation pause multipliers
export const PUNCTUATION_MULTIPLIERS = {
  comma: 1.4, // +30-50% -> using 40% average
  sentence: 1.75, // +60-90% -> using 75% average
  paragraph: 2.0, // +80-120% -> using 100% average
} as const;

// Haptic patterns (duration in milliseconds)
export const HAPTIC_PATTERNS = {
  light: 15, // 10-20ms -> using 15ms
  medium: 35, // 30-40ms -> using 35ms
  crunchy: [12, 8, 12], // Short double pulse
} as const;

// Storage keys
export const STORAGE_KEYS = {
  preferences: "speed-reading-preferences",
  stats: "speed-reading-stats",
  textHistory: "speed-reading-text-history",
  bookmarks: "speed-reading-bookmarks",
  readingPositions: "speed-reading-positions",
  onboardingCompleted: "speed-reading-onboarding-completed",
  calibration: "speed-reading-calibration",
  lastActiveTextId: "speed-reading-last-active-text-id",
} as const;

// Chunk size options
export const CHUNK_SIZES = ["word", "sentence"] as const;
export type ChunkSize = (typeof CHUNK_SIZES)[number];

// Haptics options
export const HAPTICS_OPTIONS = ["off", "light", "crunchy"] as const;
export type HapticsOption = (typeof HAPTICS_OPTIONS)[number];

// Scrub sensitivity options
export const SCRUB_SENSITIVITY_OPTIONS = ["low", "medium", "high"] as const;
export type ScrubSensitivity = (typeof SCRUB_SENSITIVITY_OPTIONS)[number];

// Playback status
export const PLAYBACK_STATUS = ["idle", "playing", "scrubbing"] as const;
export type PlaybackStatus = (typeof PLAYBACK_STATUS)[number];
