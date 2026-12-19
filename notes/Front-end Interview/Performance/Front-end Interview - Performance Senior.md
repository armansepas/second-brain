---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[JavaScript Event Loop]]", "[[React Transitions and Deferred Values]]", "[[Caching HTTP Cache-Control]]", "[[Caching HTTP Validation with ETag]]", "[[JavaScript Modules]]"]
questions: 4
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, performance]
---

# Front-end Interview - Performance Senior

> [!abstract] What this covers
> Diagnosing and fixing real problems: bad INP, long lists, HTTP caching for a frontend, and tree-shaking failures. Every posting; Tapsell adds bundle-size budgets for its SDKs ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q6 · hard · INP is bad. How do you find the cause and fix it? #level/senior

> [!success]- Answer
> **Short answer:** Find *which* interactions are slow from field data (the `web-vitals` attribution build reports the target element and the long-animation-frame scripts). Reproduce in the DevTools Performance panel with CPU throttling and look at the three phases: input delay (main thread busy with something else), processing (your handlers and re-renders), and presentation delay (layout/paint of a big DOM). Then yield, defer non-urgent updates, and make renders cheaper.
>
> **Why:** INP = input delay + processing time + presentation delay.
>
> ```ts
> // 1. give the browser a chance to paint the immediate feedback first
> async function onFilterClick(filter: string) {
>   setActiveChip(filter)                         // cheap, visible right away
>   await yieldToMain()
>   applyExpensiveFilter(filter)                  // heavy work after paint
> }
>
> function yieldToMain() {
>   // scheduler.yield() where supported (Chromium), otherwise a macrotask
>   return 'scheduler' in globalThis && 'yield' in (globalThis as any).scheduler
>     ? (globalThis as any).scheduler.yield()
>     : new Promise(r => setTimeout(r, 0))
> }
>
> // 2. in React: mark the heavy update as non-urgent
> const [isPending, startTransition] = useTransition()
> const onChange = (e) => {
>   setQuery(e.target.value)                      // urgent: input stays responsive
>   startTransition(() => setFilter(e.target.value)) // interruptible re-render
> }
> ```
>
> Other fixes: virtualize big lists, memoize expensive subtrees (or let React Compiler do it), avoid layout thrashing, debounce handlers that hit the network, move parsing/sorting to a Web Worker, reduce hydration cost (fewer client components), and audit third-party scripts that run during interactions.
>
> **Example:**
>
> Real case: "Add to cart" on a listing with 1,200 product cards has a p75 INP of 380 ms on mid-range Android.
>
> ```tsx
> // ❌ every card subscribes to the whole Zustand store
> function ProductCard({ product }) {
>   const { cart, addToCart } = useCartStore()          // no selector → re-renders on ANY change
>   const inCart = cart.items.some(i => i.id === product.id)
>   // ...
> }
> // one click → 1,200 cards re-render → ~300 ms of processing time
>
> // ✅ subscribe to the smallest slice each card needs
> function ProductCard({ product }) {
>   const inCart = useCartStore(s => s.items.some(i => i.id === product.id))  // boolean
>   const addToCart = useCartStore(s => s.addToCart)
>   // ...
> }
> // and move analytics out of the click's critical path
> const onAdd = () => { addToCart(product); setTimeout(() => track('add_to_cart', { id: product.id })) }
> ```
>
> Expected: only the clicked card and the header badge re-render, and INP drops to about 90 ms. The React DevTools Profiler ("Highlight updates") makes the before/after obvious. (Timings illustrative.)
>
> **Common wrong answer:** "Use `useMemo` everywhere." Measure first; the slow part is often outside React.
>
> **Learn it:** [[JavaScript Event Loop]] · [[React Transitions and Deferred Values]]

### Q7 · hard · When and how do you virtualize a list? #level/senior

> [!success]- Answer
> **Short answer:** When rendering every row is too slow or too heavy on memory, typically hundreds to thousands of rows or complex rows. Render only the visible rows plus an overscan buffer inside a scroll container sized to the full list (TanStack Virtual, react-window). Keep row heights predictable or measure them dynamically, and keep keyboard navigation, find-in-page and a11y in mind.
>
> **Why:** DOM nodes cost layout, paint and memory; React re-rendering thousands of rows hurts INP.
>
> ```tsx
> import { useVirtualizer } from '@tanstack/react-virtual'
> import { useRef } from 'react'
>
> function OrderList({ orders }: { orders: Order[] }) {
>   const parentRef = useRef<HTMLDivElement>(null)
>   const v = useVirtualizer({
>     count: orders.length,
>     getScrollElement: () => parentRef.current,
>     estimateSize: () => 72,     // px; measureElement handles variable heights
>     overscan: 8,
>   })
>   return (
>     <div ref={parentRef} style={{ height: 600, overflow: 'auto' }}>
>       <div style={{ height: v.getTotalSize(), position: 'relative' }}>
>         {v.getVirtualItems().map(item => (
>           <div key={orders[item.index].id}
>                style={{ position: 'absolute', top: 0, width: '100%',
>                         transform: `translateY(${item.start}px)` }}>
>             <OrderRow order={orders[item.index]} />
>           </div>
>         ))}
>       </div>
>     </div>
>   )
> }
> ```
>
> Trade-offs: Ctrl+F can't find off-screen rows, screen readers see only part of the list (set `aria-rowcount`/`aria-setsize`), and scroll restoration needs care. Lighter alternatives first: pagination, "load more", or CSS `content-visibility: auto` with `contain-intrinsic-size`, which skips rendering off-screen content while keeping it in the DOM.
>
> **Example:**
>
> Real decision on an order-history page with 400 orders, where full virtualization was overkill:
>
> ```css
> /* browser skips layout/paint for off-screen cards, but they stay in the DOM */
> .order-card {
>   content-visibility: auto;
>   contain-intrinsic-size: auto 120px;   /* estimated height until it's rendered once */
> }
> ```
>
> ```text
>                        full render   content-visibility   virtualized (TanStack)
> initial render          ~900 ms        ~150 ms             ~60 ms
> Ctrl+F finds order      yes            yes                 no (rows not in DOM)
> screen reader count     400            400                 needs aria-rowcount
> effort                  none           2 CSS lines          new component + tests
> ```
>
> Pick the cheapest option that meets the budget: `content-visibility` here, a virtualizer for the 10,000-row admin table. (Timings illustrative; measure your own.)
>
> **Learn it:** _No vault lesson yet._

### Q8 · hard · What HTTP caching setup do you use for a frontend? #level/senior

> [!success]- Answer
> **Short answer:** Content-hashed static assets (`app.3f9a1c.js`, fonts, images) get `Cache-Control: public, max-age=31536000, immutable`. HTML gets `no-cache` (always revalidate with an ETag, so a deploy shows up immediately). Put a CDN in front, use `s-maxage` + `stale-while-revalidate` for cacheable HTML or API responses, and `private, no-store` for personal data.
>
> **Why:** The hash in the filename changes when the content changes, so the URL itself is the version and can be cached forever. HTML can't be hashed (its URL is fixed), so it must revalidate.
>
> ```nginx
> # hashed build output
> location /assets/ {
>   add_header Cache-Control "public, max-age=31536000, immutable";
> }
>
> # HTML entry points
> location / {
>   add_header Cache-Control "no-cache";          # store, but revalidate every time (ETag/304)
> }
>
> # public API response a CDN may share
> #   Cache-Control: public, s-maxage=60, stale-while-revalidate=300
> # personal data
> #   Cache-Control: private, no-store
> ```
>
> Details that show seniority: `no-cache` ≠ `no-store`; `Vary` (e.g. `Accept-Encoding`, `Accept-Language`) splits cache entries; keep old hashed assets available after a deploy so users on the old HTML don't 404 on lazy chunks; compress with Brotli; and a service worker is a separate cache layer with its own rules.
>
> **Example:**
>
> Real outage: right after a deploy, users get a white screen with `ChunkLoadError` in Sentry.
>
> ```bash
> $ curl -sI https://shop.ir/ | grep -i cache-control
> cache-control: public, max-age=3600          # ❌ CDN serves the OLD index.html for up to an hour
> $ curl -sI https://shop.ir/assets/Checkout-91ab.js
> HTTP/2 404                                   # ❌ old chunk deleted by the deploy
> # old HTML → asks for Checkout-91ab.js → 404 → ChunkLoadError
>
> # ✅ after the fix
> $ curl -sI https://shop.ir/ | grep -i cache-control
> cache-control: no-cache                      # revalidates every time (304 if unchanged)
> $ curl -sI https://shop.ir/assets/index-3f9a1c.js | grep -i cache-control
> cache-control: public, max-age=31536000, immutable
> ```
>
> The fix has two parts: HTML is `no-cache`, and the deploy keeps the previous release's `/assets/` files for a few days so tabs that are already open can still load their lazy chunks.
>
> **Common wrong answer:** Caching `index.html` for a long time. Users get stuck on the old app.
>
> **Learn it:** [[Caching HTTP Cache-Control]] · [[Caching HTTP Validation with ETag]]

### Q9 · hard · Why does tree shaking sometimes fail? #level/senior

> [!success]- Answer
> **Short answer:** The bundler can only drop code it can prove is unused and side-effect-free. It fails with CommonJS modules (dynamic `require`/`module.exports`), packages without `"sideEffects": false` in `package.json`, barrel files that re-export everything (and whose modules have top-level side effects), dynamic property access (`lib[name]`), and class/object patterns the minifier can't analyze. Check with a bundle analyzer and use direct imports.
>
> **Why:**
>
> ```ts
> // ❌ pulls the whole CJS library
> import _ from 'lodash'
> _.debounce(fn, 200)
>
> // ✅ ESM build, single function
> import debounce from 'lodash-es/debounce'
>
> // ❌ barrel: index.ts re-exports 300 icons; side effects may keep them all
> import { CloseIcon } from '@company/icons'
>
> // ✅ direct path (or configure the bundler's optimizePackageImports)
> import CloseIcon from '@company/icons/close'
> ```
>
> ```jsonc
> // your own package.json — tells bundlers modules are safe to drop
> {
>   "sideEffects": ["**/*.css"],   // CSS imports DO have side effects
>   "type": "module",
>   "exports": { "./*": "./dist/*.js" }
> }
> ```
>
> Tools: `rollup-plugin-visualizer`/`vite-bundle-visualizer`, `@next/bundle-analyzer`, `source-map-explorer`; `size-limit` in CI to stop regressions (Tapsell's "bundle-size budgets").
>
> **Example:**
>
> Real monorepo case (Nx/Turborepo): a shared internal package that can't be tree-shaken.
>
> ```jsonc
> // ❌ packages/utils/package.json
> { "name": "@shop/utils", "main": "dist/index.cjs" }      // CommonJS only
> // apps/web: import { formatToman } from '@shop/utils'
> // → all 40 helpers + dayjs land in the checkout bundle (+38 kB gzip)
>
> // ✅ ship ESM and declare it side-effect free
> {
>   "name": "@shop/utils",
>   "type": "module",
>   "sideEffects": false,
>   "exports": { ".": { "import": "./dist/index.js", "require": "./dist/index.cjs" } }
> }
> ```
>
> ```ts
> // the other trap: top-level work in a module marks it as "used"
> export const tracker = initTracker(window.dataLayer)   // ❌ runs on import, can't be dropped
> export const getTracker = () => initTracker(window.dataLayer)  // ✅ lazy, droppable
> ```
>
> Expected: after the fix the bundle visualizer shows only `formatToman` (well under 1 kB) from `@shop/utils` in the checkout chunk. Only mark `sideEffects: false` if it's true. A package that imports CSS or polyfills must list those files.
>
> **Common wrong answer:** "Tree shaking is automatic, so bundle size takes care of itself."
>
> **Learn it:** [[JavaScript Modules]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Performance Basics]] · [[Front-end Interview - Performance Intermediate]] · [[Front-end Interview - Performance Expert]]

> [!lesson-nav] Front-end Interview · 27 of 63
> [[Front-end Interview - Performance Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Performance Expert|Next → Performance Expert]]
