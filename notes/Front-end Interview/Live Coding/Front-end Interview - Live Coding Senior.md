---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[JavaScript Collections and Immutability]]", "[[JavaScript Promises and Async Await]]", "[[JavaScript Error Handling]]", "[[React Effects]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, live-coding]
---

# Front-end Interview - Live Coding Senior

> [!abstract] What this covers
> Senior coding tasks: an event emitter, retry with backoff, and a complete autocomplete component. The autocomplete combines debouncing, race handling, keyboard support and ARIA in one task, which is why seniors at all five companies get it. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Set a 20–30 minute timer, write the solution yourself, then compare. Say your thinking out loud as you would in the interview.

### Q7 · hard · Build an EventEmitter with `on`, `off`, `once` and `emit`. #level/senior

> [!success]- Answer
> **Short answer:** Keep a `Map<eventName, Set<listener>>`. `on` adds a listener and returns an unsubscribe function. `off` removes it. `once` wraps the listener so it removes itself before running, and remembers the original so `off(original)` still works. `emit` copies the set before iterating, so listeners that add or remove listeners during emit don't break the loop.
>
> **Why:**
>
> ```ts
> type Listener<A extends unknown[]> = (...args: A) => void;
>
> class Emitter<Events extends Record<string, unknown[]>> {
>   private map = new Map<keyof Events, Set<Listener<any>>>();
>   private onceWrappers = new WeakMap<Listener<any>, Listener<any>>();
>
>   on<E extends keyof Events>(event: E, fn: Listener<Events[E]>): () => void {
>     if (!this.map.has(event)) this.map.set(event, new Set());
>     this.map.get(event)!.add(fn);
>     return () => this.off(event, fn);
>   }
>
>   off<E extends keyof Events>(event: E, fn: Listener<Events[E]>) {
>     const set = this.map.get(event);
>     if (!set) return;
>     set.delete(this.onceWrappers.get(fn) ?? fn);
>     if (set.size === 0) this.map.delete(event);
>   }
>
>   once<E extends keyof Events>(event: E, fn: Listener<Events[E]>) {
>     const wrapper: Listener<Events[E]> = (...args) => { this.off(event, fn); fn(...args); };
>     this.onceWrappers.set(fn, wrapper);
>     return this.on(event, wrapper);
>   }
>
>   emit<E extends keyof Events>(event: E, ...args: Events[E]) {
>     const set = this.map.get(event);
>     if (!set) return;
>     for (const fn of [...set]) {           // snapshot: safe if listeners change the set
>       try { fn(...args); }
>       catch (err) { queueMicrotask(() => { throw err; }); } // one bad listener doesn't stop others
>     }
>   }
> }
>
> const bus = new Emitter<{ orderUpdated: [id: string, status: string] }>();
> const stop = bus.on("orderUpdated", (id, status) => console.log(id, status));
> bus.emit("orderUpdated", "A12", "delivered");
> stop();
> ```
>
> Discussion points: a `Set` ignores duplicate registrations (say whether you want that); typed events give autocomplete on event names and arguments; rethrowing listener errors asynchronously keeps other listeners running while still reporting the error; and a max-listeners warning helps catch leaks.
>
> **Example:** cart badge across components
>
> ```tsx
> // One typed bus shared by the header and the cart page
> type AppEvents = { "cart:changed": [count: number]; "auth:logout": [] };
> export const bus = new Emitter<AppEvents>();
>
> function CartBadge() {
>   const [count, setCount] = useState(0);
>   useEffect(() => bus.on("cart:changed", setCount), []); // returns the unsubscribe
>   return <span aria-label={`${count} items in cart`}>{count}</span>;
> }
>
> // Cart page, after an item is added:
> bus.emit("cart:changed", 3);      // badge shows 3
> bus.emit("cart:changed", "3");    // TypeScript error: string is not a number
> ```
>
> Returning the unsubscribe function from the effect is the whole point. Without it, every visit to a page adds another listener, and after 10 visits one event runs 10 handlers.
>
> **Follow-ups:** "Why return an unsubscribe function?" → it's easy to use in React effect cleanups: `useEffect(() => bus.on(...), [])`.
>
> **Learn it:** [[JavaScript Collections and Immutability]] · [[JavaScript Error Handling]]

### Q8 · hard · Write `retry(fn, {retries, baseMs})` with exponential backoff. #level/senior

> [!success]- Answer
> **Short answer:** Call `fn`. On failure, if attempts remain and the error is worth retrying, wait `baseMs * 2 ** attempt` plus random jitter, then try again. Stop immediately on errors that won't change (4xx validation, 401), respect an `AbortSignal`, and rethrow the last error when you run out of attempts.
>
> **Why:**
>
> ```ts
> type RetryOpts = {
>   retries?: number;
>   baseMs?: number;
>   maxMs?: number;
>   signal?: AbortSignal;
>   shouldRetry?: (err: unknown) => boolean;
> };
>
> async function retry<T>(fn: (attempt: number) => Promise<T>, opts: RetryOpts = {}): Promise<T> {
>   const { retries = 3, baseMs = 300, maxMs = 5000, signal, shouldRetry = () => true } = opts;
>   for (let attempt = 0; ; attempt++) {
>     signal?.throwIfAborted();
>     try {
>       return await fn(attempt);
>     } catch (err) {
>       if (attempt >= retries || !shouldRetry(err)) throw err;
>       const exp = Math.min(maxMs, baseMs * 2 ** attempt);
>       const delay = Math.random() * exp;          // "full jitter": spreads clients out
>       await sleep(delay, signal);
>     }
>   }
> }
>
> function sleep(ms: number, signal?: AbortSignal) {
>   return new Promise<void>((resolve, reject) => {
>     const id = setTimeout(resolve, ms);
>     signal?.addEventListener("abort", () => { clearTimeout(id); reject(signal.reason); }, { once: true });
>   });
> }
>
> // Retry only network errors and 5xx/429
> await retry(() => api.get("/orders"), {
>   shouldRetry: (e: any) => !e.status || e.status >= 500 || e.status === 429,
> });
> ```
>
> Why jitter: if a server goes down and 10,000 clients all retry at exactly 300 ms, 600 ms, 1,200 ms, they hit it in synchronized waves (a "thundering herd"). Random delays spread the load.
>
> Other points: only retry **idempotent** operations, or send an idempotency key with POSTs (important for orders and payments). Honor a `Retry-After` header on 429/503. Query libraries already retry with backoff (TanStack Query retries failed queries by default), so don't stack two layers of retries.
>
> **Example:** payment status check
>
> ```ts
> // After checkout, confirm the payment. The gateway returns 503 during its deploys.
> const controller = new AbortController();
> const payment = await retry(() => api.get(`/payments/${paymentId}`), {
>   retries: 4,
>   baseMs: 500,
>   signal: controller.signal,
>   shouldRetry: (e: any) => !e.status || e.status >= 500 || e.status === 429,
> });
> // Timeline: 503 → wait 0–500 ms → 503 → wait 0–1000 ms → 200 { status: "paid" }
> // 404 (wrong id): throws at once, retrying can't fix it.
> // User leaves the page: controller.abort() rejects the pending wait immediately.
> ```
>
> Checked in Node with this exact `retry`: two 503s and then success, a 404 that tried only once, and an abort that stopped a 5-second wait after 50 ms. A GET is safe to retry. A POST that creates the payment needs an idempotency key.
>
> **Follow-ups:** "How do you test it?" → fake timers (`vi.useFakeTimers()`), a mock `fn` that fails twice then succeeds, and assert on the call count and delays.
>
> **Learn it:** [[JavaScript Promises and Async Await]] · [[JavaScript Error Handling]]

### Q9 · hard · Build an autocomplete component. #level/senior

> [!success]- Answer
> **Short answer:** Debounce the input, cancel stale requests (or key the results by query), cache results per query, support arrow keys, Enter and Escape, follow the ARIA combobox pattern (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"`/`option`), highlight the matched text, and handle empty, loading and error states. Mention that in production a headless library (Downshift, React Aria, MUI Autocomplete) gives you tested a11y.
>
> **Why:**
>
> ```tsx
> function Autocomplete({ onSelect }: { onSelect: (p: Product) => void }) {
>   const [input, setInput] = useState("");
>   const [open, setOpen] = useState(false);
>   const [active, setActive] = useState(-1);
>   const q = useDebouncedValue(input.trim(), 250);            // see Live Coding Intermediate
>   const { data = [], loading, error } = useSearch(q);        // cached by q, aborts stale requests
>   const listId = useId();
>
>   function onKeyDown(e: React.KeyboardEvent) {
>     if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive(i => Math.min(i + 1, data.length - 1)); }
>     if (e.key === "ArrowUp")   { e.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
>     if (e.key === "Enter" && active >= 0) { onSelect(data[active]); setOpen(false); }
>     if (e.key === "Escape") setOpen(false);
>   }
>
>   return (
>     <div className="ac">
>       <input
>         role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
>         aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
>         value={input}
>         onChange={e => { setInput(e.target.value); setOpen(true); setActive(-1); }}
>         onKeyDown={onKeyDown}
>         onBlur={() => setOpen(false)}
>       />
>       {open && q && (
>         <ul role="listbox" id={listId}>
>           {loading && <li aria-live="polite">Searching…</li>}
>           {error && <li role="alert">Search failed</li>}
>           {!loading && !error && data.length === 0 && <li>No results for “{q}”</li>}
>           {data.map((p, i) => (
>             <li key={p.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}
>                 onMouseDown={e => e.preventDefault()}   // keep focus in the input
>                 onClick={() => { onSelect(p); setOpen(false); }}>
>               <Highlight text={p.name} query={q} />
>             </li>
>           ))}
>         </ul>
>       )}
>     </div>
>   );
> }
> ```
>
> Things to discuss beyond the code:
> - **Race conditions:** a slow response for "lap" must not overwrite results for "laptop". Abort, or check that the response's query still matches.
> - **Caching:** a `Map<query, results>` or the query library cache makes backspacing instant.
> - **Minimum length** (e.g., 2 characters) and trimming, to avoid useless requests.
> - **Highlight safely:** split the string and wrap the match in `<mark>`; never inject it as HTML (XSS).
> - **Persian input:** normalize Arabic vs Persian characters (ي/ی, ك/ک) and digits before matching.
> - **Mobile:** `inputMode`, and enough tap target size.
>
> **Example:** safe match highlighting
>
> **Bug:** highlighting with HTML strings is an XSS hole.
>
> ```tsx
> // A product named `<img src=x onerror=alert(1)> pad` runs script in the dropdown
> <li dangerouslySetInnerHTML={{ __html: p.name.replace(q, `<mark>${q}</mark>`) }} />
> ```
>
> **Fix:** the `Highlight` component used above. Split the text and let React escape it.
>
> ```tsx
> function Highlight({ text, query }: { text: string; query: string }) {
>   const i = text.toLowerCase().indexOf(query.toLowerCase());
>   if (!query || i < 0) return <>{text}</>;
>   return <>{text.slice(0, i)}<mark>{text.slice(i, i + query.length)}</mark>{text.slice(i + query.length)}</>;
> }
> // <Highlight text="Brake pad (front)" query="pad" />
> // → Brake <mark>pad</mark> (front)
> // <Highlight text="<img src=x onerror=alert(1)> pad" query="pad" />
> // → &lt;img src=x onerror=alert(1)&gt; <mark>pad</mark>   (shown as text, never run)
> ```
>
> Both outputs were checked with `renderToStaticMarkup`. Product names come from sellers, so treat them as untrusted input.
>
> **Follow-ups:** "How do you test it?" → RTL with `user-event` typing, MSW for the API, fake timers for the debounce, and assertions with `getByRole("option")`.
>
> **Learn it:** [[React Effects]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Live Coding Basics]] · [[Front-end Interview - Live Coding Intermediate]] · [[Front-end Interview - Live Coding Expert]]

> [!lesson-nav] Front-end Interview · 55 of 63
> [[Front-end Interview - Live Coding Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Live Coding Expert|Next → Live Coding Expert]]
