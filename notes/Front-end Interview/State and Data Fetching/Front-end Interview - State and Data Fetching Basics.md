---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[React State and Rendering]]", "[[React Reducers and Context]]", "[[React Effects]]", "[[Web Platform Fetch API]]"]
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior]
aliases: []
tags: [interview, front-end-interview, state-and-data-fetching]
---

# Front-end Interview - State and Data Fetching Basics

> [!abstract] What this covers
> The two ideas every state-management question builds on: kinds of state, and why a query library beats hand-written fetching. SnappBox (Redux, Zustand, React Query), Azki (React Query), SnappShop (SWR/React Query, Zustand) and Hamrah Mechanic (Redux Toolkit, Zustand) all ask for this ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q1 · easy · Local vs global vs server state: how do you tell them apart?

> [!success]- Answer
> **Short answer:** Local state belongs to one component (an open dropdown, an input value). Global client state is shared app state that the browser owns (cart, theme, auth user, wizard progress). Server state is a *cache* of data that lives on the backend (orders, products). Server state needs fetching, caching, refetching and invalidation, so it belongs in React Query/SWR, not in Redux or Zustand.
>
> **Why:** Mixing them is the most common source of bugs: copying API data into a global store means you now have two sources of truth that drift apart.
>
> | Kind | Owner | Tool | Example |
> |---|---|---|---|
> | Local UI | one component | `useState`, `useReducer` | modal open, input text |
> | Shared client | the app | Context, Zustand, Redux Toolkit | cart, theme, sidebar |
> | URL | the address bar | router `searchParams` | filters, page, sort, tab |
> | Server | the backend | TanStack Query, SWR, RTK Query | orders, products, profile |
> | Form | the form | uncontrolled + Actions, TanStack Form, RHF | checkout form |
>
> Start local and lift state up only when two components need it. URL state is often forgotten: filters and pagination belong in the URL so the page is shareable and the Back button works.
>
> **Example:**
>
> ```tsx
> // One product page, four kinds of state
> function ProductPage({ id }: { id: string }) {
>   // Server state: a cached copy of backend data
>   const { data: product } = useQuery({
>     queryKey: ["product", id],
>     queryFn: () => fetch(`/api/products/${id}`).then(r => r.json()),
>   });
>   // URL state: survives refresh, shareable
>   const [params, setParams] = useSearchParams();       // ?color=black&size=42
>   const color = params.get("color") ?? "black";
>   // Global client state: shared with the header badge and checkout
>   const addToCart = useCartStore(s => s.add);
>   // Local state: only this component cares
>   const [zoomOpen, setZoomOpen] = useState(false);
>
>   return <ProductView product={product} color={color} onAdd={addToCart} onZoom={setZoomOpen} />;
> }
> // Send the link /products/9?color=black&size=42 to a friend → same variant opens.
> // Admin changes the price → the product query refetches on focus; nothing else to sync.
> // Close the tab → the zoom state is gone (fine), the cart is kept (persisted store).
> ```
>
> Ask two questions per value: who owns the truth (server, URL, app, component), and who needs to read it. The answers pick the tool.
>
> **Common wrong answer:** "Put everything in Redux so it's in one place."
>
> **Follow-ups:** "Where does the logged-in user go?" → Usually server state (a `/me` query), maybe mirrored in context for convenience.
>
> **Learn it:** [[React State and Rendering]] · [[React Reducers and Context]]

### Q2 · easy · Why use React Query or SWR instead of `useEffect` + `fetch`?

> [!success]- Answer
> **Short answer:** You get caching, request deduplication, retries, stale-while-revalidate, refetch on window focus and reconnect, loading/error state, pagination and infinite-scroll helpers, mutations with invalidation, and protection from race conditions, with much less code.
>
> **Why:** The hand-written version has to solve all of these yourself, and usually doesn't:
>
> ```tsx
> // hand-written: no cache, no dedupe, race conditions, no retry
> function Orders() {
>   const [data, setData] = useState(null)
>   const [error, setError] = useState(null)
>   useEffect(() => {
>     let ignore = false                       // must remember this to avoid races
>     fetch('/api/orders').then(r => r.json())
>       .then(d => { if (!ignore) setData(d) })
>       .catch(e => { if (!ignore) setError(e) })
>     return () => { ignore = true }
>   }, [])
>   // ...loading / error / empty states
> }
>
> // TanStack Query
> function Orders() {
>   const { data, isPending, error } = useQuery({
>     queryKey: ['orders'],
>     queryFn: () => fetch('/api/orders').then(r => r.json()),
>     staleTime: 30_000,
>   })
>   // two components using ['orders'] share one request and one cache entry
> }
> ```
>
> SWR is smaller and simpler (built around the stale-while-revalidate idea); TanStack Query has richer mutations, devtools, infinite queries and fine cache control. Both work alongside server rendering.
>
> **Common wrong answer:** "Because `useEffect` is deprecated for fetching." It isn't deprecated; it's just low-level.
>
> **Learn it:** [[React Effects]] · [[Web Platform Fetch API]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - State and Data Fetching Intermediate]] · [[Front-end Interview - State and Data Fetching Senior]] · [[Front-end Interview - State and Data Fetching Expert]]

> [!lesson-nav] Front-end Interview · 17 of 63
> [[Front-end Interview - React Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - State and Data Fetching Intermediate|Next → State and Data Fetching Intermediate]]
