---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[JavaScript Scope and Closures]]", "[[JavaScript Promises and Async Await]]", "[[JavaScript Event Loop]]", "[[Programming Fundamentals Memory, Stack and Heap]]"]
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

# Front-end Interview - JavaScript Senior

> [!abstract] What this covers
> The senior rung: memory leaks, rate-limiting calls, async concurrency and main-thread responsiveness. These are the questions that separate "knows JS" from "ships fast, stable apps", which every posting asks for. Tapsell and SnappShop push hardest on performance. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q11 · hard · How do memory leaks happen in a long-lived SPA, and how do you find them? #level/senior

> [!success]- Answer
> **Short answer:** A leak is memory that's still reachable but no longer needed. In SPAs the usual causes are listeners, intervals and subscriptions that are never removed, detached DOM nodes still referenced from JS, closures holding big data, and unbounded caches. Find them with DevTools heap snapshots: snapshot, repeat the action several times, snapshot again, compare, and search for "Detached" nodes.
>
> **Why:** The garbage collector frees only unreachable objects. Anything reachable from a root (globals, the DOM, active timers, listeners on `window`) stays alive with everything it references.
>
> ```js
> // Leak: a listener on window outlives the component
> function mountChart(el, data) {
>   const onResize = () => redraw(el, data);     // closes over el + data
>   window.addEventListener("resize", onResize);
>   // forgot: return () => window.removeEventListener("resize", onResize)
> }
>
> // Fix pattern: one AbortController per mount
> function mountChart2(el, data) {
>   const ac = new AbortController();
>   window.addEventListener("resize", () => redraw(el, data), { signal: ac.signal });
>   const id = setInterval(poll, 5000);
>   return () => { ac.abort(); clearInterval(id); };
> }
> ```
>
> In React, the same rule applies: every effect that subscribes must return a cleanup. Other common sources: global stores that keep every visited page's data, `Map` caches keyed by objects (use `WeakMap` so the entry dies with the key), third-party widgets not destroyed on route change, and `console.log` of big objects while DevTools is open.
>
> Workflow: Memory panel → heap snapshot → navigate in and out of the page 5 times → snapshot → "Comparison" view, sort by delta. The Performance monitor's JS heap and DOM node count lines show growth over time, and the "Retainers" panel tells you who keeps an object alive.
>
> **Common wrong answer:** "JS has a garbage collector, so leaks can't happen." GC only frees what's unreachable.
>
> **Follow-ups:** "When is `WeakRef` appropriate?" → rarely, for caches of expensive objects where losing an entry is fine; never for program logic.
>
> **Learn it:** [[Programming Fundamentals Memory, Stack and Heap]] · [[JavaScript Scope and Closures]]

### Q12 · hard · Debounce vs throttle: when do you use each? #level/senior

> [!success]- Answer
> **Short answer:** Debounce waits until calls stop for N ms and then runs once, which fits search-as-you-type, autosave and "resize ended". Throttle runs at most once per N ms while calls keep coming, which fits scroll, pointermove and drag. To sync visual updates with the screen, throttle to one run per frame with `requestAnimationFrame`.
>
> **Why:** Picture a user typing "laptop" quickly:
>
> - Debounce 300 ms: one request after they stop typing.
> - Throttle 300 ms: roughly one request every 300 ms while typing.
>
> ```js
> // rAF throttle: at most one update per frame, always with the latest event
> function rafThrottle(fn) {
>   let frame = null, lastArgs;
>   return (...args) => {
>     lastArgs = args;
>     if (frame) return;
>     frame = requestAnimationFrame(() => { frame = null; fn(...lastArgs); });
>   };
> }
> window.addEventListener("scroll", rafThrottle(updateStickyHeader), { passive: true });
> ```
>
> Senior details:
> - **Leading vs trailing:** debounce with `leading: true` fires on the first call (good for a submit button against double-clicks); throttle usually wants a trailing call so the final position isn't lost.
> - **maxWait:** a debounce with `maxWait` guarantees a run even if calls never stop (lodash supports this).
> - **In React:** create the debounced function once (`useMemo`/`useRef`), and cancel it in cleanup, or debounce the *value* with a `useDebouncedValue` hook.
> - Debounce reduces requests, but it doesn't solve out-of-order responses. You still need `AbortController` or key checks.
> - Often a better fix than throttling scroll is not listening at all: `IntersectionObserver` for "is it visible", CSS `position: sticky` for headers.
>
> **Example:**
>
> ```js
> function debounce(fn, ms) {
>   let t;
>   return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
> }
>
> let inflight;
> const search = debounce(async (q) => {
>   inflight?.abort();                               // cancel the older, slower request
>   inflight = new AbortController();
>   try {
>     const res = await fetch(`/api/products?q=${encodeURIComponent(q)}`, { signal: inflight.signal });
>     renderResults(await res.json());
>   } catch (e) {
>     if (e.name !== 'AbortError') throw e;
>   }
> }, 300);
>
> input.addEventListener('input', (e) => search(e.target.value));
> // "lap" then "laptop stand": only "laptop stand" results render,
> // even if the "lap" response would have arrived last
> ```
>
> Debounce cuts the number of requests. `AbortController` stops an older response from overwriting newer results.
>
> **Common wrong answer:** Swapping the definitions, or debouncing scroll handlers (the UI then updates only after scrolling stops).
>
> **Follow-ups:** "Implement both" → [[Front-end Interview - Live Coding Intermediate]].
>
> **Learn it:** [[JavaScript Scope and Closures]] · [[JavaScript Event Loop]]

### Q13 · hard · Sequential vs parallel `await`: spot the bug in a loop of awaits. #level/senior

> [!success]- Answer
> **Short answer:** `for (const id of ids) await fetchOrder(id)` waits for each request before starting the next, so total time is the sum of all of them. If the requests are independent, start them all and wait once: `await Promise.all(ids.map(fetchOrder))`. If there are many, limit concurrency with a small pool so you don't flood the server or the browser's per-host connection limit.
>
> **Why:**
>
> ```js
> // Sequential: 10 requests × 200 ms ≈ 2 s
> for (const id of ids) results.push(await fetchOrder(id));
>
> // Parallel: ≈ 200 ms (the slowest one)
> const results = await Promise.all(ids.map(fetchOrder));
>
> // Hidden sequential: awaiting inside forEach doesn't wait at all
> ids.forEach(async (id) => { await save(id); }); // fire-and-forget, errors unhandled
>
> // Start early, await late: both run at the same time
> const userP = getUser();
> const cartP = getCart();
> const [user, cart] = [await userP, await cartP];
> // (prefer Promise.all here: if cartP rejects while you're still awaiting userP,
> //  it can show up as an unhandled rejection)
> ```
>
> When sequential is right: each step depends on the previous result (pagination with cursors), order of side effects matters (migrations), or you must respect a rate limit.
>
> For "many but not all at once", use a concurrency limiter (see [[Front-end Interview - Live Coding Expert]]) or `p-limit`. With `Promise.all`, one failure rejects the whole thing; use `allSettled` if partial success is acceptable.
>
> **Common wrong answer:** "`forEach` with an async callback runs them in order." It doesn't wait for anything.
>
> **Follow-ups:** "How about `for await…of`?" → it consumes async iterables (streams, paginated generators) one item at a time; it's sequential by design.
>
> **Learn it:** [[JavaScript Promises and Async Await]]

### Q14 · hard · What is a long task, and how do you keep the main thread responsive? #level/senior

> [!success]- Answer
> **Short answer:** A long task is anything that blocks the main thread for more than 50 ms. During it the browser can't respond to input or paint, so INP gets worse. Fixes: split the work into chunks and yield between them (`scheduler.yield()` where supported, otherwise `setTimeout`/`MessageChannel`), move CPU-heavy work to a Web Worker, avoid layout thrashing, and do less work per interaction.
>
> **Why:** The main thread runs JS, style, layout and paint. A 300 ms JSON-processing loop means a tap during that time waits ≥ 300 ms before anything happens.
>
> ```js
> // Chunk work and yield so input can be handled between chunks
> async function processAll(items) {
>   let last = performance.now();
>   for (const item of items) {
>     process(item);
>     if (performance.now() - last > 40) {   // stay under the 50 ms budget
>       await yieldToMain();
>       last = performance.now();
>     }
>   }
> }
> function yieldToMain() {
>   if (globalThis.scheduler?.yield) return scheduler.yield();   // keeps priority
>   return new Promise((r) => setTimeout(r, 0));
> }
> ```
>
> Other tools:
> - **Web Worker** for parsing, sorting or filtering big data, image processing, crypto. Communicate with `postMessage` (transfer `ArrayBuffer`s to avoid copies).
> - **Layout thrashing:** reading layout (`offsetHeight`) after writing styles in a loop forces a synchronous layout each time. Batch reads, then writes.
> - **In React:** `startTransition` marks updates as interruptible, and `useDeferredValue` keeps the input snappy while the list re-renders later.
> - **Measure:** Performance panel (red-flagged long tasks), the Long Animation Frames API in the field, and INP attribution from the `web-vitals` library.
>
> **Common wrong answer:** "Make it `async`." Wrapping CPU work in a promise doesn't move it off the main thread. Only yielding or a Worker does.
>
> **Follow-ups:** "Why not `requestIdleCallback` for everything?" → it may never run on a busy page and is for low-priority work only.
>
> **Learn it:** [[JavaScript Event Loop]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - JavaScript Basics]] · [[Front-end Interview - JavaScript Intermediate]] · [[Front-end Interview - JavaScript Expert]]

> [!lesson-nav] Front-end Interview · 3 of 63
> [[Front-end Interview - JavaScript Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - JavaScript Expert|Next → JavaScript Expert]]
