---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[JavaScript this Keyword]]", "[[JavaScript Prototypes and Classes]]", "[[JavaScript Event Loop]]", "[[JavaScript Promises and Async Await]]", "[[JavaScript Modules]]"]
questions: 5
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, javascript]
---

# Front-end Interview - JavaScript Intermediate

> [!abstract] What this covers
> The middle rung: `this`, prototypes, the event loop's ordering, promise combinators and module systems. Every posting expects this, and Tapsell names prototypes, async patterns and module systems explicitly. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q6 · medium · How is `this` decided? #level/mid

> [!success]- Answer
> **Short answer:** By how the function is called, not where it's defined. Four rules, in priority order: `new` → the new object; `call`/`apply`/`bind` → the given object; method call `obj.fn()` → `obj`; plain call `fn()` → `undefined` in strict mode (the global object in sloppy mode). Arrow functions have no own `this`; they use the enclosing scope's.
>
> **Why:**
>
> ```js
> "use strict";
> const order = {
>   id: 7,
>   show() { return this.id; },
>   later() { setTimeout(() => console.log(this.id)); }, // arrow: this = order
> };
> order.show();              // 7
> const f = order.show;
> f();                       // TypeError: this is undefined (method "lost" its object)
> f.call({ id: 9 });         // 9
> const bound = order.show.bind(order);
> bound();                   // 7, bind fixes this permanently
> order.later();             // logs 7
> ```
>
> The "lost `this`" bug happens whenever you pass a method as a callback: `button.addEventListener("click", obj.handle)` calls it with `this` = the button. Fixes: an arrow wrapper, `bind`, or class fields with arrow functions (`handle = () => {}`).
>
> `bind` can't be overridden by a later `call`, and arrow functions ignore `call`/`bind` for `this`. Classes and ES modules run in strict mode automatically.
>
> **Example:**
>
> ```js
> 'use strict';
> class CheckoutButton {
>   constructor(cartId) { this.cartId = cartId; }
>   onClick() { return fetch(`/api/carts/${this.cartId}/checkout`, { method: 'POST' }); }
>   onClickArrow = () => fetch(`/api/carts/${this.cartId}/checkout`, { method: 'POST' });
> }
> const btn = new CheckoutButton(42);
>
> el.addEventListener('click', btn.onClick);
> // ✗ TypeError: Cannot read properties of undefined (reading 'cartId')
> //   the method was passed without its object, so this isn't btn
>
> el.addEventListener('click', btn.onClick.bind(btn));   // ✓ bind
> el.addEventListener('click', () => btn.onClick());     // ✓ call it as a method
> el.addEventListener('click', btn.onClickArrow);        // ✓ arrow class field
> ```
>
> Passing `btn.onClick` hands over the function only. `this` is decided when it is called, and the caller is no longer `btn`.
>
> **Common wrong answer:** "`this` refers to the function itself" or "to where the function was written". It's decided at the call site (except for arrows).
>
> **Follow-ups:** "What's `this` inside a DOM listener declared with `function`?" → the element (`e.currentTarget`).
>
> **Learn it:** [[JavaScript this Keyword]]

### Q7 · medium · Explain the prototype chain. What does `class` really create? #level/mid

> [!success]- Answer
> **Short answer:** Every object has an internal `[[Prototype]]` link. When a property isn't found on the object, the lookup walks the chain until it finds it or reaches `null`. `class` creates a constructor function; its methods live on `Ctor.prototype`, and `extends` links both the prototypes and the constructors. It adds real rules too: must be called with `new`, strict mode, non-enumerable methods.
>
> **Why:**
>
> ```js
> class Animal {
>   constructor(name) { this.name = name; } // own property on each instance
>   speak() { return `${this.name} makes a sound`; } // on Animal.prototype
> }
> class Dog extends Animal {
>   speak() { return `${super.speak()} (woof)`; }
> }
> const d = new Dog("Rex");
>
> Object.getPrototypeOf(d) === Dog.prototype;             // true
> Object.getPrototypeOf(Dog.prototype) === Animal.prototype; // true
> d.hasOwnProperty("speak");                               // false: it's inherited
> typeof Dog;                                              // "function"
> ```
>
> Methods are shared by all instances through the prototype (one copy in memory), while class fields (`count = 0`, `handle = () => {}`) are created per instance.
>
> `Object.create(proto)` makes an object with a chosen prototype; `Object.create(null)` makes a dictionary with no inherited keys (no `toString`, no `__proto__` surprises).
>
> Modifying built-in prototypes (`Array.prototype.myFn = …`) is a classic source of bugs, and it matters a lot for SDKs embedded in other people's pages (Tapsell).
>
> **Example:**
>
> ```js
> class ApiError extends Error {
>   constructor(status, message) {
>     super(message);
>     this.name = 'ApiError';
>     this.status = status;                         // own property
>   }
>   get retryable() { return this.status >= 500; }  // on ApiError.prototype
> }
> class AuthError extends ApiError {
>   constructor() { super(401, 'Session expired'); this.name = 'AuthError'; }
> }
>
> const err = new AuthError();
> err instanceof ApiError;               // → true (walks the chain)
> err.retryable;                         // → false, found on ApiError.prototype
> Object.hasOwn(err, 'retryable');       // → false
> Object.hasOwn(err, 'status');          // → true
> // err → AuthError.prototype → ApiError.prototype → Error.prototype → Object.prototype → null
> ApiError(500, 'x');                    // ✗ TypeError: class needs `new`
> ```
>
> `instanceof` and method lookup both just follow the prototype links. Your error handler can check `err instanceof ApiError` for any subclass.
>
> **Common wrong answer:** "JS classes work like Java classes." Under the hood it's still prototype delegation; you can change a prototype at runtime and all instances see it.
>
> **Follow-ups:** "What do `#private` fields add?" → real privacy enforced by the language, not by convention.
>
> **Learn it:** [[JavaScript Prototypes and Classes]]

### Q8 · medium · What does this print? `console.log(1); setTimeout(()=>console.log(2)); Promise.resolve().then(()=>console.log(3)); console.log(4);` #level/mid

> [!success]- Answer
> **Short answer:** `1 4 3 2`. Synchronous code runs first (1, 4). When the call stack empties, the microtask queue drains completely (3). Then the event loop picks the next task, the timer (2).
>
> **Why:** The event loop repeats: run one task → drain all microtasks → maybe render → next task.
>
> | Queue | What goes there |
> |---|---|
> | Tasks (macrotasks) | `setTimeout`, `setInterval`, I/O, UI events, `MessageChannel` |
> | Microtasks | promise reactions (`.then`, code after `await`), `queueMicrotask`, `MutationObserver` |
>
> A harder variant interviewers like:
>
> ```js
> async function a() {
>   console.log("a1");
>   await null;            // the rest of a() becomes a microtask
>   console.log("a2");
> }
> console.log("start");
> setTimeout(() => console.log("timeout"), 0);
> a();
> Promise.resolve().then(() => console.log("then"));
> console.log("end");
> // start, a1, end, a2, then, timeout
> ```
>
> `a1` runs synchronously because an async function runs until its first `await`. `a2` was queued before `then`, so it prints first.
>
> `setTimeout(fn, 0)` isn't really 0 ms: browsers clamp nested timers to about 4 ms, and the callback waits for every microtask and possibly a render.
>
> **Example:**
>
> ```js
> saveBtn.addEventListener('click', () => {
>   status.textContent = 'Saving…';            // DOM changed, not painted yet
>   Promise.resolve().then(() => {
>     exportToCsv(rows);                       // 800 ms of sync work in a microtask
>     status.textContent = 'Saved';
>   });
> });
> // ✗ The user never sees "Saving…": the browser paints only after the task
> //   AND every microtask have finished.
>
> saveBtn.addEventListener('click', () => {
>   status.textContent = 'Saving…';
>   requestAnimationFrame(() => setTimeout(() => {  // run after the next paint
>     exportToCsv(rows);
>     status.textContent = 'Saved';
>   }));
> });
> ```
>
> Moving work into a promise callback doesn't let the page paint. `requestAnimationFrame` + `setTimeout` runs it after the next frame. Moving the work to a Worker is better still.
>
> **Common wrong answer:** "1 4 2 3, because the timer was registered first." Microtasks always run before the next task.
>
> **Follow-ups:** "Where does `requestAnimationFrame` fit?" → before the next paint, after microtasks; not in either queue above.
>
> **Learn it:** [[JavaScript Event Loop]]

### Q9 · medium · `Promise.all` vs `allSettled` vs `race` vs `any`? #level/mid

> [!success]- Answer
> **Short answer:** `all` resolves with all values or rejects on the first rejection. `allSettled` always resolves, with `{status, value | reason}` for each. `race` settles like the first promise to settle (success or failure). `any` resolves with the first success and rejects with an `AggregateError` only if all fail.
>
> **Why:** Pick by what failure should mean:
>
> ```js
> // all: every piece is required (page can't render without both)
> const [user, cart] = await Promise.all([getUser(), getCart()]);
>
> // allSettled: show what you can, report the rest
> const results = await Promise.allSettled(widgets.map(loadWidget));
> const ok = results.filter(r => r.status === "fulfilled").map(r => r.value);
>
> // race: implement a timeout
> const withTimeout = (p, ms) =>
>   Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
>
> // any: fastest working mirror / CDN
> const res = await Promise.any(mirrors.map(url => fetch(url)));
> ```
>
> Important detail: `Promise.all` rejecting doesn't cancel the other requests; they keep running. To really cancel, pass an `AbortSignal` to each `fetch` and abort it. Modern alternative for timeouts: `fetch(url, { signal: AbortSignal.timeout(5000) })`.
>
> All four accept any iterable and wrap non-promise values with `Promise.resolve`. With an empty array, `all` and `allSettled` resolve immediately with `[]`, `any` rejects, and `race` stays pending forever.
>
> **Common wrong answer:** "`race` returns the first successful result." That's `any`.
>
> **Follow-ups:** "Can you implement `Promise.all`?" → see [[Front-end Interview - Live Coding Intermediate]].
>
> **Learn it:** [[JavaScript Promises and Async Await]]

### Q10 · medium · ES modules vs CommonJS? #level/mid

> [!success]- Answer
> **Short answer:** ESM uses static `import`/`export`. The structure is known before the code runs, so bundlers can tree-shake it. It gives live bindings, supports top-level `await` and loads asynchronously. CommonJS `require` is a synchronous function call at runtime that returns a copy of `module.exports`, which is hard to tree-shake.
>
> **Why:**
>
> ```js
> // counter.mjs (ESM)
> export let count = 0;
> export const inc = () => count++;
> // main.mjs
> import { count, inc } from "./counter.mjs";
> inc();
> console.log(count); // 1, live binding: you see the exporter's current value
>
> // counter.cjs (CommonJS)
> let count = 0;
> module.exports = { count, inc: () => count++ };
> // main.cjs
> const { count, inc } = require("./counter.cjs");
> inc();
> console.log(count); // 0, you copied the value at require time
> ```
>
> Other differences: ESM is always strict mode, has no `__dirname` (use `import.meta.url`, or `import.meta.dirname` in recent Node versions), and needs file extensions in Node. Dynamic loading in ESM is `import()`, which returns a promise and is how code splitting works.
>
> Interop: ESM can import CJS (you get `module.exports` as the default export). Requiring ESM from CJS used to be impossible; recent Node versions support `require()` of synchronous ESM graphs. Check the version you target.
>
> For the browser: `<script type="module">` is deferred by default, runs once even if included twice, and follows CORS rules.
>
> **Example:**
>
> ```js
> // Load the heavy chart library only when the user opens the Reports tab
> reportsTab.addEventListener('click', async () => {
>   const { renderChart } = await import('./charts.js');   // own chunk, fetched on demand
>   renderChart(document.querySelector('#chart'), salesData);
> });
>
> // Tree-shaking depends on static ESM imports
> import { debounce } from 'lodash-es';   // ✓ ships about one function
> const _ = require('lodash');             // ✗ CommonJS: the whole library ships
> ```
>
> `import()` is where bundlers split code. Prefer `-es` / ESM builds of libraries so unused exports can be dropped.
>
> **Common wrong answer:** "They're just different syntax." The loading model (static vs dynamic, live vs copied bindings) is the real difference.
>
> **Follow-ups:** "Why do barrel files hurt?" → importing one name can pull in the whole re-exported graph if tree-shaking can't prove there are no side effects.
>
> **Learn it:** [[JavaScript Modules]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - JavaScript Basics]] · [[Front-end Interview - JavaScript Senior]] · [[Front-end Interview - JavaScript Expert]]

> [!lesson-nav] Front-end Interview · 2 of 63
> [[Front-end Interview - JavaScript Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - JavaScript Senior|Next → JavaScript Senior]]
