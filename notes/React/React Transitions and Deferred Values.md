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
aliases: [useTransition, startTransition, useDeferredValue, Transition, isPending, Activity, concurrent rendering, non-blocking update]
tags: [react, frontend, hooks, performance, concurrency]
---

# React Transitions and Deferred Values

> [!abstract] In one breath
> Some updates are urgent (the letter you typed must appear now) and some can wait (the 2,000-card list). A **Transition** marks an update as non-blocking, so urgent updates can interrupt it: `useTransition` when you own the `set` call, `useDeferredValue` when you only have the value. `<Activity>` hides a tab without losing its state.

## The story

Typing "front" in the jobs search re-filters and re-renders a huge list on every keystroke. On a slow phone the input itself freezes: letters show up in bursts.
Switching between the **All / Saved / Applied** tabs has the same problem, plus the Saved tab forgets its scroll position and expanded cards every time you leave it.

## The picture

```mermaid
sequenceDiagram
  participant U as User
  participant R as React
  U->>R: types "f" → setQuery("f")
  R->>R: urgent render: input shows "f", list keeps old deferredQuery
  R->>R: background render with deferredQuery = "f" (interruptible)
  U->>R: types "r" before it finishes
  R--xR: abandon the "f" background render
  R->>R: urgent render: input shows "fr"
  R->>R: background render with "fr" → commit
```
*The input always updates first. The list catches up when React has time, and stale work is thrown away.*[^1]

## How it works

### 1. `useDeferredValue`: let part of the UI lag
**Pattern**
```tsx
const deferred = useDeferredValue(value)   // old value first, new value in a background render
const isStale = value !== deferred         // true while the background render is pending
```
During an update React "will first attempt a re-render with the old value … and then try another re-render in the background with the new value".[^1]

**In the jobs page** (`src/features/jobs/JobSearchPage.tsx`)
```tsx
const [query, setQuery] = useState('')
const deferredQuery = useDeferredValue(query)  // the list lags; the input never does
const isStale = query !== deferredQuery
// …
<SearchInput value={query} onChange={setQuery} />            {/* urgent */}
<div style={{ opacity: isStale ? 0.5 : 1 }}>                   {/* dim while catching up */}
  <SearchResults query={deferredQuery} onSave={handleSave} />  {/* memo'd: see below */}
</div>
```
> [!warning] Pair it with `memo`
> The urgent render re-runs `JobSearchPage` with the *old* `deferredQuery`. Only a `memo` child (or [[React Compiler]]) can skip re-rendering the slow list in that pass ([[React Memoization]]).

| `useDeferredValue` | debounce / throttle |
|---|---|
| no fixed delay: fast devices update almost instantly | you pick a delay (300 ms) for everyone |
| background render is interruptible | the render, once started, blocks |
| doesn't reduce network requests | does reduce requests |

[^1]

### 2. `useTransition`: mark your own update as non-blocking
**Pattern**
```tsx
const [isPending, startTransition] = useTransition()
startTransition(() => { setTab(next) })   // the updates inside become a Transition
```
`isPending` is `true` until the Transition's render commits.[^2] The function you pass runs **immediately**; only state updates made synchronously inside it are marked.[^2]

**In the jobs page** (`src/features/jobs/JobTabs.tsx`)
```tsx
export function JobTabs({ panels }: { panels: Record<Tab, ReactNode> }) {
  const [tab, setTab] = useState<Tab>('all')
  const [isPending, startTransition] = useTransition()
  function selectTab(next: Tab) {
    startTransition(() => setTab(next))   // a slow tab can't freeze the buttons
  }
  return (
    <>
      <nav>
        {TABS.map((t) => <button key={t} aria-current={t === tab} onClick={() => selectTab(t)}>{t}</button>)}
        {isPending && <span>Loading…</span>}
      </nav>
      {TABS.map((t) => (
        <Activity key={t} mode={t === tab ? 'visible' : 'hidden'}>{panels[t]}</Activity>
      ))}
    </>
  )
}
```
Above the component: `const TABS = ['all', 'saved', 'applied'] as const` and `type Tab = (typeof TABS)[number]`.

### 3. `<Activity>`: hide without unmounting (React 19.2)
A hidden Activity sets `display: none` on its children and destroys their Effects. When it becomes visible again, the children come back "with their previous state restored" and their Effects re-created. Hidden children still re-render at a lower priority.[^3]

| Conditional `{tab === 'saved' && <Saved/>}` | `<Activity mode=…>` |
|---|---|
| state and DOM thrown away on leave | state and DOM kept, just hidden |
| Effects cleaned up | Effects cleaned up too (no hidden subscriptions) |
| nothing rendered while hidden | renders in the background, so switching back is instant |

### 4. Which one?

```mermaid
flowchart TD
  Q{"Do you call the set function yourself?"}
  Q -- "yes (tab click, filter change)" --> T["useTransition / startTransition"]
  Q -- "no, it's a prop or hook value" --> D["useDeferredValue"]
  T --> X{"Need isPending?"}
  X -- "yes" --> UT["useTransition()"]
  X -- "no, or outside a component" --> ST["startTransition from 'react'"]
```
*From the caveats: wrap an update only if you own its `set` function, otherwise defer the value.*[^2][^4]

## Gotchas

> [!warning] Never use a Transition for the input's own value
> "Transition updates can't be used to control text inputs."[^2] Keep `setQuery` urgent and defer the *list* instead.

> [!warning] Updates after `await` need another `startTransition`
> In `startTransition(async () => { await save(); setX(1) })`, `setX` is not a Transition. Wrap it again: `startTransition(() => setX(1))`. The docs call this a known limitation.[^2]

> [!warning] Transitions don't re-show Suspense fallbacks
> If content is already visible and a Transition makes it suspend, React keeps the old UI instead of the spinner.[^5] Good for tabs, see [[React Suspense and Error Boundaries]].

> [!conflict] Do multiple Transitions get batched?
> [[src 2026-11-29 react docs]] reference/useTransition (docs commit `15653c0f9b`) says: "If there are multiple ongoing Transitions, React currently batches them together."
> The same source's CHANGELOG for **19.3.0** (newer) says: "Transitions now render independently instead of being entangled into a single render, so a slow transition no longer holds up unrelated ones."
> The changelog is likely right for 19.3.x and the reference page not yet updated. Not tested here; please confirm.

## Check yourself

> [!question]- Search typing freezes on a big list. `useTransition` or `useDeferredValue`?
> `useDeferredValue` on the query (plus `memo` on the list). The input value itself can't be a Transition.

> [!question]- What does `isPending` tell you?
> That a Transition you started hasn't committed yet: show a subtle spinner, keep the old UI.

> [!question]- Leaving the Saved tab loses its expanded cards. Fix?
> Render each tab inside `<Activity mode={visible ? 'visible' : 'hidden'}>` instead of unmounting it.

> [!ai] Verified (2026-11-29, react 19.3.1, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31 + Testing Library 16.3.3)
> In tests, typing "front" showed 1 matching card, and the memo'd list rendered once for that keystroke (the urgent pass was skipped). For `JobTabs`: a counter in the All tab went to 1, switching to Saved set the All panel's button to `display: none` (still mounted), and switching back showed it again with the count still 1.
> jsdom can't show real interruption timing; the sequence diagram follows the docs, not a measurement.

## Related

[[React Memoization]] · [[React Suspense and Error Boundaries]] · [[React Actions and Forms]] (Actions are Transitions) · [[React State and Rendering]]

[^1]: [[src 2026-11-29 react docs]]: reference/useDeferredValue (Returns, Caveats, deferring vs debouncing)
[^2]: [[src 2026-11-29 react docs]]: reference/useTransition (startTransition, Caveats, Troubleshooting)
[^3]: [[src 2026-11-29 react docs]]: reference/Activity; blog React 19.2
[^4]: [[src 2026-11-29 react docs]]: reference/startTransition (Caveats)
[^5]: [[src 2026-11-29 react docs]]: reference/Suspense (Caveats)

> [!lesson-nav] React · 9 of 12
> [[React Memoization|← Previous]] · [[_React|Topic map]] · [[React Actions and Forms|Next → Actions and Forms]]
