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
aliases: [Rules of Hooks, custom hooks, useSyncExternalStore, useDebugValue, eslint-plugin-react-hooks, Rules of React]
tags: [react, frontend, hooks]
---

# React Rules of Hooks and Custom Hooks

> [!abstract] In one breath
> Hooks have two rules: call them **only at the top level** (never in conditions, loops, after an early return, or in `try`) and **only from components or custom Hooks**. A **custom Hook** is your own `useSomething` function that calls other Hooks, which is how you share stateful logic. `useSyncExternalStore` is the Hook for reading stores that live outside React.

## The story

The jobs page shows an "You're offline, saving is paused" banner. The header, the Save button and the Apply form all need to know `isOnline`.
Copying the same `addEventListener('online' …)` code into three components is how bugs multiply. You want one `useOnlineStatus()` that any component can call.

## The picture

```mermaid
flowchart LR
  subgraph r1["Render 1"]
    a1["1: useState(saved)"] --> b1["2: useEffect(…)"] --> c1["3: useId()"]
  end
  subgraph r2["Render 2 (hook inside if, skipped)"]
    a2["1: useState(saved)"] --> c2["2: useId() ← gets useEffect's slot"]
  end
  r1 --> r2
```
*React matches Hooks to their stored state by call order. Skip one conditionally and every Hook after it reads the wrong slot.*[^1]

## How it works

### 1. Rule one: top level only
"Hooks **rely on a stable call order on every render of the same component**."[^1] So never call a Hook:[^2]
- inside `if`, loops, or after a conditional `return`
- inside event handlers, or inside functions passed to `useMemo`, `useReducer` or `useEffect`
- inside `try`/`catch`/`finally`
- in class components

**In the jobs page:** a real bug and the real lint error.
```tsx
export function JobBadge({ job }: { job: Job | null }) {
  if (!job) return null
  const [hover, setHover] = useState(false) // 🔴 after an early return
  // …
}
// eslint: React Hook "useState" is called conditionally. React Hooks must be called
//         in the exact same order in every component render   react-hooks/rules-of-hooks
```
Fix: move `useState` above the `if`, or move the stateful part into its own component.

### 2. Rule two: only from React functions
Call Hooks from function components and custom Hooks, never from plain functions (`function setOnlineStatus() { useOnlineStatus() }` is wrong).[^2]

> [!info] `use` is the exception
> `use(promise)` / `use(context)` may sit inside `if` and loops, but it still must be called inside a component or Hook, and not inside `try`/`catch`.[^3]

### 3. Let the linter enforce it
`eslint-plugin-react-hooks` (7.1.1, as of 2026-11) ships `rules-of-hooks` and `exhaustive-deps`, plus the React Compiler rules (`purity`, `refs`, `set-state-in-effect`, `immutability`…) in its `recommended` preset.[^4]

```js
// eslint.config.js — flat config, from the plugin's README
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig } from 'eslint/config'
export default defineConfig([reactHooks.configs.flat.recommended])
```
Linting setup for the whole repo belongs to [[_Code Quality|Code Quality]].

### 4. Custom Hooks
A custom Hook is a function named `use` + capital letter that calls other Hooks.[^5]
- "Custom Hooks let you share *stateful logic* but not *state itself*." Two components calling `useOnlineStatus()` each get their own state.[^5]
- If a function calls no Hooks, don't prefix it with `use` (call it `getSorted`, not `useSorted`).[^5]
- Custom Hooks re-run on every render of their component, so they always see fresh props and state.[^5]

You've already seen some: `useSavedJobs` ([[React Reducers and Context]]), `useSlashToFocus` ([[React Refs and the DOM]]), `useJobSearch` ([[React Effects]]).

### 5. `useSyncExternalStore`: subscribe to a store outside React
**Pattern**
```tsx
const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)
// subscribe(callback) → unsubscribe   ·   getSnapshot() → the current value (same value while unchanged)
```
[^6]

**In the jobs page** (`src/hooks/useOnlineStatus.ts`: shared by many features, so it lives outside `features/jobs`)
```tsx
// Outside the component: a new `subscribe` each render would re-subscribe each render
function subscribe(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

export function useOnlineStatus(): boolean {
  const isOnline = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,  // a primitive, so repeated calls are Object.is-equal
    () => true,              // server snapshot: the HTML assumes online
  )
  useDebugValue(isOnline ? 'Online' : 'Offline') // label shown in React DevTools
  return isOnline
}
```

What the Hook handles for you:[^6]
- **Subscription lifecycle:** it calls `subscribe` and the returned cleanup for you, re-subscribing only when `subscribe` changes.
- **Consistency:** if the store changes during a non-blocking Transition, React re-checks `getSnapshot` before committing and redoes the update as blocking, "to ensure that every component on screen is reflecting the same version of the store".
- **Server rendering:** `getServerSnapshot` supplies the value for the HTML and hydration.

State libraries like [[_Zustand|Zustand]] are built on this Hook pattern.

> [!ai] Added context, not from a source
> The claim that Zustand uses `useSyncExternalStore` under the hood is from my knowledge, not from the React docs. Check it in the Zustand topic.

### 6. `useDebugValue`
`useDebugValue(value, format?)` only labels your custom Hook in React DevTools; it returns nothing and changes no behavior.[^7]

## Gotchas

> [!warning] `getSnapshot` must return a cached value
> Returning a new object each call (`() => ({ online: navigator.onLine })`) makes every call look like a change. Return primitives or a cached immutable snapshot.[^6]

> [!warning] No `getServerSnapshot` → server render throws
> "If you omit this argument, rendering the component on the server will throw an error."[^6]

> [!warning] Don't suspend on store values
> Store mutations can't be Transitions, so `use(fetchJob(selectedIdFromStore))` would flash the Suspense fallback. The docs discourage it.[^6]

## Check yourself

> [!question]- Why can't a Hook be inside an `if`?
> React finds each Hook's state by call order. A skipped call shifts every later Hook onto the wrong state.

> [!question]- Two components call `useOnlineStatus()`. Do they share state?
> They share the logic, not the state. Each call has its own; here both happen to read the same browser value.

> [!question]- Where must `subscribe` be declared, and why?
> Outside the component (or memoized). A new function each render makes React re-subscribe each render.

> [!ai] Verified (2026-11-29, react 19.3.1, react-dom/server 19.3.1, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31, ESLint 10.16 + eslint-plugin-react-hooks 7.1.1)
> The lint error above is real output for `JobBadge`; all example code in `src/` lints clean. `useOnlineStatus` showed "Online", then "Offline" after mocking `navigator.onLine` and firing an `offline` event. `renderToString` used the server snapshot and returned `<p>Online</p>`.

## Related

[[React State and Rendering]] · [[React Effects]] · [[React Reducers and Context]] · [[React Compiler]] · [[_Zustand|Zustand]] · [[_Code Quality|Code Quality]]

[^1]: [[src 2026-11-29 react docs]]: learn/state-a-components-memory (How does React know which state to return?)
[^2]: [[src 2026-11-29 react docs]]: reference/rules/rules-of-hooks
[^3]: [[src 2026-11-29 react docs]]: reference/use (Caveats)
[^4]: [[src 2026-11-29 react docs]]: reference/eslint-plugin-react-hooks; package README 7.1.1
[^5]: [[src 2026-11-29 react docs]]: learn/reusing-logic-with-custom-hooks
[^6]: [[src 2026-11-29 react docs]]: reference/useSyncExternalStore (Parameters, Caveats)
[^7]: [[src 2026-11-29 react docs]]: reference/useDebugValue

> [!lesson-nav] React · 7 of 12
> [[React Refs and the DOM|← Previous]] · [[_React|Topic map]] · [[React Memoization|Next → Memoization]]
