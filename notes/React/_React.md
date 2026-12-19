---
type: map
status: draft
sources: ["[[src 2026-11-29 react docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [React, React map]
tags: [react, frontend, hooks]
---

# React

> [!abstract] What this topic is
> React is the UI library that turns components (functions of props and state) into a live DOM. Written against `react` / `react-dom` **19.3.1** and React Compiler **1.0.0** (as of 2026-11).
> By the end you can build the job board's jobs page: cards, filters, live search, saved jobs, alerts, optimistic saves, a lazy-loaded details panel with error handling, and know every built-in hook.

## The running example

You're building **the job board's jobs page** for candidates (see [[_Job Board|Job Board]]): search, filters, a list of job cards with Save, an alerts sign-up form, and a details panel with Apply.
Each note adds one piece. The data is stubbed (a `JOBS` array and fake API calls) because the real data belongs to the database and API slices.

## The journey

```mermaid
flowchart TB
  subgraph basics["Basics"]
    A["React Overview"] --> B["React Components and Props"] --> C["React State and Rendering"] --> D["React Reducers and Context"]
  end
  subgraph escape["Escape hatches"]
    E["React Effects"] --> F["React Refs and the DOM"] --> G["React Rules of Hooks and Custom Hooks"]
  end
  subgraph perf["Performance"]
    H["React Memoization"] --> I["React Transitions and Deferred Values"]
  end
  subgraph modern["Async UI (React 19)"]
    J["React Actions and Forms"] --> K["React Suspense and Error Boundaries"]
  end
  L["React Compiler"]
  D --> E
  G --> H
  I --> J
  K --> L
  class A,B,C,D,E,F,G,H,I,J,K,L internal-link
```
*Click a box to open that note. Read left to right, top to bottom.*

## Reading order

| # | Note | You'll learn | The jobs page gets… |
|---|---|---|---|
| 1 | [[React Overview]] | the render loop, the component tree, every hook and where it's taught | its component tree |
| 2 | [[React Components and Props]] | JSX, props, `children`, lists and `key`, purity | `JobCard` and `JobList` |
| 3 | [[React State and Rendering]] | `useState`, render vs commit, snapshots, batching, `key` resets | a Save button that remembers |
| 4 | [[React Reducers and Context]] | `useReducer`, `createContext`, `useContext`, `use(Context)` | the filter panel and a saved-jobs store |
| 5 | [[React Effects]] | `useEffect`, `useLayoutEffect`, `useInsertionEffect`, `useEffectEvent`, when not to | a live alerts channel and a measured tooltip |
| 6 | [[React Refs and the DOM]] | `useRef`, `ref` as a prop, `useImperativeHandle`, `useId` | press `/` to search; accessible checkboxes |
| 7 | [[React Rules of Hooks and Custom Hooks]] | the two rules, the lint, custom hooks, `useSyncExternalStore`, `useDebugValue` | `useOnlineStatus()` |
| 8 | [[React Memoization]] | `memo`, `useCallback`, `useMemo`, when it's worth it | a Save click that doesn't re-render the list |
| 9 | [[React Transitions and Deferred Values]] | `useTransition`, `useDeferredValue`, `<Activity>` | typing that never lags; tabs that keep state |
| 10 | [[React Actions and Forms]] | Actions, `<form action>`, `useActionState`, `useFormStatus`, `useOptimistic` | an alerts form and an instant ★ |
| 11 | [[React Suspense and Error Boundaries]] | `<Suspense>`, `use(promise)`, `lazy`, Error Boundaries, `use(browser())` | a details panel that loads, fails and retries gracefully |
| 12 | [[React Compiler]] | automatic memoization, setup, lint rules, directives | all of note 8, for free |

## Practice

Coming next: scenarios and a capstone (the `practice` skill).

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Used by

- [[_TanStack Form|TanStack Form]]: React forms with field-level validation; its capstone is the apply flow that `ApplyPanel` stands in for in [[React Suspense and Error Boundaries]]
- [[_Next.js|Next.js]]: the framework the job board's web app runs on
- [[_TanStack Query|TanStack Query]], [[_Zustand|Zustand]], [[_nuqs|nuqs]]: data, client and URL state for React apps
- [[_shadcn ui|shadcn ui]] and [[_Tailwind CSS|Tailwind CSS]]: the job board's components and styling

## Not covered yet

- Server Components, Server Functions, `"use client"` / `"use server"` (→ [[_Next.js|Next.js]])
- `<ViewTransition>` and `addTransitionType` (stable in 19.3), Fragment refs (19.3)
- `cache`, `cacheSignal`, `react-dom/server` streaming and static pre-rendering
- `<StrictMode>` and `<Profiler>` in depth, React DevTools and Performance Tracks
- Class components beyond Error Boundaries; legacy APIs (`forwardRef`, `createElement`, `cloneElement`, `Children`)
- Portals (`createPortal`), `flushSync`, resource preloading (`preload`, `preinit`)
- Testing React components (Vitest + Testing Library: *no topic yet*)
- [[_TypeScript|TypeScript]] patterns for React beyond typing props

Source: [[src 2026-11-29 react docs]]

> [!lesson-nav] React
> [[TypeScript Interview - Compiler and Builds|← Previous]] · [[index|All topics]] · [[React Overview|Next → Overview]]
