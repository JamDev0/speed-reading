## Build & Run

Succinct rules for how to BUILD the project:

- Install dependencies: `npm install`
- Build: `npm run build`
- Development server: `npm run dev` (runs on http://localhost:3000)
- Production server: `npm start` (after build)

## Validation

Run these after implementing to get immediate feedback:

- Tests: `npm test` (or `npm test -- --run` for single run)
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- E2E tests: `npm run test:e2e` (or `npm run test:e2e:ui` for UI mode)

## Operational Notes

Succinct learnings about how to RUN the project:

- Development: `npm run dev` - starts Next.js dev server with hot reload
- Production: `npm run build && npm start` - builds optimized production bundle
- E2E tests require dev server running: `npm run dev` in one terminal, `npm run test:e2e` in another

### Codebase Patterns

- All components use React hooks and Context API for state management
- Web Workers handle text tokenization (client-side only)
- localStorage used for persistence (prefs, stats, history, bookmarks)
- rAF-based RSVP loop for smooth 60fps playback
- Mobile-first responsive design with thumb-zone controls
