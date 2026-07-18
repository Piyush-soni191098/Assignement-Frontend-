# Annotation Activity Console

## Run it

1. Start the mock server (separate terminal):
   ```bash
   cd mock-server
   npm install
   npm run mock
   ```
   Serves REST + WebSocket on `http://localhost:4000` / `ws://localhost:4000/ws`.

2. In the project root:
   ```bash
   npm install
   npm run dev
   ```
   Open http://localhost:3004.

3. Tests:
   ```bash
   npm test
   ```

## What's here

- `src/types/task.ts` — domain types (discriminated union on task type,
  normalized status enum).
- `src/lib/normalize.ts` — turns the mock's messy `RawTask` payloads into
  the clean `Task` model. Start here.
- `src/store/` — Redux Toolkit: `tasksSlice.ts` (entity adapter + thunks +
  WS event reducer), `uiSlice.ts` (filter/sort/search/selection),
  `selectors.ts` (memoized derived views), `Providers.tsx` (store + cache
  hydration + WS subscription bootstrap).
- `src/hooks/useTaskFeed.ts` — WebSocket subscription with reconnect/backoff.
- `src/hooks/useStreamingSummary.ts` — incremental SSE consumption for the
  AI summary, with cancellation on task switch.
- `src/components/TaskSummary.tsx` — renders the streamed markdown safely
  (see `DECISIONS.md` for exactly how).
- `src/lib/taskCache.ts` — IndexedDB (via `localforage`) cache of the last
  loaded page.
- `buggy/TaskTicker.tsx` — fixed version of the Part 2 component; bug
  explanations are in `DECISIONS.md`.
- `DECISIONS.md` — the writeup this whole exercise is graded from.

## Notes

- `NEXT_PUBLIC_API_BASE` / `NEXT_PUBLIC_WS_URL` default to
  `http://localhost:4000` / `ws://localhost:4000/ws` (see `next.config.js`);
  override via env vars if the mock runs elsewhere.
- The mock server file is untouched from the assessment appendix.
