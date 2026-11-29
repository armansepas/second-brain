---
type: concept
status: draft
sources: ["[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [closures, lexical scope, let vs var vs const, temporal dead zone, TDZ, hoisting, block scope, factory function]
tags: [javascript, language]
---

# JavaScript Scope and Closures

> [!abstract] In one breath
> **Scope** is where a variable can be seen. JavaScript decides it by where code is *written* (lexical scope), and `let`/`const` are scoped to the nearest `{ }` block. A **closure** is a function plus the variables around it when it was created, so it keeps access to them later. That's how filter factories and private state work.

## The story

The job feed has filter chips: "Senior", "80k+", "Remote". Each chip needs a test function `job => true/false`, but the value it checks ("senior", 80000) is chosen at runtime.
You don't want to write `isSenior`, `isMid`, `isJunior` by hand. You want `bySeniority("senior")` to *return* a test that remembers `"senior"`. That remembering is a closure.

## The picture

```mermaid
flowchart TD
  M["module scope<br/>import jobs"] --> F["bySeniority(level)<br/>function scope: level = 'senior'"]
  F --> A["returned arrow<br/>job => job.seniority === level"]
  A -.->|"looks up level here<br/>long after bySeniority returned"| F
  M --> B["{ block }<br/>let / const live here"]
```
*Each function or block creates a scope nested in the one it's written in. The returned arrow still sees `level` after `bySeniority` has returned.*[^1]

## How it works

### 1. Three keywords, two kinds of scope
| | Scope | Reassign? | Use before declaration |
|---|---|---|---|
| `const` | block | no (the *binding*; objects stay mutable) | `ReferenceError` (TDZ) |
| `let` | block | yes | `ReferenceError` (TDZ) |
| `var` | function (or global) | yes | `undefined` (hoisted) |

*Scope and TDZ rules from MDN.*[^2]

> [!ai] House style, not a language rule
> Default to `const`, use `let` only when you reassign, and don't write `var` in new code.

```js
{ var leaked = 1; let kept = 2 }
leaked          // 1: var ignores blocks
typeof kept     // "undefined": kept only existed inside { }
```
`const saved = []; saved.push("j1")` is fine: `const` stops `saved = …`, not changes inside the array.

### 2. The temporal dead zone
A `let`, `const` or `class` exists from the start of its block, but reading it before its line throws. That window is the **temporal dead zone (TDZ)**.[^2]
```js
console.log(later)   // ReferenceError: Cannot access 'later' before initialization
let later = 1
```
This is a feature: with `var` you'd silently get `undefined`, a bug that shows up far away.

### 3. Closures
"A closure is the combination of a function bundled together (enclosed) with references to its surrounding state (the lexical environment)." Closures are created every time a function is created.[^1]

**Pattern: a factory**
```js
function makeTest(setting) {
  return (item) => check(item, setting)   // `setting` stays alive as long as the returned function does
}
```

**In the job feed** (`src/filters.js`: one file for all filter logic, so the UI only composes them)
```js
export function bySeniority(level) {
  return (job) => job.seniority === level          // remembers `level`
}
export function minSalary(amount) {
  return (job) => job.salaryMax >= amount
}
export function allOf(...tests) {
  return (job) => tests.every((test) => test(job)) // remembers the array of tests
}

const seniorWellPaid = allOf(bySeniority("senior"), minSalary(80000))
jobs.filter(seniorWellPaid).map((j) => j.id)        // ["j2"]
```

### 4. Private state with closures
Variables inside a function are invisible outside it, so a closure is the simplest way to hide state.
```js
export function makeCounter() {
  let views = 0                                  // nobody outside can set this
  return {
    view() { views += 1; return views },
    get count() { return views },
  }
}
const c = makeCounter(); c.view(); c.view()
c.count   // 2
c.views   // undefined: not a property, just a captured variable
```
Classes now have real private fields (`#views`) for the same job. See [[JavaScript Prototypes and Classes]].

### 5. A closure captures the variable, not its value
```js
let currency = "EUR"
const fmt = (n) => `${n} ${currency}`
currency = "USD"
fmt(5)   // "5 USD": the closure reads the variable when it runs
```

## Gotchas

> [!warning] `var` in a loop shares one variable
> Every callback sees the final value. `let` creates a fresh binding per iteration, which fixes it.[^1]
> ```js
> const a = []; for (var i = 0; i < 3; i++) a.push(() => i)
> a.map((f) => f())   // [3, 3, 3]
> const b = []; for (let k = 0; k < 3; k++) b.push(() => k)
> b.map((f) => f())   // [0, 1, 2]
> ```

> [!warning] Closures keep memory alive
> Whatever a closure references can't be garbage-collected while the closure exists. Don't create functions inside other functions without a reason, and put shared methods on a prototype or class instead.[^1]

## Check yourself

> [!question]- Why does `bySeniority("senior")` still know `"senior"` after it returned?
> The returned function closes over `level`. The variable lives as long as the function that references it.

> [!question]- What's the TDZ, and why is it better than `var` hoisting?
> The stretch of a block before a `let`/`const` line, where reading the name throws. A loud `ReferenceError` beats a silent `undefined`.

> [!question]- Does `const` make an array immutable?
> No. It stops reassigning the variable. Use copying methods or `Object.freeze` for the contents (see [[JavaScript Collections and Immutability]]).

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> `src/filters.js` runs against `data/jobs.json`; the `["j2"]` result, the counter, the TDZ `ReferenceError`, the `var`/`let` loop results and the `"5 USD"` line were all checked with `node:assert`.

## Related

[[JavaScript Values and Types]] · [[JavaScript this Keyword]] · [[JavaScript Modules]] (module scope) · [[_React|React]]

[^1]: [[src 2026-11-29 javascript docs]]: MDN, Closures (lexical scoping, closures in loops, performance considerations)
[^2]: [[src 2026-11-29 javascript docs]]: MDN, let (block scope, temporal dead zone)
