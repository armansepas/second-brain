---
type: concept
status: draft
sources: ["[[src 2026-11-29 react docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [babel-plugin-react-compiler, automatic memoization, "use no memo", "use memo", React Forget]
tags: [react, frontend, performance, tooling, compiler]
---

# React Compiler

> [!abstract] In one breath
> React Compiler is a **build-time** Babel plugin that memoizes your components and hooks automatically, so you rarely need `memo`, `useMemo` or `useCallback`. It works only if your code follows the Rules of React; code that breaks them is skipped, not broken. Stable since v1.0 (2025-10).

## The story

[[React Memoization]] made the Save button fast, but at a cost: `memo` around the list, `useCallback` around `handleSave`, an updater function to keep deps empty, and a test to prove it worked. One inline `onClick={() => …}` later and it silently stops working.
The compiler does that bookkeeping for every component on the jobs page, and doesn't forget.

## The picture

```mermaid
flowchart TB
  SRC["Your component<br/>(no manual memo)"] --> B["Babel: react-compiler<br/>runs FIRST"]
  B --> Q{"Follows the<br/>Rules of React?"}
  Q -- "yes" --> M["Output with a memo cache<br/>(react/compiler-runtime)"]
  Q -- "no" --> SK["Left as-is<br/>(lint error explains why)"]
  M --> APP["App re-renders<br/>only what changed"]
  SK --> APP
```
*The compiler optimizes what it can prove safe and skips the rest; your other components stay compiled.*[^1][^2]

## How it works

### 1. What it memoizes
- **Skipping cascading re-renders:** a parent's re-render doesn't re-render children whose inputs didn't change.
- **Skipping expensive calculations** inside components and hooks.[^1]

It does **not** memoize plain functions outside components and hooks, and its cache isn't shared between components. A truly expensive shared helper still needs its own memoization.[^1]

### 2. What it really outputs
**In the jobs page:** a list with no manual memoization (`src/features/jobs/SavedJobList.tsx`).
```tsx
export function SavedJobList({ jobs }: { jobs: Job[] }) {
  const [savedIds, setSavedIds] = useState<string[]>([])
  const remoteJobs = jobs.filter((j) => j.remote)
  const toggle = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  return (
    <section>
      <p>{savedIds.length} saved</p>
      {remoteJobs.map((job) => (
        <JobCard key={job.id} job={job} isSaved={savedIds.includes(job.id)}>
          <button onClick={() => toggle(job.id)}>Save</button>
        </JobCard>
      ))}
    </section>
  )
}
```

> [!example]- Compiled output (real, babel-plugin-react-compiler 1.0.0, trimmed comments)
> ```js
> import { c as _c } from "react/compiler-runtime";
> export function SavedJobList(t0) {
>   const $ = _c(9);                        // 9 cache slots for this component
>   const { jobs } = t0;
>   let t1;
>   if ($[0] === Symbol.for("react.memo_cache_sentinel")) {
>     t1 = []; $[0] = t1;                   // the [] initial state, created once
>   } else { t1 = $[0]; }
>   const [savedIds, setSavedIds] = useState(t1);
>   let t2;
>   if ($[1] !== jobs || $[2] !== savedIds) {   // whole block reruns only if an input changed
>     const remoteJobs = jobs.filter(_temp);
>     let t3;
>     if ($[4] === Symbol.for("react.memo_cache_sentinel")) {
>       t3 = id => setSavedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
>       $[4] = t3;                          // `toggle` created once: like useCallback([], …)
>     } else { t3 = $[4]; }
>     const toggle = t3;
>     let t4;
>     if ($[5] !== savedIds.length) {       // the <p> only rebuilds when the count changes
>       t4 = <p>{savedIds.length} saved</p>; $[5] = savedIds.length; $[6] = t4;
>     } else { t4 = $[6]; }
>     let t5;
>     if ($[7] !== savedIds) {
>       t5 = job => <JobCard key={job.id} job={job} isSaved={savedIds.includes(job.id)}><button onClick={() => toggle(job.id)}>Save</button></JobCard>;
>       $[7] = savedIds; $[8] = t5;
>     } else { t5 = $[8]; }
>     t2 = <section>{t4}{remoteJobs.map(t5)}</section>;
>     $[1] = jobs; $[2] = savedIds; $[3] = t2;
>   } else { t2 = $[3]; }                   // same jobs + savedIds → reuse the JSX
>   return t2;
> }
> function _temp(j) { return j.remote; }    // the filter callback hoisted out
> ```

Notice how fine-grained it is: `toggle` is stable without `useCallback`, and the whole tree is reused when the parent re-renders with the same `jobs`.

### 3. Install
"React Compiler is designed to work best with React 19, but it also supports React 17 and 18" (those need `target` plus the `react-compiler-runtime` package).[^2][^3]

```bash
npm install -D babel-plugin-react-compiler@latest   # 1.0.0 as of 2026-11
```

| Build tool | How (as of 2026-11) |
|---|---|
| Babel | `plugins: ['babel-plugin-react-compiler', …]`, and it **must be first** |
| Vite + `@vitejs/plugin-react` ≥ 6 | `babel({ presets: [reactCompilerPreset()] })` with `@rolldown/plugin-babel` |
| [[_Next.js\|Next.js]] | built-in option; see the Next.js docs: https://nextjs.org/docs/app/api-reference/next-config-js/reactCompiler |
| Expo, Rspack, Rsbuild | their own docs (pointer) |

[^2]

```js
// vite.config.js — Vite with @vitejs/plugin-react 6
import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
})
```

### 4. The lint rules are the compiler's voice
The compiler's diagnostics ship as rules in `eslint-plugin-react-hooks` (`recommended` preset): `purity`, `refs`, `immutability`, `set-state-in-render`, `set-state-in-effect`, `static-components`, `incompatible-library` and more.[^4] "When the ESLint rule reports an error, it means the compiler will skip optimizing that specific component or hook."[^2] Fix them at your own pace; the rest of the app stays compiled.[^4]

### 5. Control: directives and modes
| Tool | Effect |
|---|---|
| `"use no memo"` at the top of a function | opt that component out (temporary, while you fix it) |
| `"use memo"` | opt a function in (for `compilationMode: 'annotation'`) |
| `compilationMode: 'infer'` (default) | compile PascalCase functions and `use…` functions that make JSX or call hooks |
| `compilationMode: 'annotation'` | compile only `"use memo"` functions, for incremental adoption |

[^5]

### 6. Check it's on
React DevTools shows a **"Memo ✨"** badge on compiled components, and the build output imports `react/compiler-runtime`.[^2]

## What about existing `useMemo` / `useCallback`?

- **New code:** rely on the compiler; use `useMemo`/`useCallback` only when you need precise control (for example a value used as an Effect dependency).
- **Existing code:** leave it in place, or test carefully before removing, because "removing it can change compilation output".[^1]
- `memo`: "When you enable React Compiler, you typically don't need `React.memo` anymore."[^6]

## Gotchas

> [!warning] It trusts the Rules of React
> Mutating props, reading `ref.current` during render, or side effects in render can make compiled output wrong where the lint can't see it. "rolling out the compiler to production for your app will depend on the health of your codebase and how well you've followed the Rules of React".[^1] Keep [[React Rules of Hooks and Custom Hooks|the lint rules]] green.

> [!warning] Babel order matters
> "React Compiler must run **first** in your Babel plugin pipeline", because it needs the original source.[^2]

## Check yourself

> [!question]- The lint says a component breaks a rule. Is the app broken?
> No. The compiler skips that one component and keeps optimizing the others. Fix it to get it optimized.

> [!question]- Does the compiler memoize a helper `formatSalary()` defined outside components?
> No. It only compiles components and hooks; it memoizes the *call* inside a component, per component.

> [!question]- How do you confirm it's working?
> "Memo ✨" in React DevTools, or `react/compiler-runtime` imports in the build output.

> [!ai] Verified (2026-11-29, babel-plugin-react-compiler 1.0.0, @babel/core 8.1, react 19.3.1, Vitest 5.1.2 + jsdom 31)
> The compiled output above is the real result of running the plugin on `SavedJobList` (only comments and line breaks changed). That compiled file was then rendered in a test: 2 remote jobs showed, Save made "1 saved", and a re-render with the same `jobs` kept it.
> The Vite and Next.js setups were not run here; they're copied from the docs. The DevTools badge was not checked (no browser).

## Related

[[React Memoization]] · [[React Rules of Hooks and Custom Hooks]] · [[React State and Rendering]] · [[_Next.js|Next.js]] · [[_Code Quality|Code Quality]] · Vite (*no topic yet*)

[^1]: [[src 2026-11-29 react docs]]: learn/react-compiler/introduction; blog React Compiler v1.0
[^2]: [[src 2026-11-29 react docs]]: learn/react-compiler/installation
[^3]: [[src 2026-11-29 react docs]]: reference/react-compiler/target
[^4]: [[src 2026-11-29 react docs]]: reference/eslint-plugin-react-hooks
[^5]: [[src 2026-11-29 react docs]]: reference/react-compiler/directives, reference/react-compiler/compilationMode
[^6]: [[src 2026-11-29 react docs]]: reference/memo (Do I still need React.memo if I use React Compiler?)

> [!lesson-nav] React · 12 of 12
> [[React Suspense and Error Boundaries|← Previous]] · [[_React|Topic map]] · [[_Zod|Next → Zod]]
