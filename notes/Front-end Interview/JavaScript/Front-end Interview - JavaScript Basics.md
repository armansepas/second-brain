---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[JavaScript Scope and Closures]]", "[[JavaScript Values and Types]]", "[[JavaScript Overview]]"]
questions: 5
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior]
aliases: []
tags: [interview, front-end-interview, javascript]
---

# Front-end Interview - JavaScript Basics

> [!abstract] What this covers
> The first rung of JavaScript: scope, equality, types, closures and DOM events. All five postings (SnappBox, Azki, SnappShop, Tapsell, Hamrah Mechanic) expect this, and Tapsell explicitly lists DOM, closures and the event loop. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q1 · easy · What's the difference between `var`, `let` and `const`?

> [!success]- Answer
> **Short answer:** `var` is function-scoped and hoisted with the value `undefined`. `let` and `const` are block-scoped and live in the temporal dead zone (TDZ) until their declaration line runs. `const` forbids reassigning the binding, not mutating the object it points to.
>
> **Why:** All three declarations are hoisted, meaning the engine knows about the name from the start of its scope. The difference is what happens before the declaration line:
>
> ```js
> console.log(a); // undefined: var is hoisted and initialised to undefined
> var a = 1;
>
> console.log(b); // ReferenceError: b is in the TDZ
> let b = 2;
>
> if (true) { var x = 1; let y = 2; }
> console.log(x); // 1, var ignores blocks
> console.log(y); // ReferenceError, let is block-scoped
>
> const user = { name: "Kiana" };
> user.name = "K";     // fine: the object is mutable
> // user = {};        // TypeError: assignment to constant variable
> ```
>
> The classic loop bug shows why block scope matters: with `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` you get `3 3 3`, because there's one shared `i`. With `let`, each iteration gets a fresh binding, so you get `0 1 2`.
>
> Top-level `var` in a classic script also creates a property on `window`; `let`/`const` don't. Modern code uses `const` by default, `let` when you reassign, and avoids `var`.
>
> **Example:**
>
> ```js
> // One click handler per dashboard tab
> const tabs = ['Orders', 'Returns', 'Invoices'];
> const withVar = [], withLet = [];
> for (var i = 0; i < tabs.length; i++) withVar.push(() => tabs[i]);
> for (let k = 0; k < tabs.length; k++) withLet.push(() => tabs[k]);
> withVar[0]();   // → undefined (every handler sees i === 3)
> withLet[0]();   // → 'Orders'  (each loop turn has its own k)
>
> const config = { apiUrl: '/v1' };
> config.apiUrl = '/v2';   // ✓ const allows changing the object
> // config = {};          // ✗ TypeError: Assignment to constant variable
>
> console.log(discount);   // ✗ ReferenceError: Cannot access 'discount' before initialization
> let discount = 0.1;
> ```
>
> The `var` loop shares one `i`, so by the time a tab is clicked it is already 3. `let` creates a new binding per iteration.
>
> **Common wrong answer:** "`const` makes the value immutable." It only freezes the binding. Use `Object.freeze` (shallow) for the value.
>
> **Follow-ups:** "What's the TDZ?" → the time between entering a scope and running the `let`/`const` line, where reading the name throws.
>
> **Learn it:** [[JavaScript Scope and Closures]]

### Q2 · easy · `==` vs `===`: what happens with each?

> [!success]- Answer
> **Short answer:** `==` converts the operands to a common type before comparing (`'1' == 1` is `true`). `===` compares type and value with no conversion. Use `===`; the one accepted idiom for `==` is `x == null`, which checks `null` or `undefined` at once.
>
> **Why:** Loose equality follows the "abstract equality" algorithm, which has surprising rules:
>
> ```js
> 0 == "";            // true  ("" → 0)
> "0" == false;       // true  (both → 0)
> null == undefined;  // true  (special rule)
> null == 0;          // false (null only equals undefined)
> [] == false;        // true  ([] → "" → 0)
> NaN == NaN;         // false, NaN never equals anything
> ```
>
> Strict equality has only two odd cases: `NaN === NaN` is `false` and `+0 === -0` is `true`. `Object.is` fixes both (`Object.is(NaN, NaN)` is `true`), and React uses `Object.is` to compare state and dependencies.
>
> For objects, both operators compare references, not contents: `{} === {}` is `false`.
>
> **Example:**
>
> ```js
> // <input type="number"> always gives you a string
> const qty = document.querySelector('#qty').value;   // '0'
> qty == 0;              // → true
> qty === 0;             // → false
> Number(qty) === 0;     // → true  ✓ convert explicitly, then compare
> '' == 0;               // → true  (an empty field looks like 0!)
>
> // The one useful ==: null OR undefined from an API
> const order = { coupon: null, note: undefined, discount: 0 };
> order.coupon == null;    // → true
> order.note == null;      // → true
> order.discount == null;  // → false ✓ 0 is a real value
> !order.discount;         // → true  ✗ a falsy check treats 0 as "missing"
> ```
>
> Convert form input with `Number()` and compare with `===`. Use `== null` only to catch both null and undefined.
>
> **Common wrong answer:** "`===` compares deeply." No, objects compare by reference.
>
> **Follow-ups:** "How do you check for NaN?" → `Number.isNaN(x)`, not the global `isNaN`, which coerces first.
>
> **Learn it:** [[JavaScript Values and Types]]

### Q3 · easy · Name the primitive types. How are objects passed to functions?

> [!success]- Answer
> **Short answer:** Seven primitives: `string`, `number`, `bigint`, `boolean`, `undefined`, `symbol`, `null`. Everything else is an object (arrays, functions, dates…). JavaScript always passes by value, but for objects the value is a reference, so mutation inside a function is visible outside, while reassigning the parameter isn't.
>
> **Why:**
>
> ```js
> function mutate(o) { o.count++; }      // changes the shared object
> function reassign(o) { o = { count: 99 }; } // only changes the local name
>
> const state = { count: 1 };
> mutate(state);    // state.count === 2
> reassign(state);  // state.count still 2
> ```
>
> Primitives are immutable: `str.toUpperCase()` returns a new string. That's also why React state updates must create new objects (`{...state, count: 2}`): React compares references, so mutating in place looks like "nothing changed".
>
> Quirks worth knowing: `typeof null === "object"` (a historic bug), `typeof function(){} === "function"`, and arrays report `"object"` (use `Array.isArray`).
>
> **Example:**
>
> ```js
> function applyCoupon(cart, pct) {          // ✗ mutates the caller's object
>   cart.total = cart.total * (1 - pct);
>   return cart;
> }
> const cart = { items: ['book'], total: 100 };
> const next = applyCoupon(cart, 0.1);
> next === cart;    // → true: the "old" state changed too, so React sees no change
>
> function applyCouponPure(cart, pct) {      // ✓ returns a new object
>   return { ...cart, total: cart.total * (1 - pct) };
> }
>
> function clearCart(c) { c = { items: [], total: 0 }; }  // rebinds the local name only
> clearCart(cart);  // cart is unchanged
> ```
>
> The function gets a copy of the reference. Mutating through it changes the shared object, while reassigning the parameter does nothing outside.
>
> **Common wrong answer:** "Objects are passed by reference." Close, but if it were true pass-by-reference, `reassign` would change the caller's variable. It's "pass by sharing".
>
> **Follow-ups:** "How do you copy an object?" → shallow: spread / `Object.assign`; deep: `structuredClone`.
>
> **Learn it:** [[JavaScript Values and Types]] · [[JavaScript Collections and Immutability]]

### Q4 · easy · What is a closure? Give a real use.

> [!success]- Answer
> **Short answer:** A closure is a function plus the variables of the scope where it was created. The function keeps access to them even after the outer function has returned. Uses: private state, factories, memoization, partially applied functions, and every callback in React.
>
> **Why:**
>
> ```js
> function createCounter() {
>   let count = 0;                 // private, nobody outside can touch it
>   return {
>     increment: () => ++count,
>     get: () => count,
>   };
> }
> const c = createCounter();
> c.increment(); c.increment();
> c.get(); // 2
>
> // memoization: the cache lives in the closure
> function memo(fn) {
>   const cache = new Map();
>   return (n) => cache.has(n) ? cache.get(n) : (cache.set(n, fn(n)), cache.get(n));
> }
> ```
>
> Closures capture variables, not values. That's the root of React's "stale closure" bug: an effect or interval created on render 1 keeps reading `count` from render 1, because each render has its own `count` constant.
>
> Closures also keep memory alive: if a long-lived listener closes over a large array, that array can't be garbage-collected.
>
> **Example:**
>
> *1. Debounced search: the timer lives in the closure*
>
> ```js
> function debounce(fn, ms) {
>   let timer;                      // kept alive by the closure between calls
>   return (...args) => {
>     clearTimeout(timer);
>     timer = setTimeout(() => fn(...args), ms);
>   };
> }
> const search = debounce((q) => fetch(`/api/products?q=${q}`), 300);
> input.addEventListener('input', (e) => search(e.target.value));
> // typing l, la, lap, lapt, laptop quickly
> // → GET /api/products?q=laptop   (one request, 300 ms after the last key)
> ```
>
> `timer` is private state. Each call to the returned function sees the same `timer`, so it can cancel the previous one.
>
> *2. The `var` / `let` loop bug, with printed output*
>
> ```js
> for (var i = 1; i <= 3; i++) {
>   setTimeout(() => console.log(`var: retry #${i}`), 0);
> }
> // → var: retry #4, var: retry #4, var: retry #4
>
> for (let i = 1; i <= 3; i++) {
>   setTimeout(() => console.log(`let: retry #${i}`), 0);
> }
> // → let: retry #1, let: retry #2, let: retry #3
> ```
>
> Closures capture variables, not values. `var` gives all three callbacks one shared `i`; `let` gives each loop turn its own.
>
> *3. React stale closure in `setInterval`, and the fix*
>
> ```jsx
> const [seconds, setSeconds] = useState(0);   // inside <SessionTimer>
>
> // ✗ Bug: the screen shows 1 and never changes
> useEffect(() => {
>   const id = setInterval(() => setSeconds(seconds + 1), 1000); // seconds is 0 forever
>   return () => clearInterval(id);
> }, []);
>
> // ✓ Fix: functional update, React passes in the current value
> useEffect(() => {
>   const id = setInterval(() => setSeconds((s) => s + 1), 1000); // 1, 2, 3, …
>   return () => clearInterval(id);
> }, []);
> ```
>
> Each render has its own `seconds` constant. The interval closes over render 1's value, so use the updater form (or a ref) instead of reading it.
>
> **Common wrong answer:** "A closure is a function inside a function." Nesting is how you usually create one; the closure is the retained scope.
>
> **Follow-ups:** "What prints in `for (var i…) setTimeout(() => log(i))`?" → `3 3 3`; with `let`, `0 1 2`.
>
> **Learn it:** [[JavaScript Scope and Closures]]

### Q5 · easy · Explain event bubbling, capturing and event delegation.

> [!success]- Answer
> **Short answer:** A DOM event travels in three phases: capture (from `window` down to the target), target, then bubble (back up to `window`). Delegation puts one listener on a parent and uses `event.target.closest(selector)` to find which child was hit. `stopPropagation()` stops the travel; `preventDefault()` cancels the browser's default action.
>
> **Why:**
>
> ```js
> // One listener for a list of any length, including items added later
> document.querySelector("#orders").addEventListener("click", (e) => {
>   const row = e.target.closest("[data-order-id]");
>   if (!row) return;               // click wasn't on a row
>   openOrder(row.dataset.orderId);
> });
>
> // Listen during capture instead of bubble
> el.addEventListener("focus", handler, { capture: true });
> ```
>
> Delegation saves memory, avoids re-binding listeners when the list re-renders, and works for dynamic content. React itself delegates: it attaches listeners at the root container.
>
> Some events don't bubble (`focus`, `blur`, `mouseenter`); use `focusin`/`focusout` or capture for them. `e.target` is the element that was hit; `e.currentTarget` is the element the listener is on.
>
> Other listener options worth knowing: `{ once: true }`, `{ passive: true }` (promises not to call `preventDefault`, which lets scrolling stay smooth on touch/wheel), and `{ signal }` to remove listeners with an `AbortController`.
>
> **Common wrong answer:** Mixing up `stopPropagation` and `preventDefault`. A link with `stopPropagation` still navigates.
>
> **Follow-ups:** "How do you remove many listeners at once?" → pass the same `AbortController.signal` to each and call `abort()`.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - JavaScript Intermediate]] · [[Front-end Interview - JavaScript Senior]] · [[Front-end Interview - JavaScript Expert]]

> [!lesson-nav] Front-end Interview · 1 of 63
> [[_Front-end Interview|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - JavaScript Intermediate|Next → JavaScript Intermediate]]
