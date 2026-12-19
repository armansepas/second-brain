---
type: concept
status: draft
sources: ["[[src 2026-11-29 react docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [Suspense, use, use(promise), lazy, code splitting, Error Boundary, getDerivedStateFromError, componentDidCatch, browser()]
tags: [react, frontend, suspense, errors, data-fetching]
---

# React Suspense and Error Boundaries

> [!abstract] In one breath
> `<Suspense fallback>` shows a placeholder while something inside is **not ready** (a Promise read with `use`, a `lazy` component). An **Error Boundary** shows a fallback when something inside **throws**. Wrap a risky, slow part of the page in both, and the rest of the page keeps working.

## The story

Clicking a job opens the **details panel**, which loads the full job from the API. While it loads you want a skeleton, not a blank panel; if job `j42` was deleted, an error message with **Retry**, not a white screen.
The Apply form is big and most visitors never open it, so its code shouldn't be in the first download either.

## The picture

```mermaid
flowchart TD
  EB["ErrorBoundary<br/>fallback: 'Couldn't load this job' + Retry"] --> S["Suspense<br/>fallback: 'Loading job…'"]
  S --> C["JobDetailsContent<br/>use(fetchJob(id))"]
  C --> S2["Suspense<br/>fallback: 'Loading form…'"]
  S2 --> A["ApplyPanel<br/>lazy(() => import(…))"]
  C -. "promise pending" .-> S
  C -. "promise rejected" .-> EB
  A -. "code loading" .-> S2
```
*Pending work goes to the nearest Suspense above; thrown errors and rejections go to the nearest Error Boundary.*[^1][^2]

## How it works

### 1. What makes a boundary wait
A Suspense boundary shows its `fallback` while something inside isn't ready:[^1]
- a component from `lazy` whose code is still loading
- a Promise read with `use` (including data streamed from Server Components or a Suspense-enabled framework)
- a `<link rel="stylesheet" precedence>` still loading
- with `<ViewTransition>`: fonts and images, up to 500 ms

It does **not** detect fetching inside an Effect or an event handler.[^1]

### 2. `use(promise)`: read async data during render
**Pattern**
```tsx
const value = use(promise)   // suspends while pending; throws to the Error Boundary if rejected
```
`use` "is not a Hook": it may sit in `if` or loops, but not in `try`/`catch`.[^3] The Promise must be **cached**, so every render gets the *same* instance.[^3]

**In the jobs page** (`src/features/jobs/data.ts`: the cache lives outside components)
```tsx
const jobCache = new Map<string, Promise<Job>>()
export function fetchJob(id: string): Promise<Job> {
  if (!jobCache.has(id)) {
    jobCache.set(id, api.getJob(id))   // first call creates it…
  }
  return jobCache.get(id)!             // …every later call returns the same Promise
}
```
(In the tested version `api.getJob` is a stub that waits 20 ms and rejects for unknown ids.)

```tsx
// src/features/jobs/JobDetails.tsx
const ApplyPanel = lazy(() => import('./ApplyPanel'))   // code loads on first render

function JobDetailsContent({ jobId }: { jobId: string }) {
  const job = use(fetchJob(jobId))                     // suspends until the job arrives
  const [applying, setApplying] = useState(false)
  return (
    <article>
      <h2>{job.title}</h2>
      <button onClick={() => setApplying(true)}>Apply</button>
      {applying && (
        <Suspense fallback={<p>Loading form…</p>}>       {/* inner boundary: only the form waits */}
          <ApplyPanel jobTitle={job.title} />
        </Suspense>
      )}
    </article>
  )
}

export function JobDetails({ jobId }: { jobId: string }) {
  return (
    <ErrorBoundary fallback={(error, reset) => (
      <div role="alert"><p>Couldn't load this job: {error.message}</p><button onClick={reset}>Retry</button></div>
    )}>
      <Suspense fallback={<p>Loading job…</p>}>
        <JobDetailsContent key={jobId} jobId={jobId} />   {/* new job → fresh state */}
      </Suspense>
    </ErrorBoundary>
  )
}
```
`ApplyPanel` is where the real multi-step form goes ([[TanStack Form Capstone - Multi-Step Job Application]]).

> [!tip] Start the request early
> "Ideally, Promises are created before rendering, such as in an event handler, a route loader, or a Server Component". Creating them lazily in render delays the request and can cause waterfalls.[^3] In the job board, [[_Next.js|Next.js]] or [[_TanStack Query|TanStack Query]] own this cache for real.

### 3. `lazy`: split code by component
`lazy(load)` is declared **outside** components. React calls `load` the first time you render the component, caches the result, and renders its `.default` export.[^4]

### 4. Keep old content during updates
If a boundary already shows content and then suspends again, the fallback comes back, **unless** the update came from `startTransition` or `useDeferredValue`. Then React keeps the old UI on screen.[^1] So: switching jobs inside a Transition keeps the previous job visible (with `isPending`) instead of flashing "Loading job…" ([[React Transitions and Deferred Values]]).

React also reveals suspended content "at most once every 300ms", grouping boundaries that become ready together.[^1]

### 5. Error Boundaries
"By default, if your application throws an error during rendering, React will remove its UI from the screen."[^2] An Error Boundary is a **class** component with `static getDerivedStateFromError` (switch to the fallback) and optionally `componentDidCatch` (log it). There's no Hook for this.[^2]

**In the jobs page** (`src/components/ErrorBoundary.tsx`: shared by all features)
```tsx
type Props = { fallback: (error: Error, reset: () => void) => ReactNode; children: ReactNode }
type State = { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }
  static getDerivedStateFromError(error: Error): State {
    return { error }                       // next render shows the fallback
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, info.componentStack) // e.g. send to Sentry
  }
  reset = () => this.setState({ error: null })
  render() {
    if (this.state.error) return this.props.fallback(this.state.error, this.reset)
    return this.props.children
  }
}
```
"You don't have to write the Error Boundary class yourself": the docs point to `react-error-boundary` (*no topic yet*).[^2] Error reporting itself belongs to [[_Sentry|Sentry]].

> [!warning] What Error Boundaries don't catch
> Errors in event handlers, server rendering, the boundary itself, and async code like `setTimeout`. Exception: errors thrown inside `startTransition` (and so Actions) **are** caught.[^2] Handle event-handler errors with `try`/`catch` and state.

> [!warning] Retry needs a new Promise
> `reset()` re-renders the children, but `fetchJob('nope')` returns the same cached, rejected Promise, so the error comes straight back (seen in the test below). A real retry must evict that cache entry first. This follows from the caching rule; the docs don't spell it out.

### 6. Browser-only parts: `use(browser())` (React 19.3)
A widget that needs `localStorage` or the user's time zone can't render meaningful HTML on the server. `use(browser())` (from `react-dom`) suspends during server rendering, so the closest Suspense fallback goes into the HTML, and returns `undefined` in the browser.[^5]
```tsx
function PostedInYourTimeZone({ postedAt }: { postedAt: string }) {
  use(browser())   // server: show the fallback; client: render normally
  return <time>{new Date(postedAt).toLocaleString()}</time>
}
```
It replaces the old `useState(false)` + `useEffect(() => setMounted(true))` trick, and it needs a Suspense boundary above it on the server.[^5]

## Gotchas

> [!warning] "A component was suspended by an uncached promise"
> `use(fetch('/api/jobs/1'))` creates a new Promise every render, so React shows the fallback forever. Cache it or create it outside render.[^3]

> [!warning] Suspended first renders lose their state
> "React does not preserve any state for renders that got suspended before they were able to mount for the first time." Keep state above the boundary.[^1]

> [!warning] Testing Suspense
> In React Testing Library, wrap the render in `await act(async () => { render(…) })`. Without it React warns "A component suspended inside an `act` scope, but the `act` call was not awaited" and the fallback never resolves.

## Check yourself

> [!question]- The details panel shows "Loading job…" forever. Most likely cause?
> The Promise passed to `use` is recreated on every render. Cache it per job id.

> [!question]- A click handler throws. Does the Error Boundary catch it?
> No. Event-handler errors aren't caught; use `try`/`catch` and state, or run it inside `startTransition`.

> [!question]- Why two Suspense boundaries in `JobDetails`?
> So loading the Apply form's code only replaces the form area, not the job you're reading.

> [!ai] Verified (2026-11-29, react 19.3.1, react-dom 19.3.1, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31 + Testing Library 16.3.3)
> Tests: `JobDetails` showed "Loading job…", then the heading "Backend Engineer"; clicking Apply loaded the `lazy` panel ("Apply for Backend Engineer"). For an unknown id, the Error Boundary showed "Couldn't load this job: Job nope not found" and `componentDidCatch` ran. The `act` warning text is real output from a failed first attempt.
> Clicking Retry with the cached rejected Promise showed the same error again. `PostedInYourTimeZone` rendered a `<time>` in jsdom, and `renderToReadableStream` (react-dom/server) put the fallback "local time…" in the HTML with no `<time>`, plus a "Switched to client rendering because a component requested it." marker.

## Related

[[React Transitions and Deferred Values]] · [[React Actions and Forms]] · [[React Reducers and Context]] (`use` with context) · [[_Next.js|Next.js]] · [[_TanStack Query|TanStack Query]] · [[_Sentry|Sentry]]

[^1]: [[src 2026-11-29 react docs]]: reference/Suspense (Props, Caveats, What activates a Suspense boundary)
[^2]: [[src 2026-11-29 react docs]]: reference/Component (Catching rendering errors with an Error Boundary)
[^3]: [[src 2026-11-29 react docs]]: reference/use (use(promise), Caveats, Caching Promises for Client Components)
[^4]: [[src 2026-11-29 react docs]]: reference/lazy
[^5]: [[src 2026-11-29 react docs]]: reference/use (use(browser())); blog React 19.3 (browser)

> [!lesson-nav] React · 11 of 12
> [[React Actions and Forms|← Previous]] · [[_React|Topic map]] · [[React Compiler|Next → Compiler]]
