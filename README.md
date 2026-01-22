# Speed Reading WebApp

Mobile-first RSVP (Rapid Serial Visual Presentation) speed-reading web application.

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run typecheck` - Run TypeScript type checking
- `npm run test` - Run unit tests with Vitest
- `npm run test:ui` - Run tests with UI
- `npm run test:e2e` - Run E2E tests with Playwright

## Project Structure

```
src/
  app/          # Next.js App Router pages
  components/   # React components
  hooks/        # Custom React hooks
  worker/       # Web Workers
  lib/          # Shared utilities and constants
  styles/       # Global styles
  test/         # Test setup files
e2e/            # Playwright E2E tests
specs/          # Application specifications
```

## Implementation Status

See `IMPLEMENTATION_PLAN.md` for detailed implementation status and tasks.
