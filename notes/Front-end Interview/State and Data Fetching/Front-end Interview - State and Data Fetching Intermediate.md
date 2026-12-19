---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Caching Keys]]", "[[Caching TTL and Invalidation]]", "[[React Reducers and Context]]", "[[JavaScript Collections and Immutability]]"]
questions: 4
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, state-and-data-fetching]
---

# Front-end Interview - State and Data Fetching Intermediate

> [!abstract] What this covers
> Working knowledge of the three libraries the postings name: TanStack Query's cache settings and keys, Redux Toolkit, and Zustand. SnappBox, Azki, SnappShop and Hamrah Mechanic ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q3 · medium · `staleTime` vs `gcTime` in TanStack Query? #level/mid

> [!success]- Answer
> **Short answer:** `staleTime` is how long data counts as fresh: while fresh, mounting a component or focusing the window doesn't refetch. `gcTime` (called `cacheTime` before v5) is how long an *unused* query (no component observing it) stays in memory before it's garbage-collected. Defaults: `staleTime: 0`, `gcTime: 5 minutes`.
>
> **Why:** They control different things: *when to refetch* vs *when to forget*.
>
> ```ts
> useQuery({
>   queryKey: ['categories'],
>   queryFn: fetchCategories,
>   staleTime: 10 * 60_000,   // categories rarely change: no refetch for 10 min
>   gcTime: 30 * 60_000,      // keep in memory 30 min after the last user unmounts
> })
>
> useQuery({
>   queryKey: ['order', id, 'status'],
>   queryFn: () => fetchStatus(id),
>   staleTime: 0,             // always stale → refetch on mount/focus
>   refetchInterval: 15_000,  // plus polling while mounted
> })
> ```
>
> With `staleTime: 0`, cached data still shows instantly; the refetch happens in the background (stale-while-revalidate). `gcTime` should normally be ≥ `staleTime`. For SSR hydration you usually set `staleTime` above 0 so the client doesn't immediately refetch what the server just fetched.
>
> **Common wrong answer:** "`staleTime: 0` means no caching." The data is cached; it's just considered stale right away.
>
> **Learn it:** [[Caching TTL and Invalidation]]

### Q4 · medium · How do you design query keys and invalidation? #level/mid

> [!success]- Answer
> **Short answer:** Make keys hierarchical arrays from general to specific, and include every variable the query depends on: `['orders', 'list', { status, page }]`, `['orders', 'detail', id]`. Invalidation matches by prefix, so `invalidateQueries({ queryKey: ['orders'] })` refetches every order query. Use a key factory so keys aren't typed by hand.
>
> **Why:** The key *is* the cache identity. A variable missing from the key means two different requests share one cache entry and show wrong data.
>
> ```ts
> export const orderKeys = {
>   all:     ['orders'] as const,
>   lists:   () => [...orderKeys.all, 'list'] as const,
>   list:    (f: { status?: string; page: number }) => [...orderKeys.lists(), f] as const,
>   details: () => [...orderKeys.all, 'detail'] as const,
>   detail:  (id: string) => [...orderKeys.details(), id] as const,
> }
>
> const qc = useQueryClient()
> const cancel = useMutation({
>   mutationFn: cancelOrder,
>   onSuccess: (updated) => {
>     qc.setQueryData(orderKeys.detail(updated.id), updated)   // we already have it
>     qc.invalidateQueries({ queryKey: orderKeys.lists() })    // lists may change
>   },
> })
> ```
>
> Use `setQueryData` when the response already contains the new data, and invalidation when the effect on other queries is hard to compute. Objects in keys are hashed deterministically, so property order doesn't matter.
>
> **Common wrong answer:** `queryKey: ['orders']` for a filtered, paginated query.
>
> **Learn it:** [[Caching Keys]]

### Q5 · medium · What does Redux Toolkit fix compared with classic Redux? #level/mid

> [!success]- Answer
> **Short answer:** It removes the boilerplate: `createSlice` generates action creators and types from reducers, Immer lets you write "mutating" code that produces immutable updates, `configureStore` sets up DevTools and middleware (including checks for accidental mutation and non-serializable values), `createAsyncThunk` handles async flows, and RTK Query handles server data.
>
> **Why:**
>
> ```ts
> import { createSlice, configureStore, type PayloadAction } from '@reduxjs/toolkit'
>
> type CartState = { items: { id: string; qty: number }[] }
>
> const cart = createSlice({
>   name: 'cart',
>   initialState: { items: [] } as CartState,
>   reducers: {
>     added(state, action: PayloadAction<string>) {
>       const item = state.items.find(i => i.id === action.payload)
>       if (item) item.qty++                         // looks mutating; Immer makes it immutable
>       else state.items.push({ id: action.payload, qty: 1 })
>     },
>     cleared: () => ({ items: [] }),
>   },
> })
>
> export const { added, cleared } = cart.actions
> export const store = configureStore({ reducer: { cart: cart.reducer } })
> export type RootState = ReturnType<typeof store.getState>
>
> // component
> const count = useSelector((s: RootState) => s.cart.items.length)
> dispatch(added('sku-1'))
> ```
>
> Classic Redux needed separate action type constants, action creators, switch reducers and hand-written spreads for every nested update. Keep selectors narrow (`useSelector` re-renders when the selected value changes by reference) and memoize derived data with `createSelector`.
>
> **Common wrong answer:** "Redux is dead." Many large codebases (Hamrah Mechanic names RTK) use it; RTK is the modern way to write it.
>
> **Learn it:** [[React Reducers and Context]] · [[JavaScript Collections and Immutability]]

### Q6 · medium · How does Zustand avoid unnecessary re-renders? #level/mid

> [!success]- Answer
> **Short answer:** Components subscribe with a selector, `useStore(s => s.count)`, and only re-render when that selected value changes (compared with `Object.is`). For selectors that return a new object or array, wrap them in `useShallow`. No provider is needed: the store is a module-level hook.
>
> **Why:**
>
> ```ts
> import { create } from 'zustand'
> import { useShallow } from 'zustand/react/shallow'
>
> type Store = {
>   courierId: string | null
>   zoom: number
>   select: (id: string) => void
>   setZoom: (z: number) => void
> }
>
> export const useMapStore = create<Store>()(set => ({
>   courierId: null,
>   zoom: 12,
>   select: id => set({ courierId: id }),
>   setZoom: z => set({ zoom: z }),
> }))
>
> // re-renders only when courierId changes
> const id = useMapStore(s => s.courierId)
>
> // returns a new object each time → needs useShallow, or it re-renders on every store change
> const { zoom, setZoom } = useMapStore(useShallow(s => ({ zoom: s.zoom, setZoom: s.setZoom })))
>
> // ❌ subscribes to the whole store
> const everything = useMapStore()
> ```
>
> Other useful bits: `getState()`/`setState()` outside React, middleware (`persist`, `devtools`, `immer`), and slices for bigger stores. With SSR (Next.js), a module-level store is shared between requests on the server, so create a store per request and pass it through context when it holds user data.
>
> **Common wrong answer:** "Zustand re-renders everything like Context." It doesn't, as long as you use selectors.
>
> **Learn it:** [[React Reducers and Context]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - State and Data Fetching Basics]] · [[Front-end Interview - State and Data Fetching Senior]] · [[Front-end Interview - State and Data Fetching Expert]]

> [!lesson-nav] Front-end Interview · 18 of 63
> [[Front-end Interview - State and Data Fetching Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - State and Data Fetching Senior|Next → State and Data Fetching Senior]]
