---
type: map
status: draft
sources: ["[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [JavaScript, JavaScript map, JS, ECMAScript]
tags: [javascript, language]
---

# JavaScript

> [!abstract] What this topic is
> Modern JavaScript as of **ECMAScript 2026** (with Temporal and `using` from the finished ES2027 list), taught from MDN, the ECMA-262 spec and TC39's proposal lists, fetched 2026-11.
> By the end you can explain every "why did that happen?" in a JavaScript codebase (coercion, `this`, async ordering) and use the newest built-ins with confidence.

## The running example

You're building **the job feed** of the [[_Job Board|Job Board]] in plain JavaScript: reading filters from the URL, a `Job` class, fetching pages of jobs, saving jobs, grouping and matching tags, and "posted 2d ago" labels.
Each note adds one file to a small `job-feed/` project (see [[JavaScript Overview]]), which later becomes TypeScript in `apps/web`.

## The journey

```mermaid
flowchart LR
  subgraph why["Start"]
    A["JavaScript Overview"]
  end
  subgraph core["The language core"]
    B["JavaScript Values and Types"] --> C["JavaScript Scope and Closures"] --> D["JavaScript this Keyword"] --> E["JavaScript Prototypes and Classes"] --> F["JavaScript Modules"]
  end
  subgraph async["Running code over time"]
    G["JavaScript Event Loop"] --> H["JavaScript Promises and Async Await"] --> I["JavaScript Iterators and Generators"] --> J["JavaScript Error Handling"]
  end
  subgraph builtins["Modern built-ins"]
    K["JavaScript Collections and Immutability"] --> L["JavaScript Temporal"]
  end
  A --> B
  F --> G
  J --> K
  class A,B,C,D,E,F,G,H,I,J,K,L internal-link
```
*Click a box to open that note. Read left to right; each group builds on the one before.*

## Reading order

| # | Note | You'll learn | The job feed gets… |
|---|---|---|---|
| 1 | [[JavaScript Overview]] | ECMAScript, TC39 stages, what ES2023–ES2026 added | the project and the Node 26 baseline |
| 2 | [[JavaScript Values and Types]] | primitives vs objects, coercion, `===` vs `==`, `??` | URL filters parsed into real types |
| 3 | [[JavaScript Scope and Closures]] | `let`/`const`/`var`, TDZ, closures | `src/filters.js` filter factories |
| 4 | [[JavaScript this Keyword]] | how calls set `this`, arrows, `bind` | a Save button that keeps its `this` |
| 5 | [[JavaScript Prototypes and Classes]] | the prototype chain, classes, `#private`, `extends` | `src/job.js`, the `Job` model |
| 6 | [[JavaScript Modules]] | ESM vs CommonJS, `require(esm)`, JSON imports, top-level `await` | a split codebase and a legacy `.cjs` helper |
| 7 | [[JavaScript Event Loop]] | stack, tasks, microtasks, run-to-completion | predictable log order and a page that doesn't freeze |
| 8 | [[JavaScript Promises and Async Await]] | promise states, `await`, `Promise.all` and friends, timeouts | `src/api.js` with parallel requests |
| 9 | [[JavaScript Iterators and Generators]] | protocols, generators, iterator helpers, async generators | lazy "top 2 remote" and paged loading |
| 10 | [[JavaScript Error Handling]] | custom errors, `cause`, `Error.isError`, `using` | `src/errors.js` and the right screen per failure |
| 11 | [[JavaScript Collections and Immutability]] | `Map`, `Set` methods, `WeakMap`, grouping, copying, `structuredClone` | tag counts, skill matching, safe edits |
| 12 | [[JavaScript Temporal]] | `Instant`, `ZonedDateTime`, `PlainDate`, `Duration` | `src/dates.js`: "posted 2d ago", local times |

## Practice

Coming next: no scenario or capstone yet.

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Reference

- Types on top of all this: [[_TypeScript|TypeScript]] ([[TypeScript Overview]], [[TypeScript Modules]], [[TypeScript Unions and Narrowing]])
- Validating outside data: [[_Zod|Zod]]
- Where it runs: [[_Node Backend|Node Backend]] · [[_Web Platform|Web Platform]]

## Not covered yet

Regular expressions (incl. the `v` flag, `RegExp.escape`, modifiers) · typed arrays, `ArrayBuffer`, base64 on `Uint8Array` · `Proxy` and `Reflect` · `WeakRef` and `FinalizationRegistry` · getters/setters and property descriptors in depth · tagged templates · `Intl` formatting · `JSON.rawJSON` and reviver source access · `Math.sumPrecise` (not in Node yet) · Node's `process.nextTick` and event loop phases · Web Workers and `SharedArrayBuffer`/`Atomics` · decorators (stage 2.7) · `Promise.allKeyed` (stage 3)

Source: [[src 2026-11-29 javascript docs]]
