---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[JavaScript Event Loop]]", "[[JavaScript Collections and Immutability]]", "[[JavaScript Modules]]", "[[Programming Fundamentals Memory, Stack and Heap]]"]
questions: 4
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, javascript]
---

# Front-end Interview - JavaScript Expert

> [!abstract] What this covers
> The top rung: edge cases of the event loop, garbage collection, cloning and circular imports. Tapsell's "deep command of JavaScript fundamentals" is where these come up, and all five postings can use them to probe a senior. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q15 · expert · Why can a chain of microtasks freeze the page when the same chain of `setTimeout` calls doesn't? #level/senior

> [!success]- Answer
> **Short answer:** After each task, the event loop drains the whole microtask queue, including microtasks added while draining, before it can render or take the next task. A promise callback that keeps queueing another one never lets the queue empty, so the page can't paint or handle input. Each `setTimeout` callback is a separate task, and the browser can render and process input between tasks.
>
> **Why:**
>
> ```js
> // Freezes the tab: the microtask queue never empties
> function spinMicro() { Promise.resolve().then(spinMicro); }
>
> // Page stays responsive (CPU is busy, but rendering and input get turns)
> function spinMacro() { setTimeout(spinMacro, 0); }
> ```
>
> This is a design choice: microtasks are meant for "finish this before anyone else looks at the state", like resolving promise chains consistently. The price is that they can starve everything else.
>
> Practical consequences:
> - A big synchronous loop of `await`s on already-resolved values doesn't yield to the browser. `await` is not a yield to rendering.
> - Processing 100k items with `.then()` chains still blocks; chunk with a task-level yield (`setTimeout`, `MessageChannel`, `scheduler.yield()`).
> - `MutationObserver` callbacks are microtasks too, so an observer that mutates what it observes can loop forever.
>
> **Example:**
>
> ```js
> // Product cache: getProduct is async but returns instantly from memory
> const cache = new Map();
> async function getProduct(id) { return cache.get(id); }
>
> // ✗ 50k awaits on already-resolved promises: all microtasks.
> //   The spinner never paints and clicks wait until the loop ends.
> async function buildIndex(ids) {
>   for (const id of ids) index.add(await getProduct(id));
> }
>
> // ✓ Yield to a real task every 500 items so the browser can render
> async function buildIndex2(ids) {
>   for (let i = 0; i < ids.length; i++) {
>     index.add(await getProduct(ids[i]));
>     if (i % 500 === 0) await new Promise((r) => setTimeout(r));
>   }
> }
> ```
>
> `await` only yields to other microtasks, not to rendering or input. A timer (or `scheduler.yield()`) is a real task boundary.
>
> **Common wrong answer:** "Promises are asynchronous, so they can't block." They're asynchronous relative to the current code, but they all run before the next render.
>
> **Follow-ups:** "Where does rendering happen in the loop?" → after a task and its microtasks, when the browser decides a frame is due (about every 16.7 ms at 60 Hz). rAF callbacks run just before that.
>
> **Learn it:** [[JavaScript Event Loop]]

### Q16 · expert · How does garbage collection work in V8 at a high level? #level/senior

> [!success]- Answer
> **Short answer:** Reachability: anything not reachable from roots (globals, the stack, handles held by the engine) is garbage. V8 is generational. New objects go into a small young generation that's collected often with a fast copying scavenger, since most objects die young. Survivors get promoted to the old generation, which uses mark-sweep(-compact), done mostly incrementally and concurrently to shorten pauses.
>
> **Why:** Two observations drive the design:
> 1. Most objects die young (temporary arrays, closures per render), so a cheap, frequent young-gen collection pays off.
> 2. Long pauses hurt UX, so old-gen marking is split into small steps and helper threads do much of it in parallel.
>
> What this means for front-end code:
> - Allocating lots of short-lived objects per frame (e.g., `map().filter()` chains in a 60 fps loop) causes frequent minor GCs, which can show up as jank. Reuse buffers in hot paths.
> - Old-gen leaks (Q11) grow until a major GC can't free anything.
> - Reference cycles are not a problem (unlike reference counting): two objects pointing at each other but unreachable from roots are collected.
> - `WeakMap`/`WeakSet` hold keys weakly: entries disappear when the key is otherwise unreachable, which is ideal for metadata attached to DOM nodes or objects you don't own.
> - `WeakRef` and `FinalizationRegistry` let you observe collection, but the timing is unspecified and may never happen, so never base correctness on them.
>
> ```js
> const meta = new WeakMap();
> function track(el) { meta.set(el, { seenAt: Date.now() }); }
> // when el is removed and dropped, its metadata can be collected too
> ```
>
> **Example:**
>
> ```js
> // WeakMap: tooltip data dies together with its element
> const tooltipData = new WeakMap();
> function attachTooltip(el, text) { tooltipData.set(el, { text, shownAt: 0 }); }
>
> // Hot path: don't allocate a new object per pointermove (frequent minor GCs → jank)
> const pos = { x: 0, y: 0 };                      // one object, reused
> canvas.addEventListener('pointermove', (e) => {
>   pos.x = e.offsetX; pos.y = e.offsetY;          // instead of draw({ x, y }) every event
>   draw(pos);
> });
> ```
>
> Removed elements and their tooltip data become unreachable together. In a drawing loop, reusing one object keeps the young generation quiet.
>
> **Common wrong answer:** "Setting a variable to `null` frees the memory." It only removes one reference; the object is freed later, if nothing else references it.
>
> **Follow-ups:** "How do you see GC in DevTools?" → Performance panel shows "Minor GC"/"Major GC" entries; the Memory panel's allocation timeline shows what survives.
>
> **Learn it:** [[Programming Fundamentals Memory, Stack and Heap]]

### Q17 · expert · `structuredClone` vs `JSON.parse(JSON.stringify())`: what can each copy? #level/senior

> [!success]- Answer
> **Short answer:** `structuredClone` uses the structured clone algorithm (the same one `postMessage` and IndexedDB use). It copies Dates, Maps, Sets, RegExps, typed arrays, Blobs, Errors and circular references. It throws on functions and DOM nodes, and class instances lose their prototype (they come back as plain objects). The JSON round trip only handles plain JSON data: it drops `undefined`, functions and symbols, turns Dates into strings, breaks Maps/Sets into `{}`, turns `NaN`/`Infinity` into `null` and throws on cycles.
>
> **Why:**
>
> ```js
> const original = {
>   when: new Date(),
>   tags: new Set(["a", "b"]),
>   nested: { n: 1 },
>   skip: undefined,
> };
> original.self = original; // cycle
>
> const a = structuredClone(original);
> a.when instanceof Date;   // true
> a.tags.has("a");          // true
> a.self === a;             // true, the cycle is preserved
>
> JSON.parse(JSON.stringify(original)); // TypeError: circular structure
>
> class Money { constructor(v) { this.v = v; } format() { return `${this.v} IRR`; } }
> structuredClone(new Money(5)).format; // undefined, prototype lost
> structuredClone({ fn() {} });         // DataCloneError
> ```
>
> When it matters:
> - Deep-copying state for undo or snapshots: `structuredClone`.
> - Sending data to a Worker: `postMessage` clones the same way; pass `{ transfer: [buffer] }` to move large `ArrayBuffer`s instead of copying.
> - Immutable updates in React or Redux: you usually don't deep-clone at all. Copy only the path you change (spread or Immer).
>
> **Example:**
>
> ```js
> // Undo for a report editor: snapshot the draft before each change
> const history = [];
> function edit(draft, change) {
>   history.push(structuredClone(draft));   // Dates and Sets survive the copy
>   Object.assign(draft, change);
> }
> function undo(draft) {
>   if (history.length) Object.assign(draft, history.pop());
> }
>
> const draft = { title: 'v1', dueAt: new Date('2026-12-20'), tags: new Set(['finance']) };
> edit(draft, { title: 'v2' });
> undo(draft);
> draft.title;                  // → 'v1'
> draft.dueAt instanceof Date;  // → true (a JSON copy would have given a string)
> ```
>
> A JSON-based snapshot would turn `dueAt` into a string and `tags` into `{}` after the first undo.
>
> **Common wrong answer:** "JSON stringify is the standard way to deep clone." It silently corrupts Dates, Maps and `undefined`.
>
> **Follow-ups:** "Is `structuredClone` a shallow or deep copy?" → deep.
>
> **Learn it:** [[JavaScript Collections and Immutability]]

### Q18 · expert · How do circular imports behave in ESM? #level/senior

> [!success]- Answer
> **Short answer:** ESM links all bindings first, then evaluates modules depth-first in post-order. In a cycle, one module runs before the other has finished. If it reads an imported `let`/`const`/`class` binding during evaluation, it gets a TDZ `ReferenceError`. Function declarations work because they're hoisted and initialized during linking. Fixes: move shared code into a third module, or only access the import lazily (inside a function called later).
>
> **Why:**
>
> ```js
> // a.js
> import { b } from "./b.js";
> export const a = "A";
> console.log("in a:", b);
>
> // b.js
> import { a } from "./a.js";
> export const b = "B";
> console.log("in b:", a); // ReferenceError: Cannot access 'a' before initialization
>
> // entry: import "./a.js"
> // Order: a starts → needs b → b evaluates first → b reads a (not initialized yet) → throws
> ```
>
> If `b.js` instead exported `function getA() { return a; }` and called it later, it would work: the binding is "live" and initialized by the time it's read.
>
> In practice, cycles appear in big codebases through barrel files (`index.ts` re-exporting everything) and models that import each other. In CommonJS, the same cycle doesn't throw. You get a partially filled `module.exports` (often `{}`), which leads to confusing `undefined is not a function` errors.
>
> Detect cycles with `madge --circular`, `dependency-cruiser` or ESLint `import/no-cycle`. In Nx monorepos, module-boundary rules prevent cycles between libraries.
>
> **Example:**
>
> ```js
> // api.js
> import { getToken } from './auth.js';
> export const API_URL = 'https://api.example.com';
> export const get = (path) => fetch(API_URL + path, { headers: { Authorization: getToken() } });
>
> // auth.js
> import { API_URL } from './api.js';
> const REFRESH_URL = `${API_URL}/auth/refresh`;   // ✗ read while api.js is still waiting on auth.js
> // ReferenceError: Cannot access 'API_URL' before initialization
> export const getToken = () => localStorage.getItem('token');
>
> // ✓ Fix 1: read it lazily
> export const refreshUrl = () => `${API_URL}/auth/refresh`;
> // ✓ Fix 2: move API_URL into config.js, which imports nothing
> ```
>
> Entry imports `api.js` → it needs `auth.js` → `auth.js` runs first and reads `API_URL` before `api.js` has set it.
>
> **Common wrong answer:** "ESM doesn't allow circular imports." It allows them; you just can't read an uninitialized binding.
>
> **Follow-ups:** "Why would a bundler change the behavior?" → scope hoisting can reorder evaluation; test behavior in the bundled output too.
>
> **Learn it:** [[JavaScript Modules]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - JavaScript Basics]] · [[Front-end Interview - JavaScript Intermediate]] · [[Front-end Interview - JavaScript Senior]]

> [!lesson-nav] Front-end Interview · 4 of 63
> [[Front-end Interview - JavaScript Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - TypeScript Basics|Next → TypeScript Basics]]
