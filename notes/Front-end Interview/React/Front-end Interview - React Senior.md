---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[React State and Rendering]]", "[[React Transitions and Deferred Values]]", "[[React Effects]]", "[[React Components and Props]]", "[[React Suspense and Error Boundaries]]"]
questions: 5
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, react]
---

# Front-end Interview - React Senior

> [!abstract] What this covers
> The senior rung: how rendering works inside, stale closures, composition patterns, avoiding effects, and Suspense. Hamrah Mechanic asks for "hooks, component composition, and rendering behavior" by name, and SnappBox, Azki and SnappShop ask for reusable component architecture. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q10 · hard · Explain render vs commit, and what concurrent rendering changes. #level/senior

> [!success]- Answer
> **Short answer:** In the render phase, React calls your components and works out what should change. It must be pure, and React may pause, restart or throw it away. In the commit phase, React applies the changes to the DOM, runs layout effects and refs, and then schedules regular effects. This part is synchronous and can't be interrupted. Concurrent rendering lets React work on a low-priority update (a transition) in the background and drop it if an urgent update (typing) comes in.
>
> **Why:** Internally each component is a "fiber" node. React walks the fiber tree in small units of work and can yield to the browser between units. That's only safe because render is pure: nothing is visible until commit.
>
> ```tsx
> function Search() {
>   const [text, setText] = useState("");
>   const [query, setQuery] = useState("");
>   const [isPending, startTransition] = useTransition();
>
>   return (
>     <>
>       <input value={text} onChange={e => {
>         setText(e.target.value);                         // urgent: input stays responsive
>         startTransition(() => setQuery(e.target.value)); // interruptible: heavy list
>       }} />
>       {isPending && <Spinner />}
>       <HeavyResults query={query} />
>     </>
>   );
> }
> ```
>
> `useDeferredValue(value)` is the version for when you don't own the setter: React renders first with the old value and then re-renders in the background with the new one.
>
> Consequences:
> - Side effects in render (mutations, subscriptions, analytics calls) may run more than once or for UIs that never appear. Keep them in effects or handlers.
> - Updates are batched automatically (since React 18), including in promises and timeouts.
> - Transitions don't make slow code fast. They keep the UI responsive while it runs, and interrupted renders are thrown away.
>
> **Common wrong answer:** "Concurrent rendering means multi-threaded." It's still one thread; React just splits the work and prioritizes it.
>
> **Follow-ups:** "Why did Strict Mode call my component twice?" → to expose impure render; only in development.
>
> **Learn it:** [[React State and Rendering]] · [[React Transitions and Deferred Values]]

### Q11 · hard · How do you fix a stale closure in an interval or effect? #level/senior

> [!success]- Answer
> **Short answer:** The callback captured the values from the render that created it. Fixes, in order of preference: use a functional update (`setCount(c => c + 1)`) so you don't need the current value; include the value in the dependencies so the effect re-subscribes; keep the latest value in a ref; or use `useEffectEvent` to read the latest props and state from inside an effect without making them dependencies.
>
> **Why:**
>
> ```tsx
> // Bug: count is always 0 inside the interval → displays 1 forever
> useEffect(() => {
>   const id = setInterval(() => setCount(count + 1), 1000);
>   return () => clearInterval(id);
> }, []);
>
> // Fix 1: functional update, no dependency on count
> useEffect(() => {
>   const id = setInterval(() => setCount(c => c + 1), 1000);
>   return () => clearInterval(id);
> }, []);
>
> // Fix 2: read the latest value without re-subscribing
> const onTick = useEffectEvent(() => {
>   analytics.track("tick", { count, userId });   // always the current values
> });
> useEffect(() => {
>   const id = setInterval(onTick, 1000);
>   return () => clearInterval(id);
> }, []);
> ```
>
> Why it happens: each render is a snapshot. `count` is a constant within one render, and closures (Q4 in [[Front-end Interview - JavaScript Basics]]) keep the snapshot they were created in.
>
> The "latest ref" pattern (`const latest = useRef(cb); latest.current = cb;`) is the older way to do the same thing. Update the ref in an effect, not during render, to stay within the rules. `useEffectEvent` became stable in React 19.2. Check the version the codebase uses.
>
> **Example:**
>
> ```tsx
> // OTP screen: "Resend code in 60s"
> // ❌ Bug
> function ResendTimer() {
>   const [secondsLeft, setSecondsLeft] = useState(60);
>   useEffect(() => {
>     const id = setInterval(() => setSecondsLeft(secondsLeft - 1), 1000);
>     return () => clearInterval(id);
>   }, []);                                   // callback closed over secondsLeft = 60
>   return <p>Resend code in {secondsLeft}s</p>;
> }
> // Screen: 60 → 59 → 59 → 59 … (stuck forever)
>
> // ✅ Fix
> function ResendTimer({ onExpire }: { onExpire: () => void }) {
>   const [secondsLeft, setSecondsLeft] = useState(60);
>   const expire = useEffectEvent(onExpire);  // always calls the latest onExpire
>   useEffect(() => {
>     const id = setInterval(() => setSecondsLeft(s => Math.max(s - 1, 0)), 1000);
>     return () => clearInterval(id);
>   }, []);
>   useEffect(() => { if (secondsLeft === 0) expire(); }, [secondsLeft]);
>   return secondsLeft > 0 ? <p>Resend code in {secondsLeft}s</p> : <button>Resend</button>;
> }
> // Screen: 60 → 59 → 58 … → 0, then the Resend button appears.
> ```
>
> The functional update gets the real current value from React. `useEffectEvent` lets the effect call the newest `onExpire` without listing it as a dependency.
>
> **Common wrong answer:** Disabling `exhaustive-deps`. That hides the bug rather than fixing it.
>
> **Follow-ups:** "Same bug in an event handler?" → handlers see the latest render's values, but an async handler that awaits sees the values from when it started.
>
> **Learn it:** [[React Effects]]

### Q12 · hard · Which composition patterns do you reach for in reusable components? #level/senior

> [!success]- Answer
> **Short answer:** `children` and slot props (`header`, `actions`) to avoid prop drilling and boolean flag explosions; compound components (`<Tabs>`, `<Tabs.List>`, `<Tabs.Panel>`) that share implicit state through context; headless hooks/components that own behavior and a11y while the caller owns the markup; render props when the parent needs to control what's rendered with the child's data.
>
> **Why:** The goal is flexible APIs that don't grow a new prop for every use case.
>
> ```tsx
> // Compound component: state shared via context, layout up to the caller
> const TabsCtx = createContext<{ active: string; setActive(v: string): void } | null>(null);
>
> function Tabs({ defaultValue, children }: { defaultValue: string; children: ReactNode }) {
>   const [active, setActive] = useState(defaultValue);
>   return <TabsCtx value={{ active, setActive }}>{children}</TabsCtx>;
> }
> Tabs.Trigger = function Trigger({ value, children }: { value: string; children: ReactNode }) {
>   const ctx = useContext(TabsCtx)!;
>   return <button role="tab" aria-selected={ctx.active === value}
>                  onClick={() => ctx.setActive(value)}>{children}</button>;
> };
> Tabs.Panel = function Panel({ value, children }: { value: string; children: ReactNode }) {
>   return useContext(TabsCtx)!.active === value ? <div role="tabpanel">{children}</div> : null;
> };
>
> // Usage: the caller arranges the parts
> <Tabs defaultValue="orders">
>   <div className="bar"><Tabs.Trigger value="orders">Orders</Tabs.Trigger></div>
>   <Tabs.Panel value="orders"><Orders /></Tabs.Panel>
> </Tabs>
> ```
>
> Trade-offs:
> - A component with props like `showIcon`, `iconLeft` and `compact` is a sign it needs slots instead.
> - Headless libraries (Radix, React Aria, TanStack Table) are this pattern at scale: tested behavior and a11y, your styling (MUI, Tailwind).
> - Passing `children` also helps performance: children created by the parent don't re-render when the wrapper's own state changes.
> - Support both controlled and uncontrolled modes (`value`/`onValueChange` vs `defaultValue`) in reusable components.
>
> **Common wrong answer:** "HOCs for everything." Higher-order components still work, but hooks and composition replaced most uses.
>
> **Follow-ups:** "How do you type a polymorphic `as` prop?" → generics with `ComponentPropsWithoutRef<T>`; consider `asChild` (Radix Slot) as a simpler alternative.
>
> **Learn it:** [[React Components and Props]]

### Q13 · hard · Give examples of "you might not need an effect". #level/senior

> [!success]- Answer
> **Short answer:** Effects are for syncing with external systems. Don't use them for: (1) values you can compute from props or state, so compute them during render, with `useMemo` if expensive; (2) responding to a user action, so do it in the event handler; (3) resetting state when a prop changes, so use a `key`; (4) notifying the parent of a change, so call its callback in the same handler; (5) chains of effects that set state, so compute everything in one place.
>
> **Why:** Each of these patterns adds an extra render and makes the data flow hard to follow.
>
> ```tsx
> // ❌ Derived state through an effect: two renders, one with stale data
> const [fullName, setFullName] = useState("");
> useEffect(() => setFullName(`${first} ${last}`), [first, last]);
> // ✅ Compute it
> const fullName = `${first} ${last}`;
>
> // ❌ Effect reacting to a flag set by a click
> useEffect(() => { if (submitted) post(form); }, [submitted]);
> // ✅ Do it where it happens
> function handleSubmit() { post(form); }
>
> // ❌ Reset form on prop change via effect
> useEffect(() => setDraft(""), [userId]);
> // ✅ New identity → fresh state
> <Editor key={userId} userId={userId} />
> ```
>
> Legitimate effects: subscribing to a WebSocket, a `ResizeObserver` or `matchMedia`; integrating a non-React widget (a map, a chart library); syncing to `document.title` or analytics on page view; data fetching when you don't have a framework or query library (with race handling).
>
> A useful test: "Would this code still need to run if the user had triggered nothing and only the component rendered?" If not, it belongs in a handler.
>
> **Example:**
>
> ```tsx
> // Product listing with filters and a cart summary
> // ❌ Effects copying derived data into state
> const [visible, setVisible] = useState<Product[]>([]);
> useEffect(() => {
>   setVisible(products.filter(p => p.brand === brand && p.price <= maxPrice));
> }, [products, brand, maxPrice]);
>
> const [total, setTotal] = useState(0);
> useEffect(() => setTotal(cart.reduce((s, i) => s + i.price * i.qty, 0)), [cart]);
> // Pick brand "Apple": first render shows the OLD list, then the effect fixes it
> // → a visible flash of wrong products, and 2 renders per change.
>
> // ✅ Compute during render (useMemo only if it's slow)
> const visible = products.filter(p => p.brand === brand && p.price <= maxPrice);
> const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
> // Pick brand "Apple": one render, the right list immediately.
> ```
>
> If you can compute it from props and state you already have, it isn't state. Store the inputs (`brand`, `maxPrice`) and derive the output.
>
> **Common wrong answer:** Copying a prop into state with an effect "to keep them in sync". The two values drift apart and you get extra renders.
>
> **Follow-ups:** "What about fetching on mount?" → acceptable with cleanup, but a query library or server components handle caching and races better.
>
> **Learn it:** [[React Effects]]

### Q14 · hard · What does Suspense do for code and data? #level/senior

> [!success]- Answer
> **Short answer:** `<Suspense fallback={…}>` shows the fallback while any component below it is "suspended", meaning it's waiting for lazy-loaded code (`React.lazy`), a promise read with `use()`, or a Suspense-enabled data library. Nested boundaries let you reveal the page in pieces. With SSR streaming, each boundary can be sent to the browser as soon as its data is ready.
>
> **Why:**
>
> ```tsx
> const Chart = lazy(() => import("./Chart"));      // code split: separate chunk
>
> function OrderPage({ orderPromise }: { orderPromise: Promise<Order> }) {
>   return (
>     <Layout>
>       <Suspense fallback={<OrderSkeleton />}>
>         <OrderDetails orderPromise={orderPromise} />
>         <Suspense fallback={<ChartSkeleton />}>
>           <Chart />                                 {/* reveals later, independently */}
>         </Suspense>
>       </Suspense>
>     </Layout>
>   );
> }
> function OrderDetails({ orderPromise }: { orderPromise: Promise<Order> }) {
>   const order = use(orderPromise);                 // suspends until resolved
>   return <h1>{order.id}</h1>;
> }
> ```
>
> Key behaviors:
> - The promise passed to `use()` must be created outside the component (in a parent, a server component or a cache). Creating it during render makes a new promise every render and loops forever.
> - When an already-visible boundary suspends again, React shows the fallback again, unless the update is in a transition. In that case it keeps the old UI and you can show `isPending`.
> - Pair each Suspense boundary with an error boundary for failures.
> - Avoid waterfalls: siblings inside one boundary fetch in parallel only if their requests start in parallel. Start them in the parent or at the route level.
> - TanStack Query offers `useSuspenseQuery`, and Next.js turns `loading.tsx` into a Suspense boundary for each route segment.
>
> **Common wrong answer:** "Suspense fetches data for you." It only coordinates waiting; something else has to start and cache the fetch.
>
> **Follow-ups:** "Where do you place boundaries?" → around parts of the page that can load independently, matching the skeletons the designer drew.
>
> **Learn it:** [[React Suspense and Error Boundaries]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - React Basics]] · [[Front-end Interview - React Intermediate]] · [[Front-end Interview - React Expert]]

> [!lesson-nav] Front-end Interview · 15 of 63
> [[Front-end Interview - React Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - React Expert|Next → React Expert]]
