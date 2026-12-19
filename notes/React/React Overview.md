---
type: concept
status: draft
sources: ["[[src 2026-11-29 react docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior]
aliases: [What is React, React hooks list, React versions]
tags: [react, frontend]
---

# React Overview

> [!abstract] In one breath
> React builds a UI out of **components**: functions that take data and return what the screen should show. You never edit the DOM by hand; you change **state**, and React re-runs your components and updates only what differs.

## The story

You're building the **job board's jobs page** for candidates: a search box, filters, a list of job cards with a Save button, and a details panel with an Apply button.
Done by hand with DOM calls, every click means remembering which cards, counters and badges to patch. Miss one and the page lies ("3 saved" while 4 stars show).
React flips it around: you describe the page *for a given state*, and React keeps the screen in sync.

## The picture

```mermaid
flowchart LR
  E["User event<br/>(click, typing)"] --> S["set state"]
  S --> R["Render:<br/>React calls your components"]
  R --> C["Commit:<br/>React patches only the changed DOM"]
  C --> P["Browser paints"]
  P --> E
```
*The whole loop: an event sets state, React re-renders, and it changes only the DOM nodes that differ.*[^1]

## How it works

### 1. Components describe the screen
A component is a JavaScript function whose name starts with a capital letter and which returns JSX (HTML-like markup inside JavaScript).[^2]

```tsx
// src/features/jobs/JobCard.tsx — one card, given one job
export function JobCard({ job }: { job: Job }) {
  return <article><h3>{job.title}</h3><p>{job.location}</p></article>
}
```
Full version: [[React Components and Props]].

### 2. The jobs page is a tree of components

```mermaid
flowchart TD
  App["App"] --> P["SavedJobsProvider<br/>(context)"]
  P --> Page["JobSearchPage"]
  Page --> SI["SearchInput"]
  Page --> F["FilterPanel"]
  Page --> L["JobList"]
  L --> JC["JobCard × n"]
  JC --> SB["SaveJobButton"]
  Page --> D["JobDetails<br/>(Suspense + Error Boundary)"]
  D --> AF["ApplyPanel (lazy)"]
```
*The running example for this whole topic. Each note builds one of these boxes.*

### 3. State is the memory, hooks are the tools
**State** is data a component remembers between renders (is this job saved?). **Hooks** are functions starting with `use` that give a component state, context, refs, Effects and more. They must be called at the top level of a component.[^3]

### 4. React is a library, not the whole app
React renders components. Routing, data loading, and server rendering usually come from a framework (the job board uses [[_Next.js|Next.js]]). These notes stick to React itself, so every example runs in a plain client app.

## Every built-in hook, and where it's taught

React 19.3.1 (as of 2026-11) has these hooks.[^3]

| Group | Hook | One line | Note |
|---|---|---|---|
| State | `useState` | a value plus a setter that re-renders | [[React State and Rendering]] |
| State | `useReducer` | state with update logic in a pure reducer | [[React Reducers and Context]] |
| State | `useOptimistic` | a temporary value while an Action runs | [[React Actions and Forms]] |
| State | `useActionState` | state that is the result of an Action | [[React Actions and Forms]] |
| Context | `useContext` | read a value from a provider above | [[React Reducers and Context]] |
| Context / data | `use` | read a context *or* a Promise (suspends) | [[React Suspense and Error Boundaries]] |
| Refs | `useRef` | a mutable box that doesn't re-render | [[React Refs and the DOM]] |
| Refs | `useImperativeHandle` | choose what a `ref` to your component exposes | [[React Refs and the DOM]] |
| Effects | `useEffect` | sync with an external system after paint | [[React Effects]] |
| Effects | `useLayoutEffect` | same, but before paint (measure layout) | [[React Effects]] |
| Effects | `useInsertionEffect` | inject CSS before DOM changes (libraries) | [[React Effects]] |
| Effects | `useEffectEvent` | Effect logic that reads latest values without being a dependency | [[React Effects]] |
| Performance | `useMemo` | cache a calculation | [[React Memoization]] |
| Performance | `useCallback` | cache a function | [[React Memoization]] |
| Performance | `useTransition` | mark an update as non-blocking, get `isPending` | [[React Transitions and Deferred Values]] |
| Performance | `useDeferredValue` | let part of the UI lag behind a fast value | [[React Transitions and Deferred Values]] |
| Other | `useId` | a unique id for accessibility attributes | [[React Refs and the DOM]] |
| Other | `useSyncExternalStore` | subscribe to a store outside React | [[React Rules of Hooks and Custom Hooks]] |
| Other | `useDebugValue` | label a custom hook in DevTools | [[React Rules of Hooks and Custom Hooks]] |
| react-dom | `useFormStatus` | pending state of the parent `<form>` | [[React Actions and Forms]] |

> [!info] `use` is not a Hook
> The docs list `use` as an API: "Despite its name, `use` is not a Hook", and it may be called inside `if` and loops.[^4]

## What changed lately

```mermaid
timeline
  2024-12 : React 19 : Actions, useActionState, useOptimistic, use, form actions, ref as a prop
  2025-10 : React 19.2 : Activity, useEffectEvent, cacheSignal
          : React Compiler 1.0
  2026-09 : React 19.3 : ViewTransition, Fragment refs, browser(), Trusted Types
```
*The releases these notes are written against.*[^5]

## Check yourself

> [!question]- What does "rendering" mean in React?
> React calling your component functions to find out what the screen should show. Changing the DOM is a separate step, the commit.

> [!question]- Which two things make a component render?
> Its initial render, and a state update in it or one of its ancestors.

> [!question]- Is `use` a Hook?
> No. The docs say it isn't, and unlike Hooks it can be called inside conditions and loops.

> [!ai] Verified (2026-11-29, react 19.3.1, @types/react 19.3.3, TypeScript 6.0.3)
> The hook list was checked against the `react` 19.3.1 docs (reference/hooks) and the package's TypeScript types. `JobCard` is the same component that passes `tsc --strict` and Vitest in [[React Components and Props]].

## Related

[[_React|React]] · [[React Components and Props]] · [[React State and Rendering]] · [[_Job Board|Job Board]] · [[_TypeScript|TypeScript]] · [[_Next.js|Next.js]]

[^1]: [[src 2026-11-29 react docs]]: learn/render-and-commit
[^2]: [[src 2026-11-29 react docs]]: learn/your-first-component
[^3]: [[src 2026-11-29 react docs]]: reference/hooks, reference/rules/rules-of-hooks, react-dom/hooks
[^4]: [[src 2026-11-29 react docs]]: reference/use
[^5]: [[src 2026-11-29 react docs]]: blog React 19, React 19.2, React Compiler v1.0, React 19.3

> [!lesson-nav] React · 1 of 12
> [[_React|← Previous]] · [[_React|Topic map]] · [[React Components and Props|Next → Components and Props]]
