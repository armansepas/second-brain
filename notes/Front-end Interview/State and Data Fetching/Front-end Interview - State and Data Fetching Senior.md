---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[React Actions and Forms]]", "[[React Reducers and Context]]", "[[JavaScript Promises and Async Await]]", "[[Caching Patterns]]"]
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

# Front-end Interview - State and Data Fetching Senior

> [!abstract] What this covers
> Senior decisions about data: optimistic updates, choosing the right state tool, and avoiding request waterfalls. SnappBox, Azki, SnappShop and Hamrah Mechanic ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q7 · hard · Implement an optimistic update with rollback. #level/senior

> [!success]- Answer
> **Short answer:** In `onMutate`: cancel in-flight queries for that key, snapshot the current data, write the optimistic value and return the snapshot as context. In `onError`: restore the snapshot. In `onSettled`: invalidate so the cache matches the server again.
>
> **Why:** Cancelling first matters: otherwise an older refetch can land after your optimistic write and overwrite it.
>
> ```ts
> const qc = useQueryClient()
>
> const toggleFavorite = useMutation({
>   mutationFn: (id: string) => api.toggleFavorite(id),
>   onMutate: async (id) => {
>     await qc.cancelQueries({ queryKey: ['products', id] })
>     const previous = qc.getQueryData<Product>(['products', id])
>     qc.setQueryData<Product>(['products', id], p =>
>       p ? { ...p, favorite: !p.favorite } : p)
>     return { previous }                       // becomes `context`
>   },
>   onError: (_err, id, context) => {
>     qc.setQueryData(['products', id], context?.previous)   // roll back
>     toast.error('Could not update favorite')
>   },
>   onSettled: (_data, _err, id) => {
>     qc.invalidateQueries({ queryKey: ['products', id] })  // re-sync with server
>   },
> })
> ```
>
> Simpler variant (TanStack Query v5): read `mutation.variables` while `isPending` and render the optimistic item in the UI only, without touching the cache. React 19's `useOptimistic` does the same for Actions. Use optimism only for actions that almost always succeed (like, toggle, reorder), never for payments.
>
> **Common wrong answer:** Updating the cache optimistically but never rolling back or re-syncing.
>
> **Follow-ups:** "Two quick toggles in a row?" → Each `onMutate` snapshots the current (already optimistic) state; serialize mutations with a `scope` or debounce if order matters.
>
> **Learn it:** [[React Actions and Forms]]

### Q8 · hard · Redux vs Zustand vs Context vs URL state: how do you choose? #level/senior

> [!success]- Answer
> **Short answer:** Server data goes in the query library in every case. Shareable view state (filters, sort, page, tab) goes in the URL. Rarely changing app-wide values (theme, locale, current user) go in Context. Small to medium client stores go in Zustand. Redux Toolkit fits large teams that want strict patterns, middleware, time-travel devtools and RTK Query in one system.
>
> **Why:** The real criteria:
>
> | Question | Points to |
> |---|---|
> | Does it come from the server? | TanStack Query / SWR / RTK Query |
> | Should a link or refresh restore it? | URL (`searchParams`) |
> | Changes rarely, read in many places? | Context |
> | Changes often, read by many components? | Zustand / Redux (selector subscriptions) |
> | Complex transitions, many devs, audit needs? | Redux Toolkit |
> | Only one component cares? | `useState` / `useReducer` |
>
> Context isn't a state manager: every consumer re-renders when the value changes, so frequently changing data in context causes re-render storms. Zustand and Redux both subscribe through `useSyncExternalStore` with selectors. A senior answer also mentions *consistency* in an existing codebase: introducing a third store library has a cost.
>
> **Example:**
>
> ```tsx
> // Orders admin page: each value in the right place
> // /admin/orders?status=pending&sort=-createdAt&page=3
> const [params, setParams] = useSearchParams();                   // URL: shareable view
> const filters = { status: params.get("status") ?? "all", page: Number(params.get("page") ?? 1) };
>
> const { data } = useQuery({                                      // server data
>   queryKey: ["orders", filters],
>   queryFn: () => api.orders(filters),
> });
>
> const locale = use(LocaleContext);                               // Context: rare, app-wide
>
> const selected = useOrderSelection(s => s.ids);                  // Zustand: bulk-select
> const toggle = useOrderSelection(s => s.toggle);                 // changes on every click
>
> const [menuOpen, setMenuOpen] = useState(false);                 // local: one component
> // Results:
> //  - Support pastes the URL in Slack → colleague sees page 3 of pending orders.
> //  - Ticking 20 checkboxes re-renders only the rows and the "20 selected" bar,
> //    not every Context consumer.
> //  - Another admin ships an order → the list refetches; no store to update by hand.
> ```
>
> Selection changes on every click, so it goes in a store with selectors, not Context. The filters go in the URL because people share and refresh this page.
>
> **Common wrong answer:** A single favourite tool for everything.
>
> **Learn it:** [[React Reducers and Context]]

### Q9 · hard · How do you avoid request waterfalls? #level/senior

> [!success]- Answer
> **Short answer:** Start independent requests in parallel (`Promise.all`, `useQueries`), prefetch on intent (hover, route loader), and fetch on the server then hand the data to the client (`prefetchQuery` + `dehydrate` + `HydrationBoundary`). Avoid nested components that each start fetching only after their parent finished.
>
> **Why:** Waterfalls multiply latency: three sequential 300 ms requests take 900 ms; in parallel they take about 300 ms.
>
> ```tsx
> // ❌ waterfall: Reviews only mounts (and fetches) after Product resolves
> function ProductPage({ id }) {
>   const { data: product } = useQuery({ queryKey: ['product', id], queryFn: ... })
>   if (!product) return <Spinner />
>   return <><Product p={product} /><Reviews id={id} /></>
> }
>
> // ✅ server: prefetch both in parallel, then hydrate on the client
> // app/products/[id]/page.tsx
> import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
> export default async function Page({ params }) {
>   const { id } = await params
>   const qc = new QueryClient()
>   await Promise.all([
>     qc.prefetchQuery({ queryKey: ['product', id], queryFn: () => getProduct(id) }),
>     qc.prefetchQuery({ queryKey: ['reviews', id], queryFn: () => getReviews(id) }),
>   ])
>   return <HydrationBoundary state={dehydrate(qc)}><ProductClient id={id} /></HydrationBoundary>
> }
>
> // ✅ client: prefetch on hover
> <Link href={`/products/${id}`}
>   onMouseEnter={() => qc.prefetchQuery({ queryKey: ['product', id], queryFn: () => getProduct(id) })}>
> ```
>
> Dependent requests (need the user ID first) can't be parallelized, but you can often move the dependency to the backend with one aggregated endpoint (BFF). Check the network panel's waterfall view to spot them.
>
> **Learn it:** [[JavaScript Promises and Async Await]] · [[Caching Patterns]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - State and Data Fetching Basics]] · [[Front-end Interview - State and Data Fetching Intermediate]] · [[Front-end Interview - State and Data Fetching Expert]]

> [!lesson-nav] Front-end Interview · 19 of 63
> [[Front-end Interview - State and Data Fetching Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - State and Data Fetching Expert|Next → State and Data Fetching Expert]]
