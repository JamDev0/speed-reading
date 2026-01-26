# Speed Reading WebApp (Mobile-First) — Product + Implementation Spec

This document is an agent-oriented specification for building a mobile-first
speed-reading web application. It is exhaustive, explicit, and intended to be
read and executed by AI agents. Follow the requirements precisely. When details
are not specified, make safe, minimal assumptions and document them.

---

## 1) Product Summary

Build a mobile-first web application that enables speed reading using Rapid
Serial Visual Presentation (RSVP). The core experience is a dark, minimal UI
with a centered focal word and a vertical fixation line. The app is controlled
by gestures and a thumb-centered control zone at the bottom of the screen. The
experience should minimize attention shifts while enabling quick forward/back
navigation with contextual peek lines.

The MVP focuses on a simple, high-performance reader: paste text input, RSVP
display, WPM control, gesture-based playback and scrubbing, haptics, local
stats, bookmarks, and a minimal settings panel. The app is local-first with no
tracking.

Key principles:
- RSVP to reduce eye movement and improve reading speed.
- Chunked display to reduce subvocalization and regressions.
- Gesture-first interaction with subtle UI and haptic feedback.
- Dark, minimal aesthetic matching the provided screenshot.

Non-negotiables:
- Thumb-centered UI controls (bottom band; no heavy chrome).
- Haptics should feel “crunchy” where suitable (configurable).

---

## 2) MVP Scope (Must-Have)

### Core Reader
- RSVP word display centered on the screen.
- Vertical fixation line aligned with the focal point.
- Dark theme matching screenshot (black background, subtle grid line feel).
- Display a single word (or configured chunk) at a time.
- WPM slider to control speed (simple, main control).
- Punctuation-aware timing (toggleable).
- Press-and-hold plays while pressed; release pauses (no toggle).

### Gestures & Scrubbing
- Press-and-hold in thumb zone enters scrub mode after threshold.
- Scrub mode: horizontal drag moves word-by-word based on configured WPM.
- Initial threshold prevents accidental scrubbing.
- Clear visual indicator when scrubbing begins/ends.
- Haptic feedback on entering/exiting scrub mode.

### Context Peek (During Scrub Only)
- When scrubbing, show last 5 and next 5 lines for context.
- Context disappears when user releases (not always on).
- Context line count adjustable (3–10) in settings.

### Navigation / Recovery
- “Jump back one sentence” control in thumb zone (subtle).
- Bookmarks and history list.
- Auto-save reading position per text.
- Auto-resume the last active text + position on refresh (restore from history, show a subtle "Resumed" toast).

### Input
- Paste text input in MVP.
- Maintain text history list (local).

### Settings (Minimal)
- WPM slider (primary).
- Haptics: Off / Light / Crunchy.
- Thumb zone size (default 35%, adjustable 25–45%).
- Context line count (3–10).
- Punctuation pause: on/off.
- Optional chunk size (word/sentence) slider.
- If haptics are unsupported by the browser, disable the selector and show a short inline notice.

### Stats
- Local-only stats: time read, words read, average WPM.
- Export stats: JSON + clipboard.

### Onboarding
- Interactive onboarding in the main UI (spotlight overlay on real controls).
- Skippable at any time; skipping marks onboarding complete.
- Guided actions:
  - Press-and-hold in thumb zone to play for at least 2 seconds.
  - Press-and-hold then drag to scrub (enter scrubbing state).
  - Open settings and adjust WPM.
- Subtle tips on subvocalization reduction appear in onboarding copy.
- Calibration is deferred for v1 and will be rethought; any existing implementation should be removed.

### Privacy/Monetization
- Fully local. No tracking/analytics.
- Optional donation link in settings.

---

## 3) Out of Scope (MVP)

- PDF/EPUB upload parsing (planned v1.1).
- Cloud sync or account system.
- Social features or leaderboards.
- Detailed analytics beyond basic stats.
- Desktop-first UI (mobile-first only).
- Screen-reader friendly chrome (v1.1+).
- Calibration flow (deferred; existing implementation must be undone).

---

## 4) UX and Visual Design

### Aesthetic
- Match screenshot: dark background, central word, vertical red fixation line.
- Minimal chromed UI. Keep controls subtle and thumb-zone based.
- Avoid eye travel: word remains centered, low visual noise.

### Layout
- Top ~65%: reading area.
- Bottom ~35%: thumb control band (adjustable 25–45%).
- Controls should be "implicit" (tap zones, subtle icons).

### Visual Elements
- Primary word: large, high-contrast, centered.
- Fixation line: vertical, subtle highlight.
- Fixation line must align to the center of the middle letter:
  - Word mode: middle letter of the current word (ignore leading/trailing punctuation).
  - Sentence mode: middle letter of the first word in the sentence.
- The middle letter of the target word is colored with the fixation red:
  - Word mode: current word’s middle letter.
  - Sentence mode: first word’s middle letter within the displayed sentence.
- Progress bar: minimal thin line at bottom.
- Punctuation cue: render the punctuation sign for the current word with a small circular ring around it; the ring fill indicates pause length (based on punctuation multiplier). Keep it subtle and positioned near the main word (no layout shift).
- Context peek overlay only during scrub: semi-transparent, high-contrast text.
  - Highlight the current word inside the context overlay (no main-display highlight during scrub).
  - Highlight style: red text only (no background, underline, or glow).

### Haptics
- Off/Light/Crunchy setting.
- Light: press-to-play start, release pause, jump back, forward sentence-boundary ticks during scrub.
- Medium: backward sentence-boundary ticks during scrub.
- Medium: scrub entry/exit.
- Crunchy: slightly sharper feedback on state changes.
- No “night mode suppression.”
- If vibration is unsupported, force effective behavior to "off" and explain in Settings UI.

---

## 5) Interaction Model (Detailed)

### Press-to-Play (No Toggle)
- Press-and-hold in the thumb zone starts playback after a short delay (use 160ms).
- Playback continues only while the pointer is down.
- Releasing pauses immediately.
- Quick taps do nothing (no play/pause toggle).
- Light haptic on playback start and on release pause.

### Hold-to-Scrub
- On pointer/touch down in thumb zone:
  - Start a timer for hold threshold (e.g., 140–180ms).
  - If the user drags horizontally after the hold threshold, enter scrubbing:
    - Provide haptic and visual feedback.
    - Show context peek overlay (±5 lines).
    - Pause playback if it was playing.
- Horizontal drag in scrubbing mode:
  - After initial horizontal threshold (e.g., 12px), move word-by-word.
  - Movement rate influenced by WPM and chunk size.
  - Panning uses an acceleration curve (small drags = precise, larger drags = faster) but remains discrete at word boundaries.
  - Emit a light haptic tick when crossing sentence boundaries.
- On release:
  - Exit scrubbing state.
  - Hide context overlay.
  - Haptic feedback.

### Forward/Backward
- While scrubbing, drag right to go forward, left to go backward.
- Maintain current index; update context preview accordingly.

### Jump Back
- “Jump back one sentence” button in thumb zone.
- On click: step back to previous sentence boundary.
- Provide haptic feedback and subtle visual confirmation.

---

## 6) Content and Text Processing

### Tokenization
Perform tokenization in a Web Worker:
- Split text into tokens (words) and sentence boundaries.
- Preserve punctuation with word tokens or in separate array.
- Track indices for sentence starts for “jump back one sentence.”
- Handle Unicode letters and combining marks without splitting accented words (normalize to NFC). Treat apostrophes/backticks inside words as part of the token (e.g., "l'amour", "rock'n'roll").
- Preserve multi-character punctuation sequences (e.g., "...", "?!") as a single punctuation string on the word.
- Prefer `Intl.Segmenter` when available, with a Unicode-regex fallback.

### Sentence Fit (Sentence Mode)
- Sentence mode should not overflow the reading area. If a sentence is too long, split it into smaller phrase chunks using punctuation boundaries (commas, semicolons, em dashes, colons) and a max-line target (default 3 lines).
- If a single word cannot fit even alone at the current font size, auto-scale font down just enough to fit that word (fallback only).

### Punctuation Pauses
- Basic punctuation model:
  - Comma: +30–50% word time.
  - Period/Question/Exclamation: +60–90% word time.
  - Newline/Paragraph: +80–120% word time (optional).
- Toggleable in settings.
- Implement as a multiplier applied to the base word interval.

### WPM Calculation
- base interval = 60000 / WPM (ms per word).
- Adjust interval by punctuation multiplier.
- Use rAF loop and timestamps, not setInterval.

### Context Lines
- Precompute text lines for context display (line wrap by viewport width).
- Context shows previous 5 and next 5 lines during scrubbing.
- Adjustable from 3–10 lines.

---

## 7) Technical Stack

- Framework: Next.js (App Router preferred).
- Styling: Tailwind CSS (design tokens in tailwind.config).
- State: React state + context only (no heavy state library).
- Gesture Handling: @use-gesture or Hammer.js.
- Animation: motion.dev or equivalent; RSVP word updates via rAF.
- Text processing: Web Worker (client-only).
- Storage: localStorage for preferences, stats, history, reading positions, and last active text id.
- PWA: Not in MVP (add later).
- Export: JSON and clipboard.
- Testing: Jest/Vitest + Testing Library + Playwright.

---

## 8) Architecture & State

### Core State Shape (Context)
```
playback: {
  status: "idle" | "playing" | "scrubbing",
  wpm: number,
  chunkSize: "word" | "sentence",
  punctuationPauseEnabled: boolean
}
position: {
  wordIndex: number,
  sentenceIndex: number,
  history: number[] // stack for jump-back
}
text: {
  id: string | null,
  raw: string,
  tokens: string[],
  sentenceStarts: number[],
  lineMap: string[] // precomputed lines for context
}
prefs: {
  haptics: "off" | "light" | "crunchy",
  thumbZonePct: number,
  contextLines: number,
  scrubSensitivity: "low" | "medium" | "high"
}
stats: {
  timeMs: number,
  wordsRead: number,
  avgWpm: number
}
```

### Main Modules
- `reader/`: RSVP loop, render logic, word timing.
- `gestures/`: hold detection, scrub handling, thresholds.
- `worker/`: text tokenization and sentence detection.
- `storage/`: localStorage read/write for prefs/history/stats.
- `ui/`: components, settings, overlays.

---

## 9) File/Folder Structure (Suggested)

```
src/
  app/
    page.tsx              // main reader
    layout.tsx            // app shell
  components/
    ReaderDisplay.tsx
    ProgressBar.tsx
    ContextOverlay.tsx
    ThumbZone.tsx
    SettingsSheet.tsx
    Onboarding.tsx
  hooks/
    usePlayback.ts
    useGestures.ts
    useHaptics.ts
    useWorker.ts
  worker/
    tokenizer.worker.ts
  lib/
    text.ts
    timing.ts
    storage.ts
    constants.ts
  styles/
    globals.css
```

---

## 10) Haptics Specification

Implement haptics with the Web Vibration API:
- Light: 10–20ms.
- Medium: 30–40ms.
- Crunchy: short double pulse (e.g., [12, 8, 12]).

Use only when:
- Toggle play/pause.
- Enter/exit scrub mode.
- Jump back.

Respect user setting (off disables all).

---

## 11) Performance Requirements

- Maintain 60fps on mid-tier mobile devices.
- Avoid main-thread tokenization.
- Avoid DOM reflows during RSVP updates.
- Keep initial JS bundle reasonably small (target < 100kb gz).
- Use rAF for RSVP loop timing.

---

## 12) Accessibility Baseline

- Large tap targets.
- High contrast text (dark theme).
- Haptics optional (off mode).
- Avoid rapid flashing beyond RSVP words.

---

## 13) Testing Plan

### Unit Tests
- Word timing calculation (punctuation, base WPM).
- Tokenization: sentence boundaries, punctuation handling.
- Storage read/write functions.

### Component Tests
- Reader renders correct word based on index.
- Scrub overlay appears only in scrubbing state.
- Settings toggles update state.

### E2E (Playwright)
- Paste text -> start reading -> pause -> scrub -> resume.
- Change WPM and verify speed change.
- Jump back one sentence.
- Export stats to JSON/clipboard.

---

## 14) Acceptance Criteria (MVP)

- User can paste text and begin RSVP playback.
- Press-and-hold plays while pressed (no toggle); release pauses.
- Press-and-hold + horizontal drag enters scrub mode and allows word-by-word navigation.
- Scrub shows context lines (±5) and hides on release.
- WPM slider controls speed.
- Punctuation pause toggle works.
- Haptics are configurable and fire only on state changes.
- Progress bar shows reading progress.
- Stats, bookmarks, and history are stored locally.
- UI matches dark, centered aesthetic.
- Fixation line aligns to the middle letter of the target word per mode.

---

## 15) Future (v1.1+)

- PDF/EPUB upload parsing (serverless).
- IndexedDB for larger storage.
- Dyslexia-friendly font option.
- PWA offline cache + install.
- Accessibility enhancements (screen-reader friendly controls).
