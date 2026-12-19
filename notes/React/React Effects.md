---
type: concept
status: draft
sources: ["[[src 2026-11-29 react docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [useEffect, useLayoutEffect, useInsertionEffect, useEffectEvent, Effect Event, dependencies array, cleanup function, you might not need an effect]
tags: [react, frontend, hooks, effects]
---

# React Effects

> [!abstract] In one breath
> An **Effect** keeps a component in sync with something *outside* React (a socket, a browser API, a widget). `useEffect(setup, deps)` runs after commit, re-runs when a dependency changes (cleanup first), and cleans up on unmount. If nothing external is involved, you probably don't need one.

## The story

The job details panel shows a live "New job at this company" badge. That needs a connection to the company's alerts channel (think WebSocket): open it when the panel shows company `c1`, close it when the user switches to `c2` or leaves.
That's not caused by any one click. It's caused by *being on screen with this `companyId`*. Event handlers can't express that; Effects can.

## The picture

```mermaid
sequenceDiagram
  participant R as React
  participant E as Effect (companyId)
  participant X as Alerts channel
  R->>R: render + commit (companyId = c1)
  R->>E: setup
  E->>X: connect c1
  Note over R: re-render, muted changed → deps same → nothing
  R->>R: re-render (companyId = c2)
  R->>E: cleanup (old values)
  E->>X: disconnect c1
  R->>E: setup (new values)
  E->>X: connect c2
  R->>E: unmount → cleanup
  E->>X: disconnect c2
```
*After every commit with changed dependencies, React runs the old cleanup, then the new setup. Unmount runs the last cleanup.*[^1]

## How it works

### 1. Setup, cleanup, dependencies
**Pattern**
```tsx
useEffect(() => {
  const conn = connect(thing)      // setup: start syncing
  return () => conn.disconnect()   // cleanup: undo exactly what setup did
}, [thing])                        // every reactive value the setup reads
```
**Reactive values** are props, state, and anything declared in the component body. The linter checks that all of them are listed.[^1]

| Dependencies | The Effect runs… |
|---|---|
| `[a, b]` | after the first commit, then after any commit where `a` or `b` changed (`Object.is`) |
| `[]` | after the first commit only |
| omitted | after every commit |

[^1]

### 2. In the jobs page: the alerts channel
`src/features/jobs/CompanyAlerts.tsx`. `createAlertsConnection` is a stand-in for a real socket client.
```tsx
export function CompanyAlerts({ companyId, muted }: { companyId: string; muted: boolean }) {
  const [latest, setLatest] = useState<string | null>(null)

  // Effect Event: reads the latest `muted`, but is NOT a dependency
  const onNewJob = useEffectEvent((title: string) => {
    if (!muted) setLatest(title)
  })

  useEffect(() => {
    const conn = createAlertsConnection(companyId)
    conn.on('job', (title) => onNewJob(title))
    conn.connect()
    return () => conn.disconnect()          // cleanup mirrors setup
  }, [companyId]) // reconnect when the company changes, not when `muted` flips

  return <p role="status">{latest ? `New: ${latest}` : 'No new jobs yet'}</p>
}
```

### 3. `useEffectEvent`: the non-reactive part
Without it, reading `muted` inside the Effect forces `muted` into the deps, and toggling mute would **reconnect** the socket. An **Effect Event** "always 'see[s]' the latest values from render … without re-synchronizing your Effect".[^2] Stable since React 19.2.[^3]

Rules: call it only from inside Effects (or other Effect Events) of the same component, never during render, never pass it to other components, and never list it as a dependency. Its identity changes every render on purpose.[^2]

> [!warning] Not a lint silencer
> "Do not use `useEffectEvent` to avoid specifying dependencies in your Effect's dependency array."[^2] Use it only for logic that's truly an *event* fired from an Effect (log, notify, show a toast).

### 4. Fetching in an Effect: guard against races
Typing "fr" then "front" starts two requests, and the old one may answer last. The cleanup flips a flag so stale responses are dropped.[^4]
```tsx
// src/features/jobs/useJobSearch.ts
useEffect(() => {
  let ignore = false                      // is this run still current?
  search(query).then((jobs) => {
    if (!ignore) setResults(jobs)         // drop answers for an old query
  })
  return () => { ignore = true }          // runs before the next query's setup
}, [query, search])
```
> [!tip] Prefer a data library or framework
> The docs: frameworks "provide more efficient built-in data fetching mechanisms than fetching data in Effects" (caching, no waterfalls, server rendering).[^4] For the job board that's [[_TanStack Query|TanStack Query]] or [[_Next.js|Next.js]], or `use` + Suspense ([[React Suspense and Error Boundaries]]).

### 5. Timing: three flavors of Effect

```mermaid
flowchart TB
  R["render"] --> I["useInsertionEffect<br/>(inject styles; DOM may<br/>not be updated yet)"]
  I --> D["DOM updated"]
  D --> L["useLayoutEffect<br/>(before paint, blocks it)"]
  L --> P["browser paints"]
  P --> E["useEffect<br/>(usually after paint)"]
```
*Insertion → layout → paint → passive. Use the latest one that works.*[^5]

| Hook | Runs | Use it for |
|---|---|---|
| `useEffect` | usually after paint | almost everything: subscriptions, sockets, timers, analytics |
| `useLayoutEffect` | after DOM changes, **before** paint; blocks painting | measuring layout to avoid a visible flicker |
| `useInsertionEffect` | before any layout Effects; refs not attached; can't set state; may run before or after the DOM update | CSS-in-JS libraries injecting `<style>` tags |

[^5]

**In the jobs page:** a salary tooltip must sit above its anchor, which needs its own height first.
```tsx
// src/features/jobs/SalaryTooltip.tsx
const ref = useRef<HTMLDivElement>(null)
const [height, setHeight] = useState(0)
useLayoutEffect(() => {
  setHeight(ref.current!.getBoundingClientRect().height) // DOM exists, not painted yet
}, [text])
return <div ref={ref} role="tooltip" style={{ position: 'absolute', top: anchorTop - height }}>{text}</div>
```
The user never sees the tooltip in the wrong spot, because the re-render with the right `top` happens before paint.[^5]

## You might not need an Effect

| Temptation | Do this instead |
|---|---|
| Effect sets state computed from props/state (`filtered` list) | compute it during render |
| Effect resets state when a prop changes | give the component a `key` |
| Effect sends the POST after "Apply" is clicked | do it in the click handler |
| Effect reads a browser store (online status) | `useSyncExternalStore` ([[React Rules of Hooks and Custom Hooks]]) |
| Effect caches an expensive value | `useMemo` ([[React Memoization]]) |

[^4]

The lint rule `set-state-in-effect` flags the first case: "Calling setState synchronously within an effect can trigger cascading renders".[^6]

## Gotchas

> [!warning] It runs twice in development
> Strict Mode adds one extra setup + cleanup before the real setup, to prove your cleanup mirrors your setup. Fix the cleanup, don't fight the double run.[^1]

> [!warning] Effects don't run on the server
> Server rendering skips all Effects, so content needed in the first HTML can't come from one.[^1]

> [!warning] Object and function dependencies re-run the Effect every render
> An object created in the component body is new each render. Move it inside the Effect, or out of the component.[^1]

## Check yourself

> [!question]- Toggling "mute" reconnects the socket. How do you fix it without lying to the linter?
> Move the code that reads `muted` into a `useEffectEvent` and call it from the Effect. `muted` leaves the deps.

> [!question]- In dev you see connect, disconnect, connect. Bug?
> No. That's Strict Mode's extra setup + cleanup cycle.

> [!question]- When is `useLayoutEffect` worth it?
> When you must measure the DOM and re-render before the user sees a flicker. Otherwise use `useEffect`, because layout Effects block paint.

> [!ai] Verified (2026-11-29, react 19.3.1, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31, eslint-plugin-react-hooks 7.1.1)
> Real test output for `CompanyAlerts`: the log was `connect c1`, then no reconnect when `muted` changed, then `disconnect c1`, `connect c2`, and `disconnect c2` on unmount. With `muted` true an alert was ignored, and after unmuting it showed "New: Frontend Engineer". Inside `<StrictMode>` the log was `["connect c1","disconnect c1","connect c1"]`.
> The race test resolved "front" first and "fr" last; the screen kept "Frontend Engineer". `SalaryTooltip` rendered (jsdom has no layout, so height was 0). The lint message quoted is real ESLint output on a bad example.

## Related

[[React Refs and the DOM]] · [[React Rules of Hooks and Custom Hooks]] · [[React State and Rendering]] · [[_TanStack Query|TanStack Query]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 react docs]]: reference/useEffect (Parameters, Caveats)
[^2]: [[src 2026-11-29 react docs]]: reference/useEffectEvent
[^3]: [[src 2026-11-29 react docs]]: blog React 19.2 (useEffectEvent)
[^4]: [[src 2026-11-29 react docs]]: learn/you-might-not-need-an-effect
[^5]: [[src 2026-11-29 react docs]]: reference/hooks (Effect Hooks), reference/useLayoutEffect, reference/useInsertionEffect
[^6]: [[src 2026-11-29 react docs]]: reference/eslint-plugin-react-hooks (set-state-in-effect)

> [!lesson-nav] React · 5 of 12
> [[React Reducers and Context|← Previous]] · [[_React|Topic map]] · [[React Refs and the DOM|Next → Refs and the DOM]]
