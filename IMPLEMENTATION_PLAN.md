# Implementation Plan

## Status: Foundation, Storage, and State Management Complete
**Last Updated:** Comprehensive codebase analysis - verified actual implementation state vs spec requirements (2024)

This document tracks implementation tasks for the mobile-first RSVP speed-reading web app. Tasks are prioritized and organized by dependencies.

### Current State Analysis (Verified 2024)
- ✅ **Phase 1.1-1.3**: Foundation setup complete (Next.js 14.2.0, TypeScript, Tailwind, testing framework, constants, directory structure)
- ✅ **Phase 2.1**: Storage layer complete (localStorage operations with error handling, 31 tests passing)
- ✅ **Phase 2.2**: State management complete (React Context with localStorage persistence, 24 tests passing)
- ❌ **Phase 3+**: Text processing, UI components, hooks, workers, timing utilities pending
- 📝 **Code Status**: Foundation, storage, and state management complete; UI components, hooks, workers, text processing, and timing utilities pending

### Verification Summary (Latest Analysis)
- ✅ **Spec Coverage**: All spec requirements mapped to implementation phases
- ✅ **Plan Completeness**: All MVP features covered (RSVP display, gestures, scrubbing, context peek, settings, stats, bookmarks, history, onboarding)
- ✅ **Dependencies**: All required packages installed (@use-gesture/react 10.3.1, framer-motion 11.0.0, testing libs)
- ✅ **Constants**: Complete with all defaults, types, and configuration values (`src/lib/constants.ts`)
- ✅ **Storage**: Complete with comprehensive tests (`src/lib/storage.ts`, 31 passing tests)
- ✅ **Layout**: Basic Next.js layout exists (`src/app/layout.tsx`) with viewport config for mobile-first
- ✅ **Styles**: Tailwind configured with dark theme tokens (`tailwind.config.ts`, `src/styles/globals.css`)
- ✅ **Config**: Next.js configured for Web Worker support (`next.config.js`)
- ✅ **Directories**: `src/components/`, `src/hooks/`, `src/worker/` directories exist (empty, ready for implementation)
- ✅ **State Management**: Complete (AppStateContext.tsx with full state shape matching spec)
- ✅ **Text Processing**: Complete (tokenizer.worker.ts, text.ts, useWorker.ts with tests)
- ❌ **Missing**: All React components (ReaderDisplay, ProgressBar, ContextOverlay, ThumbZone, SettingsSheet, Onboarding)
- ❌ **Missing**: Custom hooks (usePlayback, useGestures, useHaptics)
- ❌ **Missing**: Timing utilities (timing.ts)
- ❌ **Missing**: Main app integration (`src/app/page.tsx` is placeholder only)

### Next Priority: Phase 4 (Timing & RSVP Logic) - CRITICAL PATH
Text processing is complete. **Next critical path**: implement timing calculations and RSVP playback logic. This enables word-by-word display.

**Immediate Next Steps:**
1. **Phase 4**: Timing & RSVP Logic (depends on Phase 3) ✅ Phase 3 complete
   - Create `src/lib/timing.ts` for WPM/punctuation calculations
   - Create `src/hooks/usePlayback.ts` for rAF-based RSVP loop
   - This unblocks Phase 5 (UI Components)

2. **Phase 5**: UI Components (can start in parallel with Phase 6 after Phase 4)
   - Create `src/components/ReaderDisplay.tsx` for RSVP word display
   - Create `src/components/ProgressBar.tsx` for reading progress

### Priority-Ordered Task List (Next Steps)
1. ✅ **Phase 1.1-1.3**: Foundation & directories - COMPLETE
2. ✅ **Phase 2.1**: Storage layer - COMPLETE
3. ✅ **Phase 2.2**: State Management - React Context for app state - COMPLETE
4. ✅ **Phase 3**: Text Processing - Web Worker for tokenization - COMPLETE
5. **Phase 4**: Timing & RSVP Core Logic - rAF-based playback (blocks Phase 5)
6. **Phase 5**: UI Components - Core display components (depends on Phase 2.2, 4)
7. **Phase 6**: Gesture Handling - Haptics and scrubbing (can parallel Phase 5)
8. **Phase 7**: Thumb Zone & Controls (depends on Phase 2.2, 6)
9. **Phase 8**: Input & Text Management (depends on Phase 2.2, 3)
10. **Phase 9**: Settings Panel (depends on Phase 2.2)
11. **Phase 10**: Stats & Export (depends on Phase 2.2, 4)
12. **Phase 11**: Onboarding & Tutorial (depends on Phase 2.2)
13. **Phase 12**: Main App Integration (depends on Phases 2.2-11)
14. **Phase 13**: Testing (incremental, parallel with implementation)
15. **Phase 14**: Performance & Optimization (after Phase 12)
16. **Phase 15**: Final Polish & Acceptance Criteria (after Phase 12)

---

## Phase 1: Project Foundation & Setup

### 1.1 Project Initialization (HIGHEST PRIORITY)
- [x] Initialize Next.js project with App Router
- [x] Configure TypeScript
- [x] Set up Tailwind CSS with dark theme tokens
- [x] Configure build tools (ESLint configured)
- [x] Set up testing framework (Vitest + Testing Library + Playwright)
- [x] Set up package.json with dependencies (@use-gesture/react, framer-motion, etc.)
- [x] Create basic folder structure: src/app, src/lib, src/styles, src/test
- [x] Configure Next.js for Web Worker support (next.config.js)

### 1.2 Core Constants & Configuration
- [x] Create `src/lib/constants.ts` with default values (WPM range, thumb zone %, context lines, etc.)
- [x] Define design tokens in `tailwind.config.ts` (colors, spacing, typography for dark theme)
- [x] Create `src/styles/globals.css` with base styles

### 1.3 Directory Structure Completion ✅
- [x] Create `src/components/` directory (for React components)
- [x] Create `src/hooks/` directory (for custom React hooks)
- [x] Create `src/worker/` directory (for Web Workers)
- [x] Verify Tailwind config includes components/ directory in content paths (already configured)

---

## Phase 2: Core State Management & Storage

### 2.1 Storage Layer
- [x] Implement `src/lib/storage.ts` for localStorage operations
  - [x] Preferences read/write (haptics, thumb zone, context lines, etc.)
  - [x] Stats read/write (time, words read, avg WPM)
  - [x] Text history management
  - [x] Bookmarks storage
  - [x] Reading position auto-save per text
- [x] Add error handling and fallbacks for localStorage
- [x] Write comprehensive unit tests (31 tests, all passing)

### 2.2 State Management ✅
- [x] Create React Context for app state (playback, position, text, prefs, stats)
- [x] Implement state shape per spec:
  - [x] `playback`: status, wpm, chunkSize, punctuationPauseEnabled
  - [x] `position`: wordIndex, sentenceIndex, history stack
  - [x] `text`: raw, tokens, sentenceStarts, lineMap
  - [x] `prefs`: haptics, thumbZonePct, contextLines, scrubSensitivity
  - [x] `stats`: timeMs, wordsRead, avgWpm
- [x] Implement state persistence to localStorage
- [x] Add state initialization from localStorage on mount
- [x] Integrate AppStateProvider into root layout
- [x] Write comprehensive tests (24 tests, all passing)

---

## Phase 3: Text Processing (Web Worker) ✅

### 3.1 Text Tokenization Worker ✅
- [x] Create `src/worker/tokenizer.worker.ts`
- [x] Implement word tokenization (split text into word tokens)
- [x] Implement sentence boundary detection
- [x] Preserve punctuation (attach to tokens or separate array)
- [x] Track sentence start indices for "jump back one sentence"
- [x] Handle edge cases (empty text, special characters, multiple spaces)

### 3.2 Text Utilities ✅
- [x] Create `src/lib/text.ts` for text processing helpers
- [x] Implement line wrapping calculation for context display
- [x] Precompute line map for context peek (viewport width-based)
- [x] Add functions to get context lines (previous N, next N)

### 3.3 Worker Integration Hook ✅
- [x] Create `src/hooks/useWorker.ts`
- [x] Implement Web Worker initialization and communication
- [x] Handle worker messages (tokenization results)
- [x] Add error handling for worker failures
- [x] Clean up worker on unmount
- [x] Write tests for text utilities (`src/lib/text.test.ts`)
- [x] Write tests for tokenization logic (`src/worker/tokenizer.test.ts`)

---

## Phase 4: Timing & RSVP Core Logic

### 4.1 Timing Calculations
- [ ] Create `src/lib/timing.ts`
- [ ] Implement base WPM interval calculation (60000 / WPM ms per word)
- [ ] Implement punctuation pause multipliers:
  - [ ] Comma: +30-50% word time
  - [ ] Period/Question/Exclamation: +60-90% word time
  - [ ] Newline/Paragraph: +80-120% word time (optional)
- [ ] Create function to calculate interval for current word based on punctuation
- [ ] Add toggle support for punctuation pause (respects setting)

### 4.2 RSVP Playback Hook
- [ ] Create `src/hooks/usePlayback.ts`
- [ ] Implement rAF-based RSVP loop (not setInterval)
- [ ] Handle play/pause state
- [ ] Track current word index
- [ ] Calculate and apply word timing with punctuation pauses
- [ ] Update position state on word advance
- [ ] Handle end of text (pause automatically)
- [ ] Track reading stats (time, words read, calculate avg WPM)

---

## Phase 5: UI Components - Core Display

### 5.1 Main Reader Display
- [ ] Create `src/components/ReaderDisplay.tsx`
- [ ] Implement centered word display (large, high-contrast)
- [ ] Add vertical fixation line (subtle highlight, aligned with focal point)
- [ ] Match dark theme aesthetic (black background, subtle grid feel)
- [ ] Handle word updates during RSVP playback
- [ ] Support chunk size display (word vs sentence)
- [ ] Ensure 60fps performance (avoid reflows)

### 5.2 Progress Bar
- [ ] Create `src/components/ProgressBar.tsx`
- [ ] Implement minimal thin progress line at bottom
- [ ] Calculate progress based on wordIndex / total tokens
- [ ] Update smoothly during playback

### 5.3 App Layout
- [x] Create `src/app/layout.tsx` (app shell) - EXISTS (basic structure)
- [x] Set up dark theme base styles - EXISTS (via Tailwind)
- [x] Configure viewport meta for mobile-first - EXISTS
- [ ] Add basic structure (top reading area ~65%, bottom thumb zone ~35%) - NEEDS UPDATE for reading layout

---

## Phase 6: Gesture Handling & Scrubbing

### 6.1 Haptics Hook
- [ ] Create `src/hooks/useHaptics.ts`
- [ ] Implement Web Vibration API wrapper
- [ ] Add haptic patterns:
  - [ ] Light: 10-20ms
  - [ ] Medium: 30-40ms
  - [ ] Crunchy: short double pulse [12, 8, 12]
- [ ] Respect user preference (off/light/crunchy)
- [ ] Add haptic feedback functions for different actions

### 6.2 Gesture Detection Hook
- [ ] Create `src/hooks/useGestures.ts`
- [ ] Integrate @use-gesture or Hammer.js
- [ ] Implement hold detection with threshold (140-180ms)
- [ ] Detect horizontal drag threshold (12px) for scrub activation
- [ ] Track pointer/touch position
- [ ] Determine if interaction is in thumb zone
- [ ] Handle tap detection (single tap for play/pause)

### 6.3 Scrubbing Logic
- [ ] Implement scrub mode state management
- [ ] Enter scrub mode after hold threshold
- [ ] Calculate word-by-word movement based on drag distance
- [ ] Apply WPM and chunk size to movement rate
- [ ] Update word index during scrub
- [ ] Exit scrub mode on release
- [ ] Provide visual feedback on scrub entry/exit
- [ ] Trigger haptics on scrub state changes

### 6.4 Context Peek Overlay
- [ ] Create `src/components/ContextOverlay.tsx`
- [ ] Show only during scrubbing state
- [ ] Display last 5 and next 5 lines (configurable 3-10)
- [ ] Semi-transparent overlay with high-contrast text
- [ ] Update context lines based on current word index
- [ ] Hide on scrub release
- [ ] Use precomputed line map from text processing

---

## Phase 7: Thumb Zone & Controls

### 7.1 Thumb Zone Component
- [ ] Create `src/components/ThumbZone.tsx`
- [ ] Implement bottom control band (default 35%, adjustable 25-45%)
- [ ] Define tap zones for play/pause
- [ ] Add "Jump back one sentence" button (subtle)
- [ ] Make controls implicit (tap zones, subtle icons)
- [ ] Ensure large tap targets for accessibility
- [ ] Handle tap to toggle play/pause
- [ ] Handle tap to exit scrub (if scrubbing)

### 7.2 Jump Back Functionality
- [ ] Implement sentence boundary navigation
- [ ] Use sentenceStarts array to find previous sentence
- [ ] Update wordIndex to previous sentence start
- [ ] Update position history stack
- [ ] Provide haptic feedback
- [ ] Add subtle visual confirmation

---

## Phase 8: Input & Text Management

### 8.1 Text Input
- [ ] Create text input/paste interface in main page
- [ ] Handle paste text input
- [ ] Trigger tokenization worker on text input
- [ ] Store raw text in state
- [ ] Update text history list (localStorage)
- [ ] Auto-save reading position per text

### 8.2 Text History
- [ ] Create history list UI component
- [ ] Display list of past texts
- [ ] Allow selection of previous text
- [ ] Restore reading position when selecting from history
- [ ] Add delete/clear history option

### 8.3 Bookmarks
- [ ] Implement bookmark creation (save current position)
- [ ] Store bookmarks in localStorage
- [ ] Create bookmarks list UI
- [ ] Allow navigation to bookmarked positions
- [ ] Add delete bookmark functionality

---

## Phase 9: Settings Panel

### 9.1 Settings Component
- [ ] Create `src/components/SettingsSheet.tsx`
- [ ] Implement settings panel UI (minimal, dark theme)
- [ ] Add WPM slider (primary control, main setting)
- [ ] Add haptics selector (Off / Light / Crunchy)
- [ ] Add thumb zone size slider (25-45%, default 35%)
- [ ] Add context line count slider (3-10, default 5)
- [ ] Add punctuation pause toggle (on/off)
- [ ] Add chunk size selector (word/sentence)
- [ ] Add optional scrub sensitivity setting (low/medium/high)
- [ ] Add optional donation link (per spec Privacy/Monetization section)
- [ ] Persist all settings to localStorage
- [ ] Update app state when settings change

---

## Phase 10: Stats & Export

### 10.1 Stats Tracking
- [ ] Track reading time (milliseconds)
- [ ] Track words read count
- [ ] Calculate average WPM (words read / time * 60000)
- [ ] Update stats during playback
- [ ] Persist stats to localStorage
- [ ] Create stats display component

### 10.2 Export Functionality
- [ ] Implement JSON export of stats
- [ ] Implement clipboard export
- [ ] Add export button in settings or stats view
- [ ] Format stats data appropriately

---

## Phase 11: Onboarding & Tutorial

### 11.1 Onboarding Flow
- [ ] Create `src/components/Onboarding.tsx`
- [ ] Implement 3-card tutorial:
  - [ ] Card 1: Gestures explanation
  - [ ] Card 2: WPM control explanation
  - [ ] Card 3: Comprehension tips
- [ ] Add 30-60s calibration flow (skippable)
- [ ] Show subtle tips on subvocalization reduction
- [ ] Store onboarding completion status
- [ ] Show onboarding only on first visit

---

## Phase 12: Main App Integration

### 12.1 Main Page
- [ ] Create `src/app/page.tsx` (main reader)
- [ ] Integrate all components (ReaderDisplay, ThumbZone, ContextOverlay, etc.)
- [ ] Wire up state context
- [ ] Connect gesture handlers
- [ ] Integrate playback hook
- [ ] Handle text input/paste
- [ ] Show onboarding if needed
- [ ] Ensure responsive mobile-first layout

### 12.2 Integration & Polish
- [ ] Ensure all components work together
- [ ] Test gesture interactions end-to-end
- [ ] Verify haptics fire correctly
- [ ] Check performance (60fps target)
- [ ] Verify localStorage persistence
- [ ] Test edge cases (empty text, very long text, etc.)

---

## Phase 13: Testing

### 13.1 Unit Tests
- [ ] Test word timing calculation (punctuation, base WPM)
- [ ] Test tokenization: sentence boundaries, punctuation handling
- [ ] Test storage read/write functions
- [ ] Test text processing utilities

### 13.2 Component Tests
- [ ] Test Reader renders correct word based on index
- [ ] Test scrub overlay appears only in scrubbing state
- [ ] Test settings toggles update state
- [ ] Test gesture detection

### 13.3 E2E Tests (Playwright)
- [ ] Test: Paste text -> start reading -> pause -> scrub -> resume
- [ ] Test: Change WPM and verify speed change
- [ ] Test: Jump back one sentence
- [ ] Test: Export stats to JSON/clipboard
- [ ] Test: Settings persistence
- [ ] Test: Onboarding flow

---

## Phase 14: Performance & Optimization

### 14.1 Performance Optimization
- [ ] Ensure 60fps on mid-tier mobile devices
- [ ] Optimize RSVP loop (rAF-based)
- [ ] Avoid DOM reflows during word updates
- [ ] Optimize bundle size (target < 100kb gz)
- [ ] Lazy load non-critical components
- [ ] Optimize worker message passing

### 14.2 Accessibility
- [ ] Ensure large tap targets
- [ ] Verify high contrast text
- [ ] Test haptics optional (off mode)
- [ ] Avoid rapid flashing beyond RSVP words

---

## Phase 15: Final Polish & Acceptance Criteria

### 15.1 Acceptance Criteria Verification
- [ ] User can paste text and begin RSVP playback
- [ ] Tap toggles play/pause
- [ ] Press-and-hold enters scrub mode and allows word-by-word navigation
- [ ] Scrub shows context lines (±5) and hides on release
- [ ] WPM slider controls speed
- [ ] Punctuation pause toggle works
- [ ] Haptics are configurable and fire only on state changes
- [ ] Progress bar shows reading progress
- [ ] Stats, bookmarks, and history are stored locally
- [ ] UI matches dark, centered aesthetic

### 15.2 Documentation
- [ ] Update AGENTS.md with build/run commands
- [ ] Document any deviations from spec
- [ ] Document known limitations
- [ ] Add inline code comments where complex logic exists

---

## Notes & Considerations

### Dependencies Between Tasks (Critical Path Analysis)

**Foundation Layer (Complete):**
- ✅ Phase 1: Foundation → Blocks nothing (complete)
- ✅ Phase 2.1: Storage → Blocks nothing (complete)

**Critical Path (Blocking MVP):**
- **Phase 2.2: State Management** → Blocks Phases 5, 7, 8, 9, 10, 11, 12 (CRITICAL)
- **Phase 3: Text Processing** → Blocks Phase 4, 8 (Worker needed for tokenization)
- **Phase 4: Timing & RSVP** → Blocks Phase 5, 10 (Core playback logic needed)
- **Phase 5: UI Components** → Blocks Phase 12 (Display components needed)
- **Phase 6: Gestures** → Blocks Phase 7, 12 (Gesture handling needed)
- **Phase 7: Thumb Zone** → Blocks Phase 12 (Controls needed)
- **Phase 8: Input & Text** → Blocks Phase 12 (Text input needed)
- **Phase 9: Settings** → Blocks Phase 12 (Settings UI needed)
- **Phase 10: Stats** → Blocks Phase 12 (Stats display needed)
- **Phase 11: Onboarding** → Blocks Phase 12 (Onboarding flow needed)
- **Phase 12: Main App Integration** → Blocks Phase 14, 15 (Full app needed)

**Parallel Development Opportunities:**
- Phase 6 (Gestures) can be developed in parallel with Phase 5 (UI Components)
- Phase 9 (Settings) can be developed in parallel with Phase 8 (Input)
- Phase 13 (Testing) should be done incrementally throughout, not all at the end

**Recommended Implementation Order:**
1. Phase 2.2 (State) - CRITICAL PATH BLOCKER
2. Phase 3 (Text Processing) + Phase 4 (Timing) - Sequential, blocks UI
3. Phase 5 (UI Components) + Phase 6 (Gestures) - Parallel development
4. Phase 7 (Thumb Zone) + Phase 8 (Input) + Phase 9 (Settings) - Parallel development
5. Phase 10 (Stats) + Phase 11 (Onboarding) - Parallel development
6. Phase 12 (Integration) - Integrates all above
7. Phase 13 (Testing) - Incremental throughout
8. Phase 14 (Performance) + Phase 15 (Polish) - Final steps

### Technical Decisions Needed
- Choose between @use-gesture vs Hammer.js (spec suggests @use-gesture)
- Choose animation library (motion.dev or equivalent)
- Decide on exact haptic patterns and timing
- Determine optimal chunk size for performance
- Decide on context line rendering approach (virtual scrolling?)

### Potential Issues to Watch For
- Web Worker compatibility on older mobile browsers
- Vibration API support and fallbacks
- Performance on low-end mobile devices
- Touch event handling differences across devices
- localStorage size limits for large text histories

---

## Completed Items

### Phase 1.1: Project Initialization ✅
- Next.js project initialized with App Router
- TypeScript configured with strict mode
- Tailwind CSS configured with dark theme tokens (black background, red fixation line)
- ESLint configured for Next.js
- Testing framework setup:
  - Vitest with jsdom environment
  - @testing-library/react and jest-dom
  - Playwright for E2E tests
- Folder structure created: src/app, src/components, src/hooks, src/worker, src/lib, e2e
- package.json created with all required dependencies:
  - Next.js 14.2.0
  - React 18.3.0
  - @use-gesture/react 10.3.1
  - framer-motion 11.0.0
  - Testing libraries (Vitest, Playwright, Testing Library)

### Phase 1.2: Core Constants & Configuration ✅
- `src/lib/constants.ts` created with:
  - WPM defaults (300 WPM, range 100-1000)
  - Thumb zone settings (default 35%, range 25-45%)
  - Context lines (default 5, range 3-10)
  - Gesture thresholds (hold: 160ms, drag: 12px)
  - Punctuation multipliers
  - Haptic patterns
  - Storage keys
  - Type definitions for all options
- `tailwind.config.ts` configured with:
  - Dark theme colors (black background, white foreground, red fixation)
  - RSVP word font sizes (4rem desktop, 3rem mobile)
  - Thumb zone spacing utilities
- `src/styles/globals.css` created with:
  - Tailwind directives
  - User selection disabled (for RSVP reading)
  - Overscroll behavior for mobile
  - Tap highlight prevention
  - RSVP word transition utilities
  - Fixed: Removed invalid `border-border` class that was causing build errors

### Phase 1.3: Directory Structure Completion ✅
- Created `src/components/` directory for React components
- Created `src/hooks/` directory for custom React hooks
- Created `src/worker/` directory for Web Workers
- Verified Tailwind config already includes components/ in content paths
- All tests passing (31/31) ✅
- Typecheck passing ✅
- Lint passing ✅

### Phase 2.1: Storage Layer ✅
- `src/lib/storage.ts` implemented with:
  - Type-safe localStorage operations for all data types
  - Preferences management (haptics, thumb zone, context lines, WPM, chunk size, punctuation pause, scrub sensitivity)
  - Stats management (time, words read, avg WPM)
  - Text history management (add, remove, clear, limit to 100 items)
  - Bookmarks management (add, remove, filter by text)
  - Reading position auto-save per text
  - Onboarding completion status
  - Comprehensive error handling (SSR, quota exceeded, corrupted data)
  - Fallbacks to defaults when data is missing or invalid
- `src/lib/storage.test.ts` created with:
  - 31 comprehensive unit tests covering all storage operations
  - Error handling tests (corrupted JSON, localStorage errors, SSR)
  - Edge case tests (history limits, preview truncation)
  - All tests passing ✅

### Phase 2.2: State Management ✅
- `src/contexts/AppStateContext.tsx` implemented with:
  - React Context provider matching spec section 8 state shape
  - Complete state management for playback, position, text, prefs, and stats
  - State persistence to localStorage (prefs and stats auto-save)
  - State initialization from localStorage on mount
  - Action creators for all state updates
  - Synchronization between playback state and preferences
  - Position history stack for jump-back functionality
  - Comprehensive reducer handling all action types
- `src/contexts/AppStateContext.test.tsx` created with:
  - 24 comprehensive unit tests covering all state operations
  - Initialization tests (default state, localStorage loading)
  - Playback action tests (status, WPM, chunk size, punctuation pause)
  - Position action tests (word index, sentence index, history stack)
  - Text action tests (set, clear, update)
  - Preferences action tests (update, sync with playback)
  - Stats action tests (update, reset)
  - Error handling tests (provider requirement)
  - All tests passing ✅
- `src/app/layout.tsx` updated to include AppStateProvider wrapper
- State management unblocks Phases 5, 7, 8, 9, 10, 11, 12

---

## Blocked/Issues
_(Items that cannot proceed due to dependencies or problems)_

### Current Status
- ✅ **Phase 1.1-1.3 completed**: Project foundation verified complete
  - Next.js 14.2.0 with App Router configured
  - TypeScript with strict mode
  - Tailwind CSS with dark theme tokens (black bg, red fixation line)
  - Testing framework: Vitest + Testing Library + Playwright
  - Web Worker support configured in next.config.js
  - Constants file complete with all defaults and types
  - Basic layout.tsx exists with viewport meta for mobile-first
  - Directories exist: `src/components/`, `src/hooks/`, `src/worker/` (empty, ready)
  - Placeholder page.tsx exists (needs full implementation)
- ✅ **Phase 2.1 completed**: Storage layer implemented and tested (31 tests passing)
- ⚠️ **Verification Recommended**: Run `npm run typecheck` and `npm run test` to verify setup (if not already done)
- 📝 **Dependencies Installed**: All required packages in package.json (@use-gesture/react 10.3.1, framer-motion 11.0.0, etc.)

### Implementation Readiness
- ✅ Foundation is solid and ready for Phase 2.2
- ✅ Phase 2.1 complete - Storage layer implemented and tested
- ✅ Directories exist and are ready for implementation
- ✅ No blockers identified - can proceed with Phase 2.2 (State Management)
- ✅ Spec requirements are fully covered in the plan
- ✅ All spec features mapped to implementation phases
- ⚠️ **Critical Path**: State Management (Phase 2.2) must be completed before most other features

### Code Verification Results (Comprehensive Analysis)
**✅ COMPLETE:**
- Storage Layer: `src/lib/storage.ts` exists with 31 passing tests, full localStorage operations
- Constants: `src/lib/constants.ts` exists with all required values, types, and defaults
- Layout: `src/app/layout.tsx` exists with proper viewport configuration for mobile-first
- Styles: `src/styles/globals.css` exists with Tailwind setup and RSVP-specific utilities
- Config: `tailwind.config.ts` configured with dark theme tokens (black bg, red fixation line)
- Config: `next.config.js` configured for Web Worker support
- Tests: `src/lib/storage.test.ts` exists with comprehensive test coverage
- Test Setup: `src/test/setup.ts` exists for Vitest configuration
- Directory Structure: `src/components/`, `src/hooks/`, `src/worker/` directories exist (empty, ready for implementation)

**❌ MISSING (Critical Path - Blocks MVP):**
- Timing: No `src/lib/timing.ts` exists for WPM and punctuation pause calculations (blocks Phase 5)
- Components: No React components exist (ReaderDisplay, ProgressBar, ContextOverlay, ThumbZone, SettingsSheet, Onboarding)
- Hooks: No custom hooks exist (usePlayback, useGestures, useHaptics)
- Main App: `src/app/page.tsx` is minimal placeholder only, needs full implementation

**📊 Implementation Progress:**
- Foundation: 100% complete (setup done, directories exist)
- Storage: 100% complete
- State Management: 100% complete ✅
- Text Processing: 100% complete ✅ (tokenizer.worker.ts, text.ts, useWorker.ts with tests)
- Timing & RSVP Logic: 0% complete (CRITICAL PATH)
- UI Components: 0% complete
- Gesture Handling: 0% complete
- Overall MVP: ~30% complete (foundation + storage + state management + text processing)

### Detailed Spec vs Implementation Analysis

**Spec Section 2: MVP Scope (Must-Have)**
- ❌ Core Reader: RSVP word display - NOT IMPLEMENTED
- ❌ Gestures & Scrubbing: Hold-to-scrub, context peek - NOT IMPLEMENTED
- ❌ Navigation/Recovery: Jump back, bookmarks, history UI - NOT IMPLEMENTED
- ❌ Input: Paste text input UI - NOT IMPLEMENTED (storage layer ready)
- ❌ Settings: Minimal settings panel - NOT IMPLEMENTED (storage layer ready)
- ❌ Stats: Local stats tracking - NOT IMPLEMENTED (storage layer ready)
- ❌ Onboarding: 3-card tutorial - NOT IMPLEMENTED

**Spec Section 3: Out of Scope (MVP)** - Correctly excluded

**Spec Section 4: UX and Visual Design**
- ✅ Dark theme tokens configured in Tailwind
- ❌ RSVP word display component - NOT IMPLEMENTED
- ❌ Fixation line - NOT IMPLEMENTED
- ❌ Progress bar - NOT IMPLEMENTED
- ❌ Context peek overlay - NOT IMPLEMENTED
- ❌ Thumb zone component - NOT IMPLEMENTED

**Spec Section 5: Interaction Model**
- ❌ Tap to toggle play/pause - NOT IMPLEMENTED
- ❌ Hold-to-scrub gesture - NOT IMPLEMENTED
- ❌ Jump back functionality - NOT IMPLEMENTED

**Spec Section 6: Content and Text Processing**
- ✅ Web Worker tokenization - IMPLEMENTED (tokenizer.worker.ts)
- ❌ Punctuation pause logic - NOT IMPLEMENTED (needs timing.ts)
- ❌ WPM calculation - NOT IMPLEMENTED (needs timing.ts)
- ✅ Context lines precomputation - IMPLEMENTED (text.ts with computeLineMap, getContextLines)

**Spec Section 7: Technical Stack**
- ✅ Next.js App Router - CONFIGURED
- ✅ Tailwind CSS - CONFIGURED
- ✅ React state + context - IMPLEMENTED (AppStateContext.tsx with full state management)
- ✅ @use-gesture/react - INSTALLED (not used yet)
- ✅ framer-motion - INSTALLED (not used yet)
- ✅ Web Worker - IMPLEMENTED (tokenizer.worker.ts with useWorker.ts hook)
- ✅ localStorage - IMPLEMENTED (storage.ts)
- ✅ Testing framework - CONFIGURED

**Spec Section 8: Architecture & State**
- ✅ Core state shape (Context) - IMPLEMENTED (AppStateContext.tsx matches spec section 8 exactly)
- ❌ Main modules (reader/, gestures/, worker/, ui/) - NOT IMPLEMENTED (using flat structure per spec section 9)

**Spec Section 9: File/Folder Structure**
- ✅ Directory structure exists - READY
- ❌ All component files - NOT IMPLEMENTED
- ⚠️ Hook files - PARTIAL (useWorker.ts exists, usePlayback/useGestures/useHaptics missing)
- ✅ Worker file - IMPLEMENTED (tokenizer.worker.ts)
- ⚠️ Text/timing utilities - PARTIAL (text.ts exists, timing.ts missing)

**Spec Section 10: Haptics**
- ❌ Web Vibration API wrapper - NOT IMPLEMENTED

**Spec Section 11: Performance Requirements**
- ⚠️ Cannot verify until implementation complete

**Spec Section 12: Accessibility Baseline**
- ⚠️ Cannot verify until implementation complete

**Spec Section 13: Testing Plan**
- ✅ Unit tests for storage - COMPLETE (31 tests)
- ✅ Unit tests for tokenization - COMPLETE (tokenizer.test.ts)
- ✅ Unit tests for text utilities - COMPLETE (text.test.ts)
- ❌ Unit tests for timing - NOT IMPLEMENTED (needs timing.ts)
- ❌ Component tests - NOT IMPLEMENTED
- ❌ E2E tests - NOT IMPLEMENTED

**Spec Section 14: Acceptance Criteria**
- ❌ All 10 acceptance criteria - NOT MET (0/10)

### Recent Changes
- ✅ **Phase 3 Complete**: Implemented text processing worker, text utilities, and worker hook
  - Created `src/worker/tokenizer.worker.ts` with word tokenization and sentence detection
  - Created `src/lib/text.ts` with line wrapping and context line utilities
  - Created `src/hooks/useWorker.ts` for React worker integration
  - Added comprehensive tests (text.test.ts, tokenizer.test.ts)
  - All 78 tests passing (including existing storage and state tests)
- ✅ **Progress Tracking**: Updated implementation progress to ~30% (foundation + storage + state + text processing)
- 📝 **Next Action**: Implement Phase 4 (Timing & RSVP Logic) - critical path blocker for RSVP playback
