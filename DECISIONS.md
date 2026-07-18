# Decisions

## Key decisions & tradeoffs

**Thunks over RTK Query.** I used plain `createAsyncThunk` rather than RTK
Query. RTK Query would give free caching/invalidation, but this app already
needs a custom cache layer (IndexedDB, for reload-before-refetch) and a
custom real-time merge path (WebSocket events writing into the same
entities), so RTK Query's cache would just be a second source of truth to
keep in sync with the first. Plain thunks + `createEntityAdapter` keep one
canonical place (the `tasks` slice) that both REST fetches and WS events
write into.

**Normalization approach.** `normalize.ts` is a pure, synchronous, total
function: every `RawTask` produces a `Task`, never throws, never drops
fields silently. Concretely:
- `type` is a discriminated union over the known kinds (`image`/`audio`/`text`)
  plus a catch-all `unknown` variant that preserves the original raw string
  (`rawType`) instead of crashing on the mock's `video` values or dropping
  the row.
- `status` is normalized by lowercasing + stripping separators before
  lookup, so `"in_progress"` and `"InProgress"` collapse to the same
  canonical `TaskStatus`. Anything unrecognized becomes `"unknown"` (visible
  in the UI) rather than being coerced into a wrong bucket.
- `updatedAt` is normalized to epoch ms up front (mock alternates ISO
  strings and numbers) so every other piece of code — sorting, "time ago"
  math — has exactly one format to deal with.
- `annotationCount` is coerced from string→number; unparseable values fall
  back to `0` and are still displayed rather than causing `NaN` to leak into
  the UI.
- Unparseable timestamps fall back to `0` (epoch), not `Date.now()` — a
  fabricated "now" would silently corrupt sort order; `0` is visibly wrong
  if you look at the underlying data, which is more honest than hiding it.

**Real-time merge strategy.** WS events (`task.updated`, `task.assigned`,
`annotation.created`) are applied directly onto the existing normalized
entity in the slice (`applyFeedEvent`), reusing the same status normalizer
so a WS-delivered status string gets the same treatment as a REST-delivered
one. If an event references a task id we haven't loaded (the mock
deliberately does this — see `t${120 + n%17}` in the WS handler), the id is
recorded in `pendingUnknownIds` instead of being dropped; `useTaskFeed`
watches that list and dispatches `fetchTaskById` to backfill it, then clears
the id once resolved (or on a failed fetch, so we don't retry forever).

## Streamed markdown safety

The stream is consumed with `fetch` + a `ReadableStream` reader (not
`EventSource`), because `EventSource` can't be aborted cleanly mid-flight —
we need real cancellation for the "switch tasks mid-stream" case. Each SSE
`data:` frame is JSON-decoded and appended to a running string, which is
fed to `react-markdown` on every chunk so the UI grows incrementally.

Sanitization happens in exactly one place: `TaskSummary.tsx`, in the
`rehypePlugins` pipeline passed to `react-markdown`. Two layers, deliberately:

1. `react-markdown` itself never interprets raw HTML in the source unless
   the `rehype-raw` plugin is added — and it deliberately is **not** added
   here. That means the `<img onerror=...>` and `<script>` tags in the
   stream are parsed as literal text/escaped nodes and rendered inert; the
   `onerror`/`script` handlers never execute because no real `<img>` or
   `<script>` DOM node is ever created for them.
2. `rehype-sanitize` (with a schema based on `defaultSchema`, with `script`
   explicitly stripped from allowed tag names) is layered on as
   defense-in-depth, in case `rehype-raw` is ever added later by a future
   change to this component.

This is the exact reason `dangerouslySetInnerHTML` is never used anywhere
in this codebase for the summary content.

## IndexedDB caching

`taskCache.ts` (via `localforage`) stores a single record: the last loaded
page's normalized tasks + pagination metadata + a `cachedAt` timestamp, under
one key. On app mount (`Providers.tsx`/`Bootstrap`), we read that cache
first and, if present, hydrate the store with it immediately via
`hydrateFromCache` (setting `isStale: true`) so the UI paints instantly on
reload instead of showing a blank loading state. We then unconditionally
dispatch a fresh `fetchTasksPage` — the fresh response always wins and
clears `isStale`. The list UI shows an explicit "Showing cached data —
refreshing…" banner while `isStale` is true, so staleness is visible rather
than silently presented as current. Writes to the cache are fire-and-forget
(`void store.setItem(...)`) so a large write is never awaited on the main
render path.

## Messy/edge data: handled vs. not

Handled: inconsistent status casing/spelling, mixed timestamp formats,
stringified counts, null assignee, unknown task type, WS events referencing
not-yet-loaded tasks, malformed WS frames (wrapped in try/catch and
dropped), slow/paginated REST responses (loading state), stream errors and
mid-stream task switches.

Deliberately not handled (would be next steps, not attempted here): the WS
event stream is trusted as-is beyond a basic runtime shape check
(`isTaskFeedEvent`) — a fully adversarial/fuzzed WS payload isn't defended
against. There's no retry/backoff on the REST fetch itself (only on the WS
reconnect). `meta` is typed as `Record<string, unknown>` and passed through
without being surfaced in the UI at all, since its shape is genuinely
free-form in the mock.

## What I'd do differently with more time

- Add optimistic "assign to me" with rollback (listed as bonus, skipped to
  keep the core solid within the time budget).
- Virtualize the task list — fine at ~137 rows/pageSize 20, would matter at
  real scale.
- Cache streamed summaries per-task in IndexedDB so revisiting a task is
  instant instead of re-streaming.
- Push `pendingUnknownIds` backfill through a de-duped queue/thunk instead
  of an effect that fires one thunk per id — functionally correct at this
  scale, but not how I'd do it for a busier stream.

## AI usage

I used AI assistance to scaffold this project end-to-end (types, normalizer,
Redux slices/selectors, the WS and streaming hooks, components, tests, and
the `TaskTicker` bug fixes). I verified it concretely rather than taking it
on faith:
- Ran `tsc --noEmit` with `strict` on — no `any` in the domain/normalization
  path, and it comes back clean.
- Ran `next build` — production build succeeds.
- Ran the mock server locally and hit `/api/tasks` and `/api/tasks/:id/summary`
  directly with `curl` to confirm the real payload shapes (mixed timestamp
  formats, stringified counts, SSE `data:` framing) match what
  `normalize.ts` and `useStreamingSummary` assume.
- Ran the Jest suite (`normalize.test.ts`, `selectors.test.ts`,
  `TaskList.test.tsx`) — 12/12 passing — including a live check that
  changing the type filter actually removes non-matching rows from the DOM.
- Manually re-derived each `TaskTicker` bug from first principles (stale
  closure in the tick interval, an unguarded fetch on the initial `null`
  selection, in-place array mutation via `prev.push` and `.sort()`, and an
  index-based `key`) before writing the one-to-three-sentence explanations
  below, rather than just accepting a diff.

## TaskTicker bug fixes (Part 2)

1. **Stale closure in the tick interval.** `setInterval(() => setTick(tick + 1), 1000)` closes over `tick` from the render that created the effect (empty dependency array), so every tick sets the same value (`0 + 1`) forever instead of incrementing — the "x seconds ago" text visually freezes after the first update. Fixed with the functional updater `setTick(t => t + 1)`, which doesn't depend on a captured value.
2. **Unguarded fetch on initial null selection.** The refetch effect has no guard, so on mount (`selectedId === null`) it fires `fetch(".../api/tasks/null")`, a request that only "succeeds" by accident because the mock's array lookup returns `undefined` → 404, and even then the failure was silently swallowed. Fixed by returning early when `selectedId` is falsy.
3. **In-place mutation of state (`prev.push`) plus no dedupe.** The fetch handler pushed onto the previous state array and returned the same reference, which is a state-mutation bug in React (relies on incidental re-renders elsewhere to reflect the change) and also appended a duplicate row every time the same task was reselected. Fixed by returning a new array, replacing an existing entry by id instead of duplicating it.
4. **Sorting mutates state during render.** `tasks.sort(...)` mutates the array in place; calling it directly on `tasks` during render turns rendering into a side-effecting operation on component state, which can produce inconsistent UI on re-render order. Fixed by sorting a shallow copy (`[...tasks].sort(...)`).
5. **Index-based `key`.** `key={i}` on a list that gets re-sorted every second (by `updatedAt`, plus the tick-driven re-render) causes React to misattribute DOM nodes/handlers across reorders. Fixed by keying on the stable `t.id`.
6. **No cancellation on rapid reselection.** If the user clicks a second task before the first task's fetch resolves, the first (now-stale) response can land after the second and overwrite the newer selection's data. Fixed with an `AbortController` per effect run, aborted on cleanup.
