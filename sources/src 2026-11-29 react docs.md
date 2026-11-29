---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [React docs, react.dev]
tags: [react, frontend, hooks]
---

# React docs

## Origin

- **What:** the official React documentation and release notes, taken as raw Markdown from the docs repo.
  - `src/content/reference/react/` (every hook and built-in component), `reference/react-dom/hooks/useFormStatus`, `reference/react-dom/components/form`, `reference/react-dom/browser`
  - `src/content/reference/rules/` (Rules of React, Rules of Hooks), `reference/eslint-plugin-react-hooks/`, `reference/react-compiler/`
  - `src/content/learn/` (all "Learn" pages, including `learn/react-compiler/`)
  - blog: React 19 (2024-12-05), React 19.2 (2025-10-01), React Compiler v1.0 (2025-10-07), React 19.3 (2026-09-09)
  - `CHANGELOG.md` from the React repo (main branch)
- **Site:** https://react.dev
- **Repo:** `reactjs/react.dev` → `src/content/` (main, commit `15653c0f9b`, 2026-11-24)
- **Author:** the React team (Meta and the React Foundation) and contributors
- **Versions at capture (npm, 2026-11-29):** `react` / `react-dom` **19.3.1** (published 2026-10-14) · `@types/react` 19.3.3 · `babel-plugin-react-compiler` **1.0.0** · `eslint-plugin-react-hooks` **7.1.1**
- **Raw copy:** `raw/2026-11-29 react-docs/` (safe to delete; the quotes below hold the key claims)

## Summary

React builds UIs from components: functions that take props and return JSX. State lives in React, and setting it queues a re-render (render → commit). Hooks (`use…` functions called at the top level) add state, context, refs, Effects, memoization and concurrency.
React 19 added Actions (async functions in Transitions) with `useActionState`, `useOptimistic`, `<form action>`, `useFormStatus` and `use`. 19.2 added `<Activity>` and `useEffectEvent`. 19.3 (2026-09) made `<ViewTransition>`, Fragment refs and `browser()` stable.
React Compiler 1.0 (2025-10) memoizes components and hooks automatically at build time, and its lint rules ship in `eslint-plugin-react-hooks`.

## Key quotes

**Components, props, rendering**
- "React components are regular JavaScript functions, but **their names must start with a capital letter** or they won't work!" (learn/your-first-component)
- "Props are read-only snapshots in time: every render receives a new version of props." (learn/passing-props-to-a-component)
- "**\"Rendering\" is React calling your components.**" (learn/render-and-commit)
- "There are two reasons for a component to render: 1. It's the component's **initial render.** 2. The component's (or one of its ancestors') **state has been updated.**" (learn/render-and-commit)
- "**React only changes the DOM nodes if there's a difference between renders.**" (learn/render-and-commit)
- "Rendering must always be a pure calculation: **Same inputs, same output.** … **It minds its own business.**" (learn/render-and-commit)
- "React components are assumed to always return the same output with respect to their inputs – props, state, and context." (reference/rules)

**State**
- "**Setting state only changes it for the *next* render.**" (learn/state-as-a-snapshot)
- "The `set` function **only updates the state variable for the *next* render**. If you read the state variable after calling the `set` function, you will still get the old value" (useState, Caveats)
- "If the new value you provide is identical to the current `state`, as determined by an `Object.is` comparison, React will **skip re-rendering the component and its children.**" (useState, Caveats)
- "React batches state updates. It updates the screen **after all the event handlers have run** and have called their `set` functions." (useState, Caveats)
- "If you pass a function as `nextState`, it will be treated as an _updater function_. It must be pure, should take the pending state as its only argument, and should return the next state." (useState)
- "React keeps track of which state belongs to which component based on their place in the UI tree." (learn/preserving-and-resetting-state)
- "You can force a subtree to reset its state by giving it a different key." (learn/preserving-and-resetting-state, Recap)
- "`reducer`: … It must be pure, should take the state and action as arguments, and should return the next state." (useReducer)

**Context**
- "`useContext` returns the context value for the calling component. It is determined as the `value` passed to the closest `SomeContext` above the calling component in the tree. If there is no such provider, then the returned value will be the `defaultValue`" (useContext)
- "Skipping re-renders with `memo` does not prevent the children receiving fresh context values." (useContext, Caveats)
- "Starting in React 19, you can render `<SomeContext>` as a provider. In older versions of React, use `<SomeContext.Provider>`." (createContext)

**Hooks and their rules**
- "**Don't call Hooks inside loops, conditions, nested functions, or `try`/`catch`/`finally` blocks.** Instead, always use Hooks at the top level of your React function, before any early returns." (rules/rules-of-hooks)
- "Don't call Hooks from regular JavaScript functions." (rules/rules-of-hooks)
- "**Hook names must start with `use` followed by a capital letter**" (learn/reusing-logic-with-custom-hooks)
- "**Custom Hooks let you share *stateful logic* but not *state itself.* Each call to a Hook is completely independent from every other call to the same Hook.**" (learn/reusing-logic-with-custom-hooks)

**Effects**
- "*Effects* let a component connect to and synchronize with external systems." (reference/hooks)
- "If you're **not trying to synchronize with some external system,** you probably don't need an Effect." (useEffect, Caveats)
- "When Strict Mode is on, React will **run one extra development-only setup+cleanup cycle** before the first real setup." (useEffect, Caveats)
- "Effects **only run on the client.** They don't run during server rendering." (useEffect, Caveats)
- "**You don't need Effects to transform data for rendering.**" and "**You don't need Effects to handle user events.**" (learn/you-might-not-need-an-effect)
- "`useLayoutEffect` fires before the browser repaints the screen." · "The code inside `useLayoutEffect` and all state updates scheduled from it **block the browser from repainting the screen.**" (reference/hooks, useLayoutEffect)
- "`useInsertionEffect` fires before React makes changes to the DOM. Libraries can insert dynamic CSS here." · "You can't update state from inside `useInsertionEffect`." (reference/hooks, useInsertionEffect)
- "Effect Events … always "see" the latest values from render (like props and state) without re-synchronizing your Effect, so they're excluded from Effect dependencies." (useEffectEvent)
- "Effect Events can only be called from inside Effects or other Effect Events. Do not call them during rendering or pass them to other components or Hooks." · "Effect Event functions do not have a stable identity." (useEffectEvent, Caveats)

**Refs and IDs**
- "When you change the `ref.current` property, React does not re-render your component." · "Do not write _or read_ `ref.current` during rendering, except for initialization." (useRef, Caveats)
- "Starting with React 19, `ref` is available as a prop. In React 18 and earlier, it was necessary to get the `ref` from `forwardRef`." (useImperativeHandle)
- "In future versions we will deprecate and remove `forwardRef`." (blog React 19)
- "`useId` **should not be used to generate keys** in a list. Keys should be generated from your data." (useId, Caveats)
- "In 19.2, we're updating the default `useId` prefix from `:r:` (19.0.0) or `«r»` (19.1.0) to `_r_`." (blog React 19.2)

**External stores**
- "`getSnapshot`: … While the store has not changed, repeated calls to `getSnapshot` must return the same value." (useSyncExternalStore)
- "If a different `subscribe` function is passed during a re-render, React will re-subscribe to the store … You can prevent this by declaring `subscribe` outside the component." (useSyncExternalStore, Caveats)
- "If you omit this argument [`getServerSnapshot`], rendering the component on the server will throw an error." (useSyncExternalStore)

**Performance**
- "`useMemo` lets you cache the result of an expensive calculation." · "`useCallback` lets you cache a function definition before passing it down to an optimized component." (reference/hooks)
- "memoization is a performance optimization, not a guarantee." (memo)
- "By default, React will compare each prop with `Object.is`." (memo)
- "React **will not throw away the cached value unless there is a specific reason to do that.**" (useMemo, Caveats)

**Transitions**
- "`useTransition` lets you mark a state transition as non-blocking and allow other updates to interrupt it." · "`useDeferredValue` lets you defer updating a non-critical part of the UI and let other parts update first." (reference/hooks)
- "The function passed to `startTransition` is called an "Action"." (useTransition)
- "You must wrap any state updates after any async requests in another `startTransition` to mark them as Transitions. This is a known limitation that we will fix in the future" (useTransition, Caveats)
- "Transition updates can't be used to control text inputs." (useTransition, Caveats)
- "If there are multiple ongoing Transitions, React currently batches them together. This is a limitation that may be removed in a future release." (useTransition, Caveats; page as of commit `15653c0f9b`)
- "Transitions now render independently instead of being entangled into a single render, so a slow transition no longer holds up unrelated ones" (CHANGELOG 19.3.0)
- "During updates, React will first attempt a re-render with the old value (so it will return the old value), and then try another re-render in the background with the new value" (useDeferredValue)
- "`useDeferredValue` is integrated with `<Suspense>`. If the background update caused by a new value suspends the UI, the user will not see the fallback. They will see the old deferred value until the data loads." (useDeferredValue, Caveats)
- "When an Activity boundary is hidden, React will visually hide its children using the `display: "none"` CSS property. It will also destroy their Effects" · "React will reveal the children with their previous state restored" (Activity)

**Actions and forms**
- "In React 19, we're adding support for using async functions in transitions to handle pending states, errors, forms, and optimistic updates automatically." (blog React 19)
- "`useActionState` returns an array with exactly three values: 1. The current state. … 2. A `dispatchAction` function … 3. The `isPending` flag" (useActionState)
- "React queues and executes multiple calls to `dispatchAction` sequentially. Each call to `reducerAction` receives the result of the previous call." (useActionState, Caveats)
- "`dispatchAction` must be called from an Action. You can wrap it in `startTransition`, or pass it to an Action prop." (useActionState)
- "Unlike reducers in `useReducer`, the `reducerAction` can be async and perform side effects" (useActionState)
- "If `dispatchAction` throws an error, React cancels all queued actions and shows the nearest Error Boundary." (useActionState, Caveats)
- "You can pass the `dispatchAction` function as the `action` prop to a `<form>`. When used this way, React automatically wraps the submission in a Transition" (useActionState, Using with form)
- "If you pass a function to `action`, React runs it in a Transition" · "React calls it with a single argument containing the form data" · "React resets all uncontrolled field elements after the Action succeeds." (react-dom form)
- "`useFormStatus` will only return status information for a parent `<form>`. It will not return status information for any `<form>` rendered in that same component or children components." (useFormStatus, Caveats)
- "There's no extra render to "clear" the optimistic state. The optimistic and real state converge in the same render when the Transition completes." (useOptimistic)
- "If the Action throws an error, the Transition still ends, and React renders with whatever `value` currently is." (useOptimistic)
- "The `set` function must be called inside an Action. If you call the setter outside an Action, React will show a warning" (useOptimistic, Caveats)

**Suspense, use, errors**
- "The component calling `use` *suspends* while the Promise is pending. Despite its name, `use` is not a Hook. Unlike Hooks, it can be called inside loops and conditional statements like `if`." (use)
- "Promises passed to `use` must be cached so the same Promise instance is reused across re-renders." · "`use` cannot be called inside a try-catch block." (use, Caveats)
- "If the Promise is rejected, the fallback of the nearest Error Boundary will be displayed." (use)
- "Suspense does not detect when data is fetched inside an Effect or event handler." (Suspense, Caveats)
- "React does not preserve any state for renders that got suspended before they were able to mount for the first time." (Suspense, Caveats)
- "If Suspense was displaying content for the tree, but then it suspended again, the `fallback` will be shown again unless the update causing it was caused by `startTransition` or `useDeferredValue`." (Suspense, Caveats)
- "React reveals suspended content at most once every 300ms, measured from the last reveal." (Suspense, Caveats)
- "React will not call `load` until the first time you attempt to render the returned component." (lazy)
- "By default, if your application throws an error during rendering, React will remove its UI from the screen." (Component, Error Boundary)
- "Error boundaries do not catch errors for: Event handlers · Server side rendering · Errors thrown in the error boundary itself · Asynchronous code (e.g. `setTimeout` …); an exception is the usage of the `startTransition` function" (Component, Error Boundary)
- "There is currently no way to write an Error Boundary as a function component." (Component, Error Boundary)
- "During server rendering, the component calling `use(browser())` suspends and React includes the closest `<Suspense>` boundary's fallback in the HTML. In the browser, `use(browser())` returns `undefined`" (use)

**React Compiler**
- "React Compiler is a new build-time tool that automatically optimizes your React app. It works with plain JavaScript, and understands the Rules of React" (learn/react-compiler/introduction)
- "React Compiler 1.0 is available today." · "Compiler-powered lint rules ship in `eslint-plugin-react-hooks`'s `recommended` and `recommended-latest` preset." (blog React Compiler v1.0, 2025-10-07)
- "React Compiler is designed to work best with React 19, but it also supports React 17 and 18." (learn/react-compiler/installation)
- "React Compiler must run **first** in your Babel plugin pipeline." (learn/react-compiler/installation)
- "React Compiler only memoizes React components and hooks, not every function" · "React Compiler's memoization is not shared across multiple components or hooks" (learn/react-compiler/introduction)
- "For new code, we recommend relying on the compiler for memoization and using `useMemo`/`useCallback` where needed to achieve precise control." · "For existing code, we recommend either leaving existing memoization in place (removing it can change compilation output) or carefully testing" (learn/react-compiler/introduction)
- "When the ESLint rule reports an error, it means the compiler will skip optimizing that specific component or hook." (learn/react-compiler/installation)
- "Components optimized by React Compiler will show a "Memo ✨" badge in React DevTools" (learn/react-compiler/installation)

## Notes created

[[_React|React]] (entry) · [[React Overview]] · [[React Components and Props]] · [[React State and Rendering]] · [[React Reducers and Context]] · [[React Effects]] · [[React Refs and the DOM]] · [[React Rules of Hooks and Custom Hooks]] · [[React Memoization]] · [[React Transitions and Deferred Values]] · [[React Actions and Forms]] · [[React Suspense and Error Boundaries]] · [[React Compiler]]

## Not captured yet (still on react.dev)

Server Components and Server Functions (`reference/rsc/`) · `<ViewTransition>` and `addTransitionType` · Fragment refs · `cache` and `cacheSignal` · `react-dom/server` and static APIs · `<Profiler>` and Performance Tracks · `StrictMode` in depth · class components beyond error boundaries · resource preloading APIs (`preload`, `preinit`…)
