---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[React Memoization]]", "[[React Compiler]]", "[[React Refs and the DOM]]", "[[React Reducers and Context]]", "[[React Rules of Hooks and Custom Hooks]]", "[[React Suspense and Error Boundaries]]"]
questions: 5
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, react]
---

# Front-end Interview - React Intermediate

> [!abstract] What this covers
> The middle rung: memoization, refs, context, custom hooks and error boundaries. This is where SnappBox, Azki, SnappShop and Hamrah Mechanic check that you use hooks well rather than just knowing them. Tapsell lists React as a skill. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q5 · medium · When do `useMemo`, `useCallback` and `React.memo` actually help? #level/mid

> [!success]- Answer
> **Short answer:** They help in two cases: an expensive calculation you don't want to repeat on every render (`useMemo`), or when a stable reference prevents extra work, such as a `memo` child re-rendering or an effect re-running (`useCallback`/`useMemo` plus `React.memo`). Wrapping everything by default adds cost and noise. React Compiler can now memoize automatically, which makes most manual memoization unnecessary.
>
> **Why:**
>
> ```tsx
> const Row = React.memo(function Row({ item, onSelect }: RowProps) { /* ... */ });
>
> function List({ items, query }: { items: Item[]; query: string }) {
>   // Worth it: filtering 5,000 items on every keystroke elsewhere in the page
>   const visible = useMemo(
>     () => items.filter(i => i.name.includes(query)),
>     [items, query]
>   );
>   // Worth it only because Row is memoized; otherwise pointless
>   const onSelect = useCallback((id: string) => select(id), []);
>   return visible.map(i => <Row key={i.id} item={i} onSelect={onSelect} />);
> }
> ```
>
> How they relate: `React.memo` skips re-rendering a component when its props are shallow-equal. That only works if the props stay referentially stable, which is what `useCallback` (functions) and `useMemo` (objects/arrays) are for. One unstable prop (`style={{…}}`) and the memo does nothing.
>
> Before memoizing, try cheaper fixes: move state down to the component that uses it, or pass children as props so they don't re-render with the parent.
>
> Measure with the React Profiler before and after. Memoization costs memory and a dependency comparison every render.
>
> **Example:**
>
> ```tsx
> // Product catalog: 3,000 products, a search box and a "compare" drawer
> function Catalog({ products }: { products: Product[] }) {
>   const [query, setQuery] = useState("");
>   const [compareOpen, setCompareOpen] = useState(false);
>
>   const visible = useMemo(                                // ~25 ms to filter + sort
>     () => products.filter(p => p.title.includes(query)).sort(byPrice),
>     [products, query]
>   );
>   const addToCart = useCallback((id: string) => cart.add(id), []);
>
>   return (
>     <>
>       <input value={query} onChange={e => setQuery(e.target.value)} />
>       <button onClick={() => setCompareOpen(o => !o)}>Compare</button>
>       <ProductGrid items={visible} onAdd={addToCart} />   {/* memo'd */}
>     </>
>   );
> }
> // Profiler, toggling "Compare":
> //   without useMemo/useCallback → ProductGrid renders, 25 ms filter + 40 ms grid
> //   with them                   → ProductGrid skipped, ~1 ms total
> // Typing in the search box still re-renders the grid: that's correct, the data changed.
> ```
>
> Memoize after measuring. Here it pays off because the filter is slow and `ProductGrid` is big; on a 10-item list it would only add noise.
>
> **Common wrong answer:** "`useCallback` makes the function faster." It doesn't; it only keeps the same reference.
>
> **Follow-ups:** "What does React Compiler need from your code?" → that it follows the Rules of React (pure render, no mutating props/state); it skips components it can't prove safe.
>
> **Learn it:** [[React Memoization]] · [[React Compiler]]

### Q6 · medium · `useRef` vs `useState`? #level/mid

> [!success]- Answer
> **Short answer:** Both persist across renders. Updating state triggers a re-render and the new value shows up on the next render. Writing `ref.current` changes it immediately and never re-renders. Use refs for DOM nodes, timer IDs, previous values and "latest value" holders. Use state for anything that affects what's on screen.
>
> **Why:**
>
> ```tsx
> function Stopwatch() {
>   const [elapsed, setElapsed] = useState(0);          // shown on screen
>   const intervalRef = useRef<number | null>(null);    // bookkeeping only
>   const inputRef = useRef<HTMLInputElement>(null);    // DOM node
>
>   function start() {
>     intervalRef.current = window.setInterval(() => setElapsed(e => e + 1), 1000);
>     inputRef.current?.focus();
>   }
>   function stop() {
>     if (intervalRef.current) clearInterval(intervalRef.current);
>   }
>   return <><input ref={inputRef} /><p>{elapsed}s</p>
>     <button onClick={start}>Start</button><button onClick={stop}>Stop</button></>;
> }
> ```
>
> Rules:
> - Don't read or write `ref.current` during render (except lazy init). The UI won't stay in sync, and React Compiler treats it as a rule break.
> - Storing a displayed value in a ref is a bug: the screen won't update.
> - In React 19, `ref` is a regular prop on function components, so `forwardRef` is no longer needed for new code.
> - Callback refs (`ref={node => …}`) run when the node attaches or detaches, which is useful for measuring. In React 19 they can return a cleanup function.
>
> **Example:**
>
> ```tsx
> // Search box with debounce: the timer id is bookkeeping, the results are UI
> function ProductSearch() {
>   const [results, setResults] = useState<Product[]>([]);  // shown → state
>   const timer = useRef<number | undefined>(undefined);     // not shown → ref
>   const lastQuery = useRef("");                            // for analytics, not shown
>
>   function onChange(e: React.ChangeEvent<HTMLInputElement>) {
>     const q = e.target.value;
>     lastQuery.current = q;
>     clearTimeout(timer.current);
>     timer.current = window.setTimeout(async () => {
>       setResults(await searchProducts(q));                 // one request after 300 ms
>     }, 300);
>   }
>   useEffect(() => () => clearTimeout(timer.current), []);  // cancel on unmount
>   return <><input onChange={onChange} /><ResultList items={results} /></>;
> }
> // Typing "iphone" fast: 6 keystrokes, 0 re-renders while typing, 1 request, 1 re-render.
> // If timer were useState: 6 extra re-renders for a value nobody sees.
> ```
>
> Rule of thumb: if the JSX reads it, it's state. If only event handlers and effects read it, it's a ref.
>
> **Common wrong answer:** "Refs are for DOM elements only." They're a general mutable box.
>
> **Follow-ups:** "How do you expose a custom API from a child?" → `useImperativeHandle` (sparingly).
>
> **Learn it:** [[React Refs and the DOM]]

### Q7 · medium · Context: when is it the right tool, and what does it cost? #level/mid

> [!success]- Answer
> **Short answer:** Context passes a value deep into the tree without prop drilling. It fits values that change rarely and are needed widely: theme, locale and direction (RTL), the current user, feature flags. The cost: every component that reads the context re-renders when the value changes, and you can't subscribe to only part of it. Split contexts by how often they change, memoize the value, and use a store with selectors for data that changes often.
>
> **Why:**
>
> ```tsx
> // Problem: a new object every render → all consumers re-render every time
> <AuthContext.Provider value={{ user, login, logout }}>
>
> // Better: stable value, separate the changing part from the stable actions
> const actions = useMemo(() => ({ login, logout }), []);
> <AuthActionsContext.Provider value={actions}>
>   <UserContext.Provider value={user}>{children}</UserContext.Provider>
> </AuthActionsContext.Provider>
> ```
>
> Context is a way to pass values, not state management. It's often paired with `useReducer` for medium-sized state shared within one feature.
>
> When to choose something else:
> - Cart, filters or real-time data updated often → Zustand or Redux with selectors (they subscribe per slice).
> - Server data → TanStack Query or SWR (cache, dedupe, refetch).
> - Shareable UI state (filters, page) → the URL.
>
> In React 19 you can render `<MyContext value={…}>` directly instead of `.Provider`, and read context with `use(MyContext)`, which may be called conditionally.
>
> **Common wrong answer:** "Context replaces Redux." For rarely changing values, yes. For large, frequently updated state, context causes broad re-renders.
>
> **Follow-ups:** "Does `React.memo` stop a context consumer from re-rendering?" → no, context changes go through memo.
>
> **Learn it:** [[React Reducers and Context]]

### Q8 · medium · What do custom hooks share, and what don't they? #level/mid

> [!success]- Answer
> **Short answer:** A custom hook shares logic, not state. Each component that calls `useOnlineStatus()` gets its own independent state and effects. To share the same state, lift it to a common parent, put it in context, or use an external store.
>
> **Why:**
>
> ```tsx
> function useOnlineStatus() {
>   const [online, setOnline] = useState(navigator.onLine);
>   useEffect(() => {
>     const on = () => setOnline(true), off = () => setOnline(false);
>     window.addEventListener("online", on);
>     window.addEventListener("offline", off);
>     return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
>   }, []);
>   return online;
> }
> // Header and Footer both call it: two separate states, two sets of listeners.
> ```
>
> For a global browser value like this, `useSyncExternalStore` is better: one subscription source, consistent values during concurrent rendering, and SSR support via `getServerSnapshot`.
>
> Rules of Hooks apply inside custom hooks: call hooks only at the top level (no conditions or loops) and only from components or other hooks, because React matches hooks by call order. The name must start with `use` so tools can check it.
>
> Good custom hooks: `useDebouncedValue`, `useMediaQuery`, `useOrderTracking(orderId)`. Each wraps the effect and the cleanup and exposes a small API.
>
> **Common wrong answer:** "Two components using the same hook share data." They share code only.
>
> **Follow-ups:** "When is a hook too thin?" → if it just wraps one `useState`, inline it.
>
> **Learn it:** [[React Rules of Hooks and Custom Hooks]]

### Q9 · medium · What do error boundaries catch, and what slips past them? #level/mid

> [!success]- Answer
> **Short answer:** They catch errors thrown while rendering, in lifecycle methods and in constructors of components below them, and show a fallback UI instead of unmounting the whole app. They don't catch errors in event handlers, async code (timers, promise callbacks), server-side rendering, or errors thrown by the boundary itself. You still write them as class components (`getDerivedStateFromError` + `componentDidCatch`) or use `react-error-boundary`.
>
> **Why:**
>
> ```tsx
> import { ErrorBoundary } from "react-error-boundary";
>
> <ErrorBoundary
>   fallbackRender={({ error, resetErrorBoundary }) => (
>     <div role="alert">Couldn't load prices. <button onClick={resetErrorBoundary}>Retry</button></div>
>   )}
>   onError={(error, info) => Sentry.captureException(error, { extra: info })}
>   resetKeys={[orderId]}       // reset automatically when the order changes
> >
>   <PriceTable orderId={orderId} />
> </ErrorBoundary>
> ```
>
> For errors that slip past:
> - Event handlers: try/catch inside the handler, and show state-based error UI.
> - Async: catch the promise. Query libraries can re-throw into the nearest boundary (`throwOnError` in TanStack Query).
> - Global safety net: `window.onerror` and `unhandledrejection` for logging.
>
> Placement strategy: one boundary around the app (last resort), and smaller ones around independent widgets so one failing chart doesn't blank the page. In Next.js App Router, `error.tsx` creates a boundary per route segment.
>
> **Example:**
>
> ```tsx
> // Checkout: a render error is caught, a payment error is not
> function PayButton({ amount }: { amount: number }) {
>   const [error, setError] = useState<Error | null>(null);
>   async function handlePay() {
>     try {
>       await api.pay(amount);              // throws "Card declined"
>     } catch (e) {
>       setError(e as Error);               // event-handler errors never reach a boundary
>     }
>   }
>   if (error) throw error;                 // optional: re-throw during render → boundary shows
>   return <button onClick={handlePay}>Pay {amount}</button>;
> }
>
> <ErrorBoundary fallback={<p role="alert">Payment failed. Try another card.</p>}>
>   <PayButton amount={1_200_000} />
> </ErrorBoundary>
> // Without try/catch + setError: the click logs "Uncaught (in promise) Card declined",
> // the button stays as it was, and the user sees nothing.
> // With it: the boundary replaces the button with the alert.
> ```
>
> Boundaries only see errors thrown while React renders. Errors from clicks, `await` and timers must be caught by you and turned into state.
>
> **Common wrong answer:** "Wrap the app in one boundary and you're done." Users then lose the whole screen for one broken widget.
>
> **Follow-ups:** "How does it work with Suspense?" → Suspense handles loading, the error boundary handles failure; place them together around data-dependent sections.
>
> **Learn it:** [[React Suspense and Error Boundaries]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - React Basics]] · [[Front-end Interview - React Senior]] · [[Front-end Interview - React Expert]]

> [!lesson-nav] Front-end Interview · 14 of 63
> [[Front-end Interview - React Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - React Senior|Next → React Senior]]
