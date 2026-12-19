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
aliases: [useState, re-rendering, render and commit, state snapshot, batching, updater function, lifting state up, key reset]
tags: [react, frontend, hooks, state]
---

# React State and Rendering

> [!abstract] In one breath
> `useState` gives a component memory: a value plus a setter. Calling the setter doesn't change the variable you have; it **queues a re-render**, and the next render gets the new value. React re-renders that component and its children, then patches only the DOM that changed.

## The story

Each job card needs a **Save** button that remembers whether it's saved. A normal `let saved = false` won't work: the function re-runs on every render and the variable starts over, and changing it doesn't tell React to redraw anything.
You need a value that survives re-renders *and* triggers one when it changes. That's state.

## The picture

```mermaid
sequenceDiagram
  participant U as User
  participant H as onClick handler
  participant R as React
  participant C as SaveJobButton()
  participant D as DOM
  U->>H: click
  H->>R: setSaved(true) (queued, not applied)
  Note over H: `saved` is still false here
  H-->>R: handler finishes
  R->>C: render: call the component again
  C-->>R: JSX with saved = true
  R->>D: commit: change only the button text
```
*Setting state queues a render. React batches every set call in the handler, then renders and commits once.*[^1][^2]

## How it works

### 1. Declare state
**Pattern**
```tsx
const [value, setValue] = useState(initial)   // call at the top level only
```

**In the jobs page** (`src/features/jobs/SaveJobButton.tsx`)
```tsx
export function SaveJobButton({ jobId }: { jobId: string }) {
  const [saved, setSaved] = useState(false)   // this card's own memory
  return (
    // each click: set state → React re-renders this button with the new `saved`
    <button aria-pressed={saved} onClick={() => setSaved(!saved)}>
      {saved ? 'Saved' : 'Save'}
    </button>
  )
}
```
State is local: two `SaveJobButton`s have two independent `saved` values.[^3]

### 2. Render, then commit
- **Trigger:** the initial render, or a state update in this component or an ancestor.
- **Render:** "React calling your components". On re-render React calls the component whose state changed, then everything it returns, recursively.
- **Commit:** React changes only the DOM nodes that differ.[^1]

> [!tip] A parent re-render re-renders its children
> By default every child re-renders too, even with identical props. That's usually fine. When it isn't, see [[React Memoization]] and [[React Compiler]].[^1]

### 3. State is a snapshot
Inside one render, `saved` is a constant. "Setting state only changes it for the *next* render."[^2]

**In the jobs page:** a views counter that tries to add 3.
```tsx
function addThreeWrong() {
  setViews(views + 1)   // views is 0 in this render → set to 1
  setViews(views + 1)   // still 0 → set to 1
  setViews(views + 1)   // still 0 → result: 1
}
function addThreeRight() {
  setViews((v) => v + 1) // updater function: gets the pending value
  setViews((v) => v + 1)
  setViews((v) => v + 1) // → +3
}
```
An **updater function** (`v => v + 1`) is queued and applied in order during the next render.[^4] Use it whenever the next value depends on the previous one.

### 4. Batching and bail-outs
- React "updates the screen **after all the event handlers have run**", so five `set` calls in one click cause one render.[^4]
- If the new value is `Object.is`-equal to the current one, React skips re-rendering.[^4]

### 5. Update objects and arrays by copying
State must be treated as immutable. Mutating it (`saved.push(id)`) keeps the same reference, so the `Object.is` check says "nothing changed".[^5]

```tsx
setSavedIds((prev) => [...prev, id])                // add
setSavedIds((prev) => prev.filter((x) => x !== id)) // remove
setFilters((prev) => ({ ...prev, remoteOnly: true })) // change one field
```

### 6. Where state lives: position and `key`
React stores state by the component's **position in the tree**, not inside the function.[^3] Same component at the same spot keeps its state; a different `key` makes React treat it as a brand-new component and reset it.

**In the jobs page:** the details panel shows one job at a time. Switching jobs should reset its "Apply form open?" state.
```tsx
<JobDetails key={selectedJobId} jobId={selectedJobId} /> {/* new id → fresh state */}
```

### 7. Sharing state: lift it up
Two siblings that need the same value (the list's stars and the "3 saved" header) can't read each other's state. Move it to their closest common parent and pass it down as props.[^6] When many levels need it, use context ([[React Reducers and Context]]).

## Gotchas

> [!warning] "I set state but `console.log` shows the old value"
> Expected: the variable is this render's snapshot. Read the new value in the next render, or compute it first (`const next = !saved; setSaved(next)`).[^4]

> [!warning] Strict Mode calls things twice in development
> Component bodies, initializers and updater functions run twice in dev to expose impure code. One result is ignored, and production runs once.[^4]

> [!warning] Don't copy props into state
> `useState(job.title)` only reads `job.title` on the first render ("This argument is ignored after the initial render"). Compute from props during render instead.[^4]

## Check yourself

> [!question]- Why does `setViews(views + 1)` three times only add 1?
> Each call reads the same snapshot `views`. Use the updater form `setViews(v => v + 1)`.

> [!question]- You `push` into a state array and the UI doesn't update. Why?
> The array reference didn't change, so React's `Object.is` check skips the render. Create a new array.

> [!question]- How do you reset a component's state when the selected job changes?
> Give it `key={jobId}`. A new key is a new component instance.

> [!ai] Verified (2026-11-29, react 19.3.1, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31 + Testing Library 16.3.3)
> `SaveJobButton` toggled to "Saved" with `aria-pressed="true"` in a test. The counter really showed `1` after "wrong +3" and `4` after "right +3".
> The `key` reset pattern is from the docs and used by `JobDetails` (tested in [[React Suspense and Error Boundaries]]).

## Related

[[React Components and Props]] · [[React Reducers and Context]] · [[React Memoization]] · [[React Effects]] · [[_Zustand|Zustand]] (app-wide state outside React) · [[_nuqs|nuqs]] (state in the URL)

[^1]: [[src 2026-11-29 react docs]]: learn/render-and-commit
[^2]: [[src 2026-11-29 react docs]]: learn/state-as-a-snapshot
[^3]: [[src 2026-11-29 react docs]]: learn/preserving-and-resetting-state
[^4]: [[src 2026-11-29 react docs]]: reference/useState (Parameters, Caveats, Troubleshooting)
[^5]: [[src 2026-11-29 react docs]]: learn/updating-objects-in-state, learn/updating-arrays-in-state
[^6]: [[src 2026-11-29 react docs]]: learn/sharing-state-between-components

> [!lesson-nav] React · 3 of 12
> [[React Components and Props|← Previous]] · [[_React|Topic map]] · [[React Reducers and Context|Next → Reducers and Context]]
