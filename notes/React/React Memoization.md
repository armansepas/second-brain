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
aliases: [useMemo, useCallback, React.memo, memo, memoization, skip re-render]
tags: [react, frontend, hooks, performance]
---

# React Memoization

> [!abstract] In one breath
> Memoization means "reuse last render's result if the inputs didn't change". `useMemo` caches a value, `useCallback` caches a function, and `memo(Component)` skips re-rendering a child whose props are all `Object.is`-equal. They're performance tools only, and with [[React Compiler]] you rarely write them by hand.

## The story

The jobs page holds the search query and the saved ids in `JobSearchPage`. Clicking **Save** on one card updates `savedIds`… and React re-renders the whole page, including the long, slow results list, even though the search didn't change.
On a fast laptop nobody notices. On a cheap phone with 2,000 jobs, every Save click stutters.

## The picture

```mermaid
flowchart TD
  P["JobSearchPage re-renders<br/>(savedIds changed)"] --> Q{"SearchResults is memo()'d.<br/>Are all props Object.is-equal?"}
  Q -- "query: same string ✓<br/>onSave: useCallback, same fn ✓" --> S["Skip: reuse last output"]
  Q -- "onSave: new arrow fn each render ✗" --> R["Re-render the slow list"]
```
*`memo` only helps if every prop is stable. One inline function or object breaks it.*[^1]

## How it works

### 1. `memo`: skip a child's re-render
**Pattern**
```tsx
const Child = memo(function Child(props: Props) { /* … */ }) // compares each prop with Object.is
```
"Memoization is a performance optimization, not a guarantee": React may still re-render it.[^1] And a memoized child still re-renders when context it reads changes.[^2]

### 2. `useCallback`: keep a function's identity
Each render creates new functions. To a `memo` child, a new function is a changed prop. `useCallback(fn, deps)` returns the *same* function until a dependency changes.[^3] React doesn't call it for you.

### 3. In the jobs page: both together
`src/features/jobs/JobSearchPage.tsx`
```tsx
const SearchResults = memo(function SearchResults({ query, onSave }: {
  query: string
  onSave: (id: string) => void
}) {
  const q = query.toLowerCase()
  const hits = JOBS.filter((j) => j.title.toLowerCase().includes(q))
  return <section>{hits.map((job) => (
    <JobCard key={job.id} job={job}><button onClick={() => onSave(job.id)}>Save</button></JobCard>
  ))}</section>
})

export function JobSearchPage() {
  const [query, setQuery] = useState('')
  const [savedIds, setSavedIds] = useState<string[]>([])
  // same function every render, so memo(SearchResults) can skip
  const handleSave = useCallback((id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev : [...prev, id])) // updater: no savedIds dep
  }, [])
  // …
  return <SearchResults query={query} onSave={handleSave} />
}
```
The updater form keeps `savedIds` out of the deps, so `handleSave` never changes.

### 4. `useMemo`: cache a calculation
**Pattern**
```tsx
const value = useMemo(() => compute(a, b), [a, b])  // re-computes only when a or b changes
```

**In the jobs page:** the admin salary widget averages thousands of salaries (`src/features/jobs/SalaryStats.tsx`).
```tsx
export function SalaryStats({ jobs, currency }: { jobs: Job[]; currency: string }) {
  const avg = useMemo(() => {
    const inCur = jobs.filter((j) => j.currency === currency)
    return inCur.length
      ? Math.round(inCur.reduce((s, j) => s + (j.salaryMin + j.salaryMax) / 2, 0) / inCur.length)
      : 0
  }, [jobs, currency]) // a parent re-render with the same jobs reuses the number
  return <p>Average {currency}: {avg}</p>
}
```

### 5. Is it worth it? Measure first
Wrap the calculation in `console.time` / `console.timeEnd`. If it "adds up to a significant amount (say, `1ms` or more), it might make sense to memoize".[^4]
For apps where "most interactions are coarse (like replacing a page or an entire section), memoization is usually unnecessary".[^4]

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| a measured calculation takes ≥ 1 ms per render | it's a cheap `.filter` over 20 items |
| a `memo` child or a hook dependency needs a stable function/object | nobody compares the identity |
| React Compiler isn't enabled | **React Compiler is on**: it memoizes for you |

[^4][^5]

## Gotchas

> [!warning] Your code must work without it
> "**You should only rely on `useMemo` as a performance optimization.** If your code doesn't work without it, find the underlying problem".[^4] React can drop the cache (for example when a component suspends on first mount).

> [!warning] An inline arrow breaks memo
> `<Item onClick={() => handleClick(item)} />` makes a new function each render, so a `memo` `Item` always re-renders, even if `handleClick` is a `useCallback`. The compiler docs use exactly this as their example of hand-memoization gone wrong.[^5]

> [!tip] Fix the structure before memoizing
> The docs' list: "Prefer local state and don't lift state up any further than necessary", and when a component wraps others, "let it accept JSX as children" so its own state changes don't re-render them.[^4]

## Check yourself

> [!question]- `memo(JobCard)` still re-renders on every parent render. First thing to check?
> Whether a prop is a new object or function each render (inline `onSave={() => …}`, `style={{…}}`).

> [!question]- `useMemo` vs `useCallback`?
> `useMemo(() => value)` caches the *result* of calling the function; `useCallback(fn)` caches the *function itself*.

> [!question]- You turned on React Compiler. Delete all existing `useMemo` calls?
> No. The docs say to leave existing memoization in place or test carefully before removing it.

> [!ai] Verified (2026-11-29, react 19.3.1, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31)
> The page and `SalaryStats` pass `tsc --strict`. A render counter in the test proved it: after a search, clicking Save updated "Saved: 1" while `SearchResults` rendered **zero** extra times (same `query`, same `handleSave`).

## Related

[[React Compiler]] · [[React State and Rendering]] · [[React Transitions and Deferred Values]] · [[React Reducers and Context]]

[^1]: [[src 2026-11-29 react docs]]: reference/memo
[^2]: [[src 2026-11-29 react docs]]: reference/useContext (Caveats)
[^3]: [[src 2026-11-29 react docs]]: reference/useCallback
[^4]: [[src 2026-11-29 react docs]]: reference/useMemo (Caveats; How to tell if a calculation is expensive; Should you add useMemo everywhere?)
[^5]: [[src 2026-11-29 react docs]]: learn/react-compiler/introduction; reference/memo (Do I still need React.memo if I use React Compiler?)

> [!lesson-nav] React · 8 of 12
> [[React Rules of Hooks and Custom Hooks|← Previous]] · [[_React|Topic map]] · [[React Transitions and Deferred Values|Next → Transitions and Deferred Values]]
