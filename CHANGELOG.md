# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-01-26

### Added - Initial Release

#### Core Reading Experience
- **RSVP (Rapid Serial Visual Presentation) reader** - Centered word-by-word display for speed reading
- **Dark theme UI** - Minimal, distraction-free interface optimized for reading
- **Vertical fixation line** - Visual guide aligned with focal point
- **WPM (Words Per Minute) control** - Adjustable reading speed from 100-1000 WPM
- **Punctuation-aware timing** - Configurable pauses for punctuation marks
- **Press-and-hold playback** - Natural gesture-based play/pause control

#### Gestures & Navigation
- **Thumb zone controls** - Bottom screen area optimized for one-handed mobile use
- **Scrubbing mode** - Press-and-hold with horizontal drag for word-by-word navigation
- **Context peek lines** - Shows surrounding context (3-10 lines) during scrubbing
- **Jump back one sentence** - Quick navigation control for recovery
- **Visual scrub indicators** - Clear feedback when entering/exiting scrub mode

#### Text Management
- **Paste text input** - Simple text input for reading any content
- **Text history** - Automatic saving and quick access to previously read texts
- **Auto-resume** - Automatically restores last reading position on app reload
- **Bookmarks** - Save and jump to specific positions in text
- **Position persistence** - Remembers reading position per text

#### Settings & Customization
- **WPM slider** - Primary speed control (100-1000 WPM)
- **Haptic feedback** - Configurable haptics (Off / Light / Crunchy)
- **Thumb zone size** - Adjustable control area (25-45% of screen)
- **Context line count** - Customize peek lines (3-10 lines)
- **Punctuation pause toggle** - Enable/disable punctuation-aware timing
- **Chunk size control** - Optional word/sentence chunking

#### Statistics & Analytics
- **Local stats tracking** - Time read, words read, average WPM
- **Stats export** - Export statistics as JSON or copy to clipboard
- **Privacy-first** - All data stored locally, no tracking or analytics

#### Onboarding
- **Interactive onboarding** - Guided tutorial with spotlight overlay
- **Skippable tutorial** - Can be dismissed at any time
- **Gesture training** - Teaches press-and-hold playback and scrubbing
- **Settings walkthrough** - Guides users through WPM adjustment

#### Technical Features
- **Web Worker tokenization** - Client-side text processing for performance
- **rAF-based RSVP loop** - Smooth 60fps playback using requestAnimationFrame
- **Mobile-first responsive design** - Optimized for touch devices
- **localStorage persistence** - All preferences, stats, history, and bookmarks saved locally
- **TypeScript** - Full type safety throughout the codebase
- **Comprehensive test coverage** - Unit tests and E2E tests with Playwright

#### Developer Experience
- **Next.js 14** - Modern React framework with App Router
- **Vitest** - Fast unit testing framework
- **Playwright** - End-to-end testing
- **ESLint** - Code quality and consistency
- **Tailwind CSS** - Utility-first styling

### Technical Details

- Built with Next.js 14.2.0 and React 18.3.0
- Uses Web Workers for text tokenization
- Implements gesture handling with @use-gesture/react
- Smooth animations with framer-motion
- Fully client-side, no backend required
- PWA-ready architecture

### Known Limitations

- PDF/EPUB upload parsing deferred to v1.1
- Calibration feature removed (will be rethought for future version)
- Requires modern browser with Web Worker support

---

[1.0.0]: https://github.com/yourusername/speed-reading-webapp/releases/tag/v1.0.0
