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
aliases: [useRef, useImperativeHandle, useId, ref as a prop, forwardRef, DOM refs, ref callback]
tags: [react, frontend, hooks, dom, accessibility]
---

# React Refs and the DOM

> [!abstract] In one breath
> A **ref** (`useRef`) is a box `{ current }` that survives re-renders but **doesn't cause** them: use it for DOM nodes, timer ids and other values the screen doesn't show. Since React 19, `ref` is a plain prop, `useImperativeHandle` decides what a ref to your component exposes, and `useId` makes unique ids for labels and ARIA attributes.

## The story

Power users want to press **`/`** anywhere on the jobs page and land in the search box, and a **Clear** button should empty it.
"Focus this input" is a command to the browser, not something you can describe with state. You need a handle on the real `<input>` node, but the page shouldn't reach into `SearchInput`'s internals either.

## The picture

```mermaid
flowchart LR
  Page["JobSearchPage<br/>searchRef = useRef()"] -- "ref prop" --> SI["SearchInput"]
  SI -- "useImperativeHandle" --> H{{"{ focus(), clear() }"}}
  SI -- "inputRef (private)" --> DOM["&lt;input&gt; DOM node"]
  Page -. "searchRef.current.focus()" .-> H
  H -. "inputRef.current.focus()" .-> DOM
```
*The page gets only two methods. The DOM node stays private to `SearchInput`.*[^1][^2]

## How it works

### 1. `useRef`: memory that doesn't re-render
**Pattern**
```tsx
const ref = useRef(initialValue)  // same object on every render
ref.current = somethingElse       // mutable; React is NOT told
```
| Ref | State |
|---|---|
| changing it doesn't re-render | changing it re-renders |
| mutable, change it anywhere outside render | replace it through the setter |
| don't read or write `current` during render | read it any time (a snapshot) |

[^3]

"When a piece of information is used for rendering, keep it in state."[^3] Refs are an **escape hatch** for talking to the outside world.

### 2. DOM refs
Pass a ref object as the `ref` attribute of a JSX element. React sets `ref.current` to the DOM node during commit (and to `null` before removing it).[^4]

```tsx
const inputRef = useRef<HTMLInputElement>(null)
// …
<input ref={inputRef} />
// later, in an event handler or Effect:
inputRef.current?.focus()
```

### 3. `ref` is a prop (React 19)
Function components receive `ref` like any other prop, so `forwardRef` is no longer needed, and the React team plans to deprecate it.[^5]

### 4. `useImperativeHandle`: expose a small API
**Pattern**
```tsx
useImperativeHandle(ref, () => ({ method() { /* … */ } }), [deps])  // what callers' ref.current becomes
```

**In the jobs page** (`src/features/jobs/SearchInput.tsx`)
```tsx
export type SearchInputHandle = { focus(): void; clear(): void }

export function SearchInput({ ref, value, onChange }: {
  ref?: Ref<SearchInputHandle>          // React 19: plain prop, typed with Ref<T>
  value: string
  onChange: (v: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)   // the real node stays private
  useImperativeHandle(ref, () => ({                 // callers get only these two
    focus: () => inputRef.current?.focus(),
    clear: () => onChange(''),
  }), [onChange])
  return <input ref={inputRef} aria-label="Search jobs" value={value}
    onChange={(e) => onChange(e.target.value)} />
}
```

And the `/` shortcut, a custom hook in `src/features/jobs/useSlashToFocus.ts` (the window listener is an external system, so it's an Effect):
```tsx
export function useSlashToFocus(ref: RefObject<SearchInputHandle | null>) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === '/') { e.preventDefault(); ref.current?.focus() } // read ref in a handler: fine
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [ref])
}
```
```tsx
// in JobSearchPage
const searchRef = useRef<SearchInputHandle>(null)
useSlashToFocus(searchRef)
// …
<SearchInput ref={searchRef} value={query} onChange={setQuery} />
<button onClick={() => searchRef.current?.clear()}>Clear</button>
```
> [!tip] Prefer props over imperative handles
> `clear()` could also be `setQuery('')` in the parent. Keep handles for things props can't express: focus, scroll, play. The docs call `useImperativeHandle` "rarely used".[^6]

### 5. Ref callbacks can return a cleanup
Instead of an object you can pass a function `ref={(node) => …}`. Since React 19 it may return a cleanup function that runs when the element is removed.[^5]

### 6. `useId`: unique ids for accessibility
A filter checkbox needs `id` + `<label htmlFor>`. A hardcoded `id="remote"` breaks when the component renders twice. `useId()` returns an id unique to this call in this component, and it matches between server and client rendering.[^7]

```tsx
// src/features/jobs/FilterPanel.tsx
const remoteId = useId()   // e.g. "_r_0_" (the format is not an API)
// …
<input id={remoteId} type="checkbox" checked={filters.remoteOnly} onChange={…} />
<label htmlFor={remoteId}>Remote only</label>
```

> [!warning] Not for list keys or cache keys
> "`useId` **should not be used to generate keys** in a list. Keys should be generated from your data", and it shouldn't build cache keys for `use()` either.[^7]

## History

- (until 2025-10, React 19.1) `useId` ids looked like `«r0»`; (until 19.0) like `:r0:`. React 19.2 switched to `_r_…_` so ids are valid for `view-transition-name` and XML 1.0 names.[^8]
- (until 2024-12, React 18) passing a ref to a function component needed `forwardRef`.[^5]

## Gotchas

> [!warning] Reading `ref.current` during render
> "Do not write _or read_ `ref.current` during rendering, except for initialization."[^1] The `refs` lint rule flags it. Read refs in event handlers and Effects.

> [!warning] `ref.current` is `null` at first
> The DOM node doesn't exist until commit. Use optional chaining (`?.`) or read it in an Effect.

## Check yourself

> [!question]- You store "number of keystrokes" in a ref and show it. The screen never updates. Why?
> Changing a ref doesn't re-render. Data you show belongs in state.

> [!question]- How does a parent focus an input inside a child component in React 19?
> Pass a `ref` prop. The child attaches it to the `<input>`, or exposes `{ focus }` with `useImperativeHandle`.

> [!question]- Why not `id="remote-only"` on the checkbox?
> Two filter panels on one page would duplicate the id. `useId` makes a unique one.

> [!ai] Verified (2026-11-29, react 19.3.1, @types/react 19.3.3, TypeScript 6.0.3, Vitest 5.1.2 + jsdom 31)
> `SearchInput`, `useSlashToFocus` and the page pass `tsc --strict`. In a test, a `/` keydown on `window` moved focus to the input, and Clear emptied it. `useId` really returned `_r_0_` in React 19.3.1, and `getByLabelText('Remote only')` found the checkbox through that id.

## Related

[[React Effects]] · [[React Rules of Hooks and Custom Hooks]] · [[React State and Rendering]] · [[_Web Platform|Web Platform]] (DOM, accessibility)

[^1]: [[src 2026-11-29 react docs]]: reference/useRef (Returns, Caveats)
[^2]: [[src 2026-11-29 react docs]]: reference/useImperativeHandle
[^3]: [[src 2026-11-29 react docs]]: learn/referencing-values-with-refs
[^4]: [[src 2026-11-29 react docs]]: learn/manipulating-the-dom-with-refs
[^5]: [[src 2026-11-29 react docs]]: blog React 19 (ref as a prop, cleanup functions for refs)
[^6]: [[src 2026-11-29 react docs]]: reference/hooks (Ref Hooks)
[^7]: [[src 2026-11-29 react docs]]: reference/useId
[^8]: [[src 2026-11-29 react docs]]: blog React 19.2 (Update the default useId prefix)

> [!lesson-nav] React · 6 of 12
> [[React Effects|← Previous]] · [[_React|Topic map]] · [[React Rules of Hooks and Custom Hooks|Next → Rules of Hooks and Custom Hooks]]
