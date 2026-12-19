---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [what is JavaScript, ECMAScript, ES2026, TC39, TC39 stages, JS editions]
tags: [enriched, javascript, language]
---

# JavaScript Overview

> [!abstract] In one breath
> JavaScript is the language every browser runs and Node runs on servers. Its standard is **ECMAScript**, written by the TC39 committee, which ships one edition a year: **ECMAScript 2026 (17th edition)** is current, and Temporal plus `using` are finished and waiting for ES2027 (as of 2026-11).

## The story

You're building **the job feed** of the job board (see [[_Job Board|Job Board]]): the list a candidate scrolls, filters, saves jobs from, and sees "posted 2d ago" on.
Before React and TypeScript enter, the feed is plain JavaScript, and every classic trap shows up: `"false"` from the URL counts as true, a click handler loses `this`, three API calls run one after another instead of together, and "posted at 14:30" is wrong in Tokyo.
These notes build that feed one concept at a time, so each trap has a home.

## The picture

```mermaid
flowchart TB
  S0["Stage 0-1<br/>idea, problem"] --> S2["Stage 2<br/>draft design"] --> S27["Stage 2.7<br/>spec done, tests"] --> S3["Stage 3<br/>engines implement"] --> S4["Stage 4<br/>finished"]
  S4 --> ED["Next yearly edition<br/>ES2026, ES2027…"]
  S3 -.->|"browsers often ship here"| RUN["Chrome, Firefox,<br/>Safari, Node"]
```
*A feature becomes "JavaScript" by moving through TC39's stages. Stage 4 needs two shipping implementations, so engines usually ship it before the yearly edition names it.*[^1]

## How it works

### 1. Engine plus host
The **engine** (V8, SpiderMonkey, JavaScriptCore) runs the language: syntax, `Promise`, `Map`, `Temporal`. The **host** (a browser, Node) adds everything else: `fetch`, the DOM, timers, files.[^2]

| Comes from the language (ECMAScript) | Comes from the host |
|---|---|
| `Array`, `Map`, `Promise`, `class`, `import` | `fetch`, `setTimeout`, `document`, `structuredClone` |
| the job queue and run-to-completion | how tasks are scheduled, rendering, I/O |

That split is why the event loop is half language, half host (see [[JavaScript Event Loop]]).

### 2. How a feature gets in
TC39's process has six stages. The two that matter in practice:[^1]
- **Stage 3**: "recommended for implementation". Engines start shipping it, sometimes behind a flag.
- **Stage 4**: "complete and ready to be included in the standard. No further changes will be made". It needs two compatible implementations that pass the test suite (Test262).

Each March, stage 4 proposals are merged and the new edition branches; the Ecma General Assembly ratifies it around July.[^1]

### 3. What's new in the last four editions
Each row lists what you'll actually use. All of it is covered in these notes.[^3]

| Edition | Highlights | Note |
|---|---|---|
| **ES2023** | `toSorted`, `toReversed`, `toSpliced`, `with`, `findLast` | [[JavaScript Collections and Immutability]] |
| **ES2024** | `Object.groupBy`, `Map.groupBy`, `Promise.withResolvers` | collections, [[JavaScript Promises and Async Await]] |
| **ES2025** | `Iterator` helpers, `Set` methods (`union`, `intersection`…), JSON modules + import attributes, `Promise.try`, `RegExp.escape`, `Float16Array` | [[JavaScript Iterators and Generators]], [[JavaScript Modules]] |
| **ES2026** | `Iterator.concat`, `Array.fromAsync`, `Error.isError`, `Map`/`WeakMap` `getOrInsert`, `Uint8Array` base64/hex, `Math.sumPrecise`, `JSON.rawJSON` | iterators, [[JavaScript Error Handling]], collections |

### 4. Finished, but waiting for ES2027
These reached stage 4 and list 2027 as their publication year (as of 2026-11):[^4]
- **Temporal**, the date and time API that replaces `Date`. Ships in Chrome 144, Firefox 139, Safari 27.3 and Node 26. See [[JavaScript Temporal]].
- **Explicit Resource Management** (`using`, `await using`, `DisposableStack`). Ships in Chrome 134, Firefox 141, Safari 27.3 and Node 24. See [[JavaScript Error Handling]].
- **Iterator** additions: chunking, `includes`, `join`, and joint iteration (`Iterator.zip`). Browser support is partial and Node 26 has none of them yet.

> [!tip] "In the spec" and "safe to use" are different questions
> The spec says what the language *is*. Whether your users have it depends on their browser version. Check MDN's compatibility table, or the Baseline badge, before shipping a new built-in.[^4]

### 5. Still in progress
As of 2026-12-15, Import Text is on the finished list. Await Dictionary and Deferring Module Evaluation remain in the pipeline.[^lab]

## History

- In the November 2026 snapshot, Import Text appeared at stage 3.[^5]
Don't use these in the job board yet. Check the [TC39 proposals list](https://github.com/tc39/proposals) for their current stage.

## The job feed sandbox

Every note adds a file to one small project. It stands in for the logic that will later live in `apps/web` as TypeScript (see [[_Job Board|Job Board]]); the data is a stub for the `packages/db` slice.

```text
job-feed/
├─ package.json        # { "type": "module" }: every .js file is an ES module
├─ data/jobs.json      # 4 sample jobs using the Job Board field names
└─ src/
   ├─ filters.js       # closures: filter factories        → Scope and Closures
   ├─ job.js           # the Job class                     → Prototypes and Classes
   ├─ stats.js         # live bindings                     → Modules
   ├─ api.js           # fetch + async/await + pagination  → Promises, Iterators
   ├─ errors.js        # HttpError, JobNotFoundError        → Error Handling
   └─ dates.js         # Temporal helpers                   → Temporal
```
Run it with **Node 26** (current LTS, as of 2026-11), because it is the first Node line with Temporal and `getOrInsert`.[^6]

## Where TypeScript comes in

JavaScript checks types only at runtime, when the code is already running. TypeScript adds a type checker on top and then erases the types, so everything in these notes is still what runs. See [[_TypeScript|TypeScript]] and [[TypeScript Overview]].

## Review exercise

The same feed runs on phones and Node. A passing build says little about which methods a customer can call.[^lab]

**Who supplies fetch?** ECMAScript defines promises. The browser or Node supplies the network operation that returns one.

Treat edition, proposal stage and runtime availability as three independent questions. Probe optional APIs at the boundary and test both implementations. Syntax needs a compatible parser before any probe can run.[^lab]

### Can a finished proposal be unavailable? #level/mid

Stage 4 records standardization progress. A runtime may still lack an implementation.[^lab]

```mermaid
flowchart LR
  A["Target runtime"] --> B["Capability probe"] --> C["Fallback"]
```
*Target runtime → Capability probe → Fallback in the example below.*[^lab]

Use `src/support.mjs` for this isolated job-feed exercise. Run `node src/support.mjs`.

```js
import assert from "node:assert/strict"
const first = (xs = [2, 1], modern = true) =>
  modern && typeof xs.toSorted === "function"
    ? xs.toSorted((a,b) => a-b)[0]
    : [...xs].sort((a,b) => a-b)[0] // preserve input
assert.equal(first(), first(undefined,false))
```

### What can break #level/senior

**Why can a feature check fail before it executes?** An older parser rejects unfamiliar syntax while loading the file. Deliver compatible syntax or isolate that module.[^lab]

**Does copying an array before sorting protect nested records from an impure comparator?** Sorting a copy protects the array order, but it still shares objects. A comparator that edits a job can affect both views.[^lab]

### Try it before reading the answer

Make the fallback mutate the input. Which test catches it?

> [!example]- One way to check your solution
> Pass a named [2,1] array, call the fallback and assert that the original first value is still 2.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What makes a proposal "JavaScript" for real?
> Stage 4: two compatible shipping implementations, tests in Test262, and editor sign-off. It then lands in the next yearly edition.

> [!question]- Is `fetch` part of JavaScript?
> No. It's provided by the host (browsers, Node). The language itself has no I/O.

> [!question]- Temporal is stage 4 but not in ES2026. Can you use it?
> Yes, where engines ship it (Chrome 144+, Firefox 139+, Safari 27.3+, Node 26+). The edition only names it later.

> [!ai] Verified (2026-11-29)
> Editions and their contents come from the ECMA-262 draft's Introduction (dated 2026-11-24); stages and years from `tc39/proposals`; support versions from `@mdn/browser-compat-data` 8.1.11.
> The original November examples were run on Node 24.22.3 and Node 26.13.1, with `node:assert` checking each printed result.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Values and Types]] · [[JavaScript Event Loop]] · [[_TypeScript|TypeScript]] · [[_Node Backend|Node Backend]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 javascript docs]]: TC39 process document (stages, spec schedule)
[^2]: [[src 2026-11-29 javascript docs]]: MDN, Execution model → The engine and the host
[^3]: [[src 2026-11-29 javascript docs]]: ECMA-262 draft (2026-11-24), Introduction
[^4]: [[src 2026-11-29 javascript docs]]: tc39 finished-proposals.md; browser-compat-data 8.1.11
[^5]: [[src 2026-11-29 javascript docs]]: tc39 proposals README (Stage 3, Stage 2.7); browser-compat-data (Promise.allKeyed)
[^6]: [[src 2026-11-29 javascript docs]]: nodejs.org dist index (26.13.1 LTS "Lithium", 2026-11-10)

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — TC39 finished proposals, Node globals and MDN compatibility data. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 1 of 62
> [[_JavaScript|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Values and Types|Next → Values and Types]]
