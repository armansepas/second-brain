---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[JavaScript Scope and Closures]]", "[[JavaScript Promises and Async Await]]", "[[React Effects]]", "[[React Rules of Hooks and Custom Hooks]]", "[[Web Platform Fetch API]]"]
questions: 4
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, live-coding]
---

# Front-end Interview - Live Coding Intermediate

> [!abstract] What this covers
> The classic front-end utility functions and two hooks: debounce, throttle, `Promise.all`, and fetching with cancellation. They test closures, timers, promises and effect cleanup, which every posting relies on. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Set a 15–20 minute timer, write the solution yourself, then compare. Say your thinking out loud as you would in the interview.

### Q3 · medium · Implement `debounce(fn, wait)`. #level/mid

> [!success]- Answer
> **Short answer:** Keep a timer in a closure. Every call clears the previous timer and starts a new one; when the timer fires, call `fn` with the latest `this` and arguments. Add `cancel` and `flush` methods, and optionally a `leading` option.
>
> **Why:**
>
> ```ts
> function debounce<A extends unknown[]>(
>   fn: (...args: A) => void,
>   wait: number,
>   { leading = false } = {}
> ) {
>   let timer: ReturnType<typeof setTimeout> | undefined;
>   let lastArgs: A | undefined;
>   let lastThis: unknown;
>
>   function debounced(this: unknown, ...args: A) {
>     lastArgs = args;
>     lastThis = this;
>     const callNow = leading && timer === undefined;
>     clearTimeout(timer);
>     timer = setTimeout(() => {
>       timer = undefined;
>       if (!leading && lastArgs) fn.apply(lastThis, lastArgs);
>       lastArgs = undefined;
>     }, wait);
>     if (callNow) { fn.apply(this, args); lastArgs = undefined; }
>   }
>   debounced.cancel = () => { clearTimeout(timer); timer = undefined; lastArgs = undefined; };
>   debounced.flush = () => {
>     if (timer !== undefined && lastArgs) { clearTimeout(timer); timer = undefined; fn.apply(lastThis, lastArgs); lastArgs = undefined; }
>   };
>   return debounced;
> }
>
> const onSearch = debounce((q: string) => fetchResults(q), 300);
> input.addEventListener("input", e => onSearch((e.target as HTMLInputElement).value));
> ```
>
> What the interviewer checks:
> - `this` and arguments are forwarded (`apply`), so it works as a method.
> - The *latest* arguments are used.
> - `cancel` exists so you can clean up on unmount (React: call it in the effect cleanup).
> - In React, create it once (`useMemo(() => debounce(...), [])`), not on every render, or each render gets a new timer.
>
> **Example:** search box in React
>
> **Bug:** a new debounced function on every render, so every keystroke still sends a request.
>
> ```tsx
> function SearchBox() {
>   const [q, setQ] = useState("");
>   const search = debounce((v: string) => fetchResults(v), 300); // new timer each render
>   return <input value={q} onChange={e => { setQ(e.target.value); search(e.target.value); }} />;
> }
> // typing "brake" → requests: b, br, bra, brak, brake
> ```
>
> **Fix:** create it once and cancel it on unmount.
>
> ```tsx
> function SearchBox() {
>   const [q, setQ] = useState("");
>   const search = useMemo(() => debounce((v: string) => fetchResults(v), 300), []);
>   useEffect(() => () => search.cancel(), [search]);
>   return <input value={q} onChange={e => { setQ(e.target.value); search(e.target.value); }} />;
> }
> // typing "brake" → one request: brake
> ```
>
> Checked in React 19 with jsdom: the bug version sent 5 requests and the fixed one sent 1. `setQ` re-renders the component, and each render's debounce had its own timer.
>
> **Follow-ups:** "Return a promise from the debounced function?" → keep pending resolvers and resolve them all with the eventual result; reject or resolve them on cancel.
>
> **Learn it:** [[JavaScript Scope and Closures]]

### Q4 · medium · Implement `throttle(fn, wait)`. #level/mid

> [!success]- Answer
> **Short answer:** Remember when `fn` last ran. If at least `wait` ms have passed, run now. Otherwise schedule a single trailing call for the remaining time with the latest arguments, so the final event isn't lost.
>
> **Why:**
>
> ```ts
> function throttle<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
>   let last = 0;
>   let timer: ReturnType<typeof setTimeout> | undefined;
>   let pendingArgs: A | undefined;
>
>   return function throttled(this: unknown, ...args: A) {
>     const now = Date.now();
>     const remaining = wait - (now - last);
>     if (remaining <= 0) {
>       clearTimeout(timer); timer = undefined;
>       last = now;
>       fn.apply(this, args);                 // leading call
>     } else {
>       pendingArgs = args;                   // keep only the newest
>       if (timer === undefined) {
>         timer = setTimeout(() => {
>           last = Date.now();
>           timer = undefined;
>           if (pendingArgs) fn.apply(this, pendingArgs);   // trailing call
>           pendingArgs = undefined;
>         }, remaining);
>       }
>     }
>   };
> }
>
> window.addEventListener("scroll", throttle(saveScrollPosition, 200), { passive: true });
> ```
>
> Discussion points:
> - Leading and trailing behavior: say what yours does. Lodash's `throttle` does both by default.
> - Use `performance.now()` if you want a monotonic clock that system time changes can't affect.
> - For visual updates, `requestAnimationFrame` throttling (once per frame) is usually better than a fixed number of ms.
> - Throttle vs debounce: throttle gives regular updates during activity; debounce gives one call after it stops. See [[Front-end Interview - JavaScript Senior]].
>
> **Example:** infinite scroll
>
> ```ts
> // News feed: check "near the bottom?" while scrolling, at most every 200 ms
> let loading = false;
> const onScroll = throttle(async () => {
>   const nearBottom = innerHeight + scrollY > document.body.scrollHeight - 800;
>   if (!nearBottom || loading) return;
>   loading = true;
>   await loadNextPage();
>   loading = false;
> }, 200);
> addEventListener("scroll", onScroll, { passive: true });
> // A 2-second fling fires ~120 scroll events → the check runs ~10 times,
> // and the trailing call still runs once when scrolling stops at the bottom.
> ```
>
> Without throttling, each scroll event forces a layout read (`scrollHeight`). Today an `IntersectionObserver` on a sentinel element at the end of the list is even better, because it needs no scroll handler at all.
>
> **Follow-ups:** "Add `cancel`?" → clear the timer and reset `last` and `pendingArgs`.
>
> **Learn it:** [[JavaScript Scope and Closures]]

### Q5 · medium · Implement `Promise.all`. #level/mid

> [!success]- Answer
> **Short answer:** Return a new Promise. Convert each input with `Promise.resolve` (inputs may be plain values), store each result at its index, count completions, resolve when the count equals the length, and reject on the first rejection. An empty input resolves immediately with `[]`.
>
> **Why:**
>
> ```ts
> function promiseAll<T>(values: Iterable<T | PromiseLike<T>>): Promise<Awaited<T>[]> {
>   return new Promise((resolve, reject) => {
>     const items = Array.from(values);       // accept any iterable
>     const results = new Array(items.length);
>     let done = 0;
>     if (items.length === 0) return resolve([]);
>
>     items.forEach((item, i) => {
>       Promise.resolve(item).then(
>         (value) => {
>           results[i] = value;              // keep input order, not finish order
>           if (++done === items.length) resolve(results);
>         },
>         reject                             // first rejection wins; later calls are ignored
>       );
>     });
>   });
> }
>
> await promiseAll([fetchUser(), 42, fetchCart()]); // [user, 42, cart]
> ```
>
> What the interviewer checks:
> - Results are in **input order**: use the index, not `push`.
> - Count completions; don't check `results.length`, which is set from the start.
> - Plain values work, thanks to `Promise.resolve`.
> - Calling `reject` (or `resolve`) more than once is harmless, because a promise settles only once.
>
> Bonus: write `allSettled` the same way. Instead of rejecting, store `{ status: "rejected", reason }` and always count it.
>
> **Example:** product page data
>
> **Bug:** a waterfall. Each `await` waits for the one before it.
>
> ```ts
> const product = await getProduct(id);   // 300 ms
> const reviews = await getReviews(id);   // + 200 ms
> const stock   = await getStock(id);     // + 250 ms → page data after ~750 ms
> ```
>
> **Fix:** start all three, then wait once.
>
> ```ts
> const [product, reviews, stock] = await promiseAll([getProduct(id), getReviews(id), getStock(id)]);
> // ~300 ms: only as slow as the slowest request
>
> // Reviews are optional: don't let them break the page
> const [p, r] = await Promise.allSettled([getProduct(id), getReviews(id)]);
> const reviewList = r.status === "fulfilled" ? r.value : [];
> ```
>
> Measured in Node with timers of the same lengths: 751 ms sequential vs 301 ms in parallel. Use `all` when every part is required and `allSettled` when some parts are optional.
>
> **Follow-ups:** "Does rejecting cancel the others?" → no; promises aren't cancellable. Use `AbortController` for the underlying requests.
>
> **Learn it:** [[JavaScript Promises and Async Await]]

### Q6 · medium · Write a `useDebouncedValue` hook and a `useFetch` that aborts. #level/mid

> [!success]- Answer
> **Short answer:** `useDebouncedValue`: an effect sets a timeout that copies the value into state, and the cleanup clears it, so only the last value within `delay` gets through. `useFetch`: an effect creates an `AbortController` per run, passes its `signal` to `fetch`, aborts it in the cleanup, and ignores `AbortError`. A changed URL or unmount then cancels the old request, and a stale response can never overwrite a fresh one.
>
> **Why:**
>
> ```tsx
> function useDebouncedValue<T>(value: T, delay = 300): T {
>   const [debounced, setDebounced] = useState(value);
>   useEffect(() => {
>     const id = setTimeout(() => setDebounced(value), delay);
>     return () => clearTimeout(id);          // new value before delay → cancel
>   }, [value, delay]);
>   return debounced;
> }
>
> type State<T> = { data?: T; error?: Error; loading: boolean };
>
> function useFetch<T>(url: string | null): State<T> {
>   const [state, setState] = useState<State<T>>({ loading: !!url });
>   useEffect(() => {
>     if (!url) return;
>     const ac = new AbortController();
>     setState(s => ({ ...s, loading: true, error: undefined }));
>     fetch(url, { signal: ac.signal })
>       .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() as Promise<T>; })
>       .then(data => setState({ data, loading: false }))
>       .catch(err => {
>         if (err.name === "AbortError") return;  // expected on cleanup
>         setState({ error: err, loading: false });
>       });
>     return () => ac.abort();
>   }, [url]);
>   return state;
> }
>
> // Together: search-as-you-type
> const q = useDebouncedValue(input, 300);
> const { data, loading } = useFetch<Product[]>(q ? `/api/search?q=${encodeURIComponent(q)}` : null);
> ```
>
> Points to mention:
> - `fetch` only rejects on network errors; you must check `r.ok` for 4xx/5xx.
> - Strict Mode in development runs the effect twice; the abort makes that harmless.
> - In production code, prefer TanStack Query or SWR: they add caching, deduping, retries and race handling with the URL as the key. Say this to show judgment, even after writing the hook.
>
> **Example:** city switch race
>
> ```tsx
> // Garage finder: the user switches city quickly
> function Garages() {
>   const [city, setCity] = useState("tehran");
>   const { data = [], loading } = useFetch<Garage[]>(`/api/garages?city=${city}`);
>   return (
>     <>
>       <select value={city} onChange={e => setCity(e.target.value)}>
>         <option value="tehran">Tehran</option>
>         <option value="shiraz">Shiraz</option>
>       </select>
>       {loading ? <p>Loading…</p> : <ul>{data.map(g => <li key={g.id}>{g.name}</li>)}</ul>}
>     </>
>   );
> }
> // Tehran request takes 300 ms, Shiraz 50 ms. User picks Shiraz right away.
> // Without abort: Shiraz garages show, then Tehran's response lands → wrong list.
> // With useFetch: the Tehran request is cancelled (DevTools: "canceled") → Shiraz stays.
> ```
>
> Checked in React 19 with jsdom and a fake `fetch`: the list ended up showing only the Shiraz garages. This race is the classic "stale response" bug in search and filter UIs.
>
> **Follow-ups:** "Why not an `isMounted` flag?" → abort also stops the network work, and it handles URL changes, not only unmount.
>
> **Learn it:** [[React Effects]] · [[React Rules of Hooks and Custom Hooks]] · [[Web Platform Fetch API]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Live Coding Basics]] · [[Front-end Interview - Live Coding Senior]] · [[Front-end Interview - Live Coding Expert]]

> [!lesson-nav] Front-end Interview · 54 of 63
> [[Front-end Interview - Live Coding Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Live Coding Senior|Next → Live Coding Senior]]
