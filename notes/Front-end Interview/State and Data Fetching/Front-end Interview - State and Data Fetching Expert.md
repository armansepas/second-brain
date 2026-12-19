---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Web Platform Fetch API]]", "[[React Transitions and Deferred Values]]", "[[React Effects]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, state-and-data-fetching]
---

# Front-end Interview - State and Data Fetching Expert

> [!abstract] What this covers
> Race conditions, a real-time state design (fits SnappBox's courier and delivery domain), and how external stores stay consistent under concurrent rendering. SnappBox, Azki, SnappShop and Hamrah Mechanic ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q10 · expert · Search-as-you-type shows results for an old query. Why, and how do you fix it? #level/senior

> [!success]- Answer
> **Short answer:** Responses arrive out of order: the request for "sam" can finish after the one for "samsung", and its `setState` wins. Fix it by cancelling stale requests with `AbortController`, by ignoring responses whose query no longer matches, or by putting the search term in the query key so the library keeps each result separate. Debounce the input too, to send fewer requests.
>
> **Why:**
>
> ```tsx
> // manual fix: abort the previous request on every change
> function useSearch(q: string) {
>   const [results, setResults] = useState<Item[]>([])
>   useEffect(() => {
>     if (!q) return setResults([])
>     const ctrl = new AbortController()
>     fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
>       .then(r => r.json())
>       .then(setResults)
>       .catch(e => { if (e.name !== 'AbortError') throw e })
>     return () => ctrl.abort()                 // cleanup runs before the next effect
>   }, [q])
>   return results
> }
>
> // library fix: the key holds the term; signal is passed for cancellation
> const debounced = useDebouncedValue(q, 250)
> const { data } = useQuery({
>   queryKey: ['search', debounced],
>   queryFn: ({ signal }) => fetch(`/api/search?q=${encodeURIComponent(debounced)}`, { signal }).then(r => r.json()),
>   enabled: debounced.length > 1,
>   placeholderData: keepPreviousData,          // no flicker to empty while typing
> })
> ```
>
> Aborting also saves bandwidth and server work. Pair with `useDeferredValue` so rendering a big result list doesn't block typing.
>
> **Common wrong answer:** "Debounce fixes it." Debounce reduces the chance, but a slow response can still arrive late.
>
> **Learn it:** [[Web Platform Fetch API]] · [[React Effects]]

### Q11 · expert · Design client state for a live courier-tracking dashboard. #level/senior

> [!success]- Answer
> **Short answer:** Load the initial snapshot with a query. Open a WebSocket or SSE stream and write updates into the query cache with `setQueryData`, batching them (for example once per animation frame or every few hundred ms). Keep UI state (selected courier, map viewport) in a small Zustand store, put filters in the URL, and virtualize the courier list. Plan for reconnects: refetch the snapshot after a reconnect to fill gaps.
>
> **Why:** Hundreds of position updates per second will kill rendering if each one triggers a React update.
>
> ```ts
> // one place owns the socket
> function useCourierStream(zoneId: string) {
>   const qc = useQueryClient()
>   useEffect(() => {
>     const ws = new WebSocket(`wss://rt.example.com/zones/${zoneId}`)
>     let buffer = new Map<string, Position>()
>     let frame = 0
>
>     ws.onmessage = (e) => {
>       const u = JSON.parse(e.data) as Position
>       buffer.set(u.courierId, u)                 // keep only the latest per courier
>       if (!frame) frame = requestAnimationFrame(flush)
>     }
>     function flush() {
>       frame = 0
>       const batch = buffer; buffer = new Map()
>       qc.setQueryData<Record<string, Courier>>(['couriers', zoneId], prev => {
>         const next = { ...prev }
>         for (const [id, pos] of batch) next[id] = { ...next[id], pos }
>         return next
>       })
>     }
>     ws.onclose = () => qc.invalidateQueries({ queryKey: ['couriers', zoneId] }) // resync
>     return () => { cancelAnimationFrame(frame); ws.close() }
>   }, [zoneId, qc])
> }
> ```
>
> More to mention: normalize couriers by ID; update map markers imperatively (map libraries handle thousands of markers better outside React's tree); throttle the list more than the map; show connection status; use a heartbeat and exponential backoff for reconnects; stop streaming when the tab is hidden.
>
> **Learn it:** [[React Effects]] · [[React Transitions and Deferred Values]]

### Q12 · expert · What is tearing, and how do external stores avoid it? #level/senior

> [!success]- Answer
> **Short answer:** With concurrent rendering, React can pause a render halfway. If a mutable external store changes during the pause, components rendered before and after the change show different values on the same screen: that's tearing. `useSyncExternalStore` prevents it by reading a snapshot and forcing a synchronous re-render if the snapshot changed mid-render. Zustand, Redux (react-redux v8+) and others use it.
>
> **Why:**
>
> ```ts
> // a tiny store with the correct subscription hook
> function createStore<T>(initial: T) {
>   let state = initial
>   const listeners = new Set<() => void>()
>   return {
>     get: () => state,
>     set: (next: T) => { state = next; listeners.forEach(l => l()) },
>     subscribe: (l: () => void) => { listeners.add(l); return () => listeners.delete(l) },
>   }
> }
>
> const counter = createStore(0)
>
> function useCounter() {
>   return useSyncExternalStore(counter.subscribe, counter.get, counter.get) // 3rd = server snapshot
> }
> ```
>
> Rules: `getSnapshot` must return the same reference when nothing changed (returning a fresh object each time causes an infinite loop), and you pass a server snapshot for SSR. The trade-off: store updates can't be part of a transition; they render synchronously. React state and context don't tear because React owns them.
>
> **Example:**
>
> ```tsx
> // Real store: cart in localStorage, read by the header badge and the checkout total
> const listeners = new Set<() => void>();
> const cartStore = {
>   get: () => localStorage.getItem("cart") ?? "[]",   // string snapshot: stable until it changes
>   add(item: CartItem) {
>     const next = [...JSON.parse(cartStore.get()), item];
>     localStorage.setItem("cart", JSON.stringify(next));
>     listeners.forEach(l => l());
>   },
>   subscribe(l: () => void) {
>     listeners.add(l);
>     window.addEventListener("storage", l);           // other tabs too
>     return () => { listeners.delete(l); window.removeEventListener("storage", l); };
>   },
> };
> function useCartCount() {
>   const raw = useSyncExternalStore(cartStore.subscribe, cartStore.get, () => "[]");
>   return JSON.parse(raw).length;
> }
> // ❌ Reading localStorage directly in render: during a slow transition, the header
> //    rendered before an add shows 2 items and the checkout rendered after shows 3.
> // ✅ With useSyncExternalStore: both show 3 in the same commit, and an add in
> //    another tab updates this tab too.
> ```
>
> `getSnapshot` must return the same value while nothing changed (here a string, not a freshly parsed array), or React re-renders forever.
>
> **Common wrong answer:** Subscribing to a store with `useEffect` + `useState`. It works in simple cases but can tear and misses updates between render and effect.
>
> **Learn it:** [[React Transitions and Deferred Values]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - State and Data Fetching Basics]] · [[Front-end Interview - State and Data Fetching Intermediate]] · [[Front-end Interview - State and Data Fetching Senior]]

> [!lesson-nav] Front-end Interview · 20 of 63
> [[Front-end Interview - State and Data Fetching Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Next.js Basics|Next → Next.js Basics]]
