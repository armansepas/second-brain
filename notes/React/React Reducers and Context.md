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
aliases: [useReducer, useContext, createContext, context provider, reducer, dispatch, prop drilling]
tags: [react, frontend, hooks, state]
---

# React Reducers and Context

> [!abstract] In one breath
> `useReducer` moves update logic out of event handlers into one pure function `(state, action) → next state`. Context (`createContext` + a provider + `useContext`) hands a value to any component below it without passing props through every level. Together they give a feature its own small store.

## The story

The **filter panel** has "Remote only", seniority, tags and a Reset button. With `useState` the update logic gets scattered across five handlers, each copying the filter object a bit differently.
Then the **saved jobs** list is needed in the header ("3 saved"), on every card (the ★) and in the Saved tab. Passing `savedIds` down through `Page → List → Card` (**prop drilling**) clutters every component in between.

## The picture

```mermaid
flowchart TD
  subgraph provider["SavedJobsProvider: useReducer(savedReducer, [])"]
    direction TB
    S[("saved: string[]")]
    DP["dispatch"]
  end
  S -- "SavedJobsContext" --> H["Header: useSavedJobs()"]
  S -- "SavedJobsContext" --> C["JobCard ★: useSavedJobs()"]
  DP -- "SavedJobsDispatchContext" --> B["SaveJobButton: useSavedJobsDispatch()"]
  B -. "dispatch({ type: 'toggled', jobId })" .-> provider
```
*State and dispatch live at the top. Any component below reads them through context, with no props in between.*[^1]

## How it works

### 1. A reducer holds the update rules
**Pattern**
```tsx
function reducer(state: State, action: Action): State { /* pure: return the next state */ }
const [state, dispatch] = useReducer(reducer, initialState)
dispatch({ type: 'something_happened' })   // describe WHAT happened, not how to change it
```
The reducer "must be pure, should take the state and action as arguments, and should return the next state".[^2] Like `set`, `dispatch` only changes state for the next render, and an `Object.is`-equal result skips the re-render.[^2]

**In the jobs page** (`src/features/jobs/filters.ts`: plain TS, no React, so it's easy to unit test)
```tsx
export type Filters = { remoteOnly: boolean; seniority: Seniority | 'any'; tags: string[] }
export type FilterAction =
  | { type: 'toggled_remote' }
  | { type: 'set_seniority'; seniority: Filters['seniority'] }
  | { type: 'toggled_tag'; tag: string }
  | { type: 'reset' }

export function filtersReducer(state: Filters, action: FilterAction): Filters {
  switch (action.type) {
    case 'toggled_remote':
      return { ...state, remoteOnly: !state.remoteOnly }       // copy, never mutate
    case 'set_seniority':
      return { ...state, seniority: action.seniority }
    case 'toggled_tag':
      return { ...state, tags: state.tags.includes(action.tag)
        ? state.tags.filter((t) => t !== action.tag)            // remove → new array
        : [...state.tags, action.tag] }                         // add → new array
    case 'reset':
      return initialFilters
  }
}
```
The union type makes TypeScript check every `dispatch` call and every `case`.

```tsx
// src/features/jobs/FilterPanel.tsx
const [filters, dispatch] = useReducer(filtersReducer, initialFilters)
const visible = applyFilters(JOBS, filters)   // derived during render, not stored
// …
<button onClick={() => dispatch({ type: 'toggled_tag', tag: 'react' })}>react</button>
```

| `useState` | `useReducer` |
|---|---|
| one or two independent values | several values that change together |
| logic is one line per handler | the same transitions come from many places |
| hard to test separately | the reducer is a pure function you test without React |

[^3]

### 2. Context passes a value down the tree
1. `createContext(default)` outside any component.
2. Render `<SomeContext value={…}>` above the readers. Since React 19 the context itself is the provider; `<SomeContext.Provider>` is the legacy form.[^4]
3. Call `useContext(SomeContext)` below. It returns the value of the **closest** provider above, or the default if there is none.[^5]

**In the jobs page** (`src/features/jobs/SavedJobsContext.tsx`)
```tsx
// Two contexts: components that only dispatch don't re-render when the list changes
const SavedJobsContext = createContext<string[] | null>(null)
const SavedJobsDispatchContext = createContext<Dispatch<SavedAction> | null>(null)

export function SavedJobsProvider({ children }: { children: ReactNode }) {
  const [saved, dispatch] = useReducer(savedReducer, [])
  return (
    <SavedJobsContext value={saved}>
      <SavedJobsDispatchContext value={dispatch}>{children}</SavedJobsDispatchContext>
    </SavedJobsContext>
  )
}

// Custom hooks hide the context and fail loudly outside the provider
export function useSavedJobs() {
  const saved = useContext(SavedJobsContext)
  if (saved === null) throw new Error('useSavedJobs must be used inside <SavedJobsProvider>')
  return saved
}
```
Splitting state and dispatch into two contexts is the pattern from "Scaling Up with Reducer and Context".[^1] `dispatch` has a stable identity, so its context value never changes.[^2]

### 3. `use(Context)`: the flexible reader
`use(SomeContext)` returns the same value as `useContext`, but may be called inside `if` and loops.[^6]
```tsx
export function useSavedJobsDispatch() {
  const dispatch = use(SavedJobsDispatchContext)   // same result as useContext here
  if (dispatch === null) throw new Error('useSavedJobsDispatch must be used inside <SavedJobsProvider>')
  return dispatch
}
```

## Use it when / skip it when

| Use context when | Skip it when |
|---|---|
| many components at different depths need it (theme, current user, saved jobs) | only a child or grandchild needs it: pass props |
| the value changes rarely | it changes on every keystroke across a big tree |
| it's scoped to a subtree | it's global app state with many writers: consider [[_Zustand\|Zustand]] |

## Gotchas

> [!warning] Every reader re-renders when the value changes
> React re-renders all components using the context from the provider down, and "Skipping re-renders with `memo` does not prevent the children receiving fresh context values."[^5] Keep the value small, or split it (as above).

> [!warning] The provider must be *above* the reader
> A `useContext` call isn't affected by a provider returned from the *same* component.[^5]

> [!warning] A new object every render re-renders every reader
> `<Ctx value={{ saved, dispatch }}>` creates a new object each render. Pass stable values, split contexts, or let [[React Compiler]] memoize it.

## Check yourself

> [!question]- What must a reducer never do?
> Mutate state, fetch, or have any side effect. It only computes the next state.

> [!question]- `useSavedJobs()` returns the default `null`. Why?
> No `<SavedJobsContext value=…>` is above the component in the tree.

> [!question]- Why put `dispatch` in its own context?
> Its identity is stable, so components that only dispatch never re-render when the saved list changes.

> [!ai] Verified (2026-11-29, react 19.3.1, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31)
> The reducer, provider and hooks pass `tsc --strict`. Tests: the reducer returned new objects and left the input untouched; "Remote only" filtered 3 jobs to 2 and Reset brought back 3; the provider + `use`/`useContext` hooks showed "1 saved" after a dispatch; outside the provider the hook threw the error message above.

## Related

[[React State and Rendering]] · [[React Rules of Hooks and Custom Hooks]] · [[React Memoization]] · [[React Suspense and Error Boundaries]] (`use` with Promises) · [[_Zustand|Zustand]] · [[_TypeScript|TypeScript]]

[^1]: [[src 2026-11-29 react docs]]: learn/scaling-up-with-reducer-and-context, learn/passing-data-deeply-with-context
[^2]: [[src 2026-11-29 react docs]]: reference/useReducer
[^3]: [[src 2026-11-29 react docs]]: learn/extracting-state-logic-into-a-reducer (comparing useState and useReducer)
[^4]: [[src 2026-11-29 react docs]]: reference/createContext
[^5]: [[src 2026-11-29 react docs]]: reference/useContext (Returns, Caveats)
[^6]: [[src 2026-11-29 react docs]]: reference/use

> [!lesson-nav] React · 4 of 12
> [[React State and Rendering|← Previous]] · [[_React|Topic map]] · [[React Effects|Next → Effects]]
