---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Caching CDNs and Shared Caches]]", "[[Caching In-Memory LRU vs Redis]]", "[[Networking NGINX in Production]]", "[[System Design Observability]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, nextjs]
---

# Front-end Interview - Next.js Expert

> [!abstract] What this covers
> Open-ended production problems: diagnosing a slow page, self-hosting at scale, and migrating routers. SnappShop mentions "large-scale, high-traffic e-commerce"; Azki and Hamrah Mechanic own Next.js in production ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q12 · expert · An e-commerce listing page has slow TTFB. Walk through how you'd diagnose it. #level/senior

> [!success]- Answer
> **Short answer:** First find out *which* layer is slow: CDN, the Next server, or the data. Check whether the route is static or dynamic (`next build` output), whether something forces it dynamic (`cookies()`, `headers()`, `searchParams`, uncached fetches), whether fetches run in a waterfall, and how slow the APIs/DB are. Then cache what's shared, parallelize, and stream what's personalized.
>
> **Why:** A step-by-step approach shows seniority:
>
> 1. **Measure.** Field TTFB by route (RUM), server timing headers, traces (OpenTelemetry is supported by Next), CDN cache-hit ratio.
> 2. **Static or dynamic?** The build output marks each route. A single `cookies()` call in the layout (e.g. for an A/B test or currency) makes *every* page dynamic.
> 3. **Waterfalls.** `await getCategory(); await getProducts(); await getFilters();` in sequence. Start them together.
> 4. **Data latency.** Slow queries, N+1 calls to a backend, a far-away API region.
> 5. **Fix:**
>
> ```tsx
> export default async function Listing({ searchParams }) {
>   const sp = await searchParams
>   // parallel instead of sequential
>   const [category, products] = await Promise.all([
>     getCategory(sp.c),                                          // cached + tagged
>     getProducts(sp),                                            // cached per filter key
>   ])
>   return (
>     <>
>       <Grid products={products} />
>       <Suspense fallback={<PriceSkeleton />}><PersonalPrices /></Suspense>
>     </>
>   )
> }
> ```
>
> Move personalization (user, cart, currency from cookie) into small streamed or client parts so the shell stays cacheable; cache product data by tag with on-demand revalidation; put the CDN in front with `s-maxage` + `stale-while-revalidate`.
>
> **Example:**
>
> A real investigation log for `/c/phones`, using a tiny timing helper around each data call:
>
> ```ts
> async function timed<T>(label: string, p: Promise<T>): Promise<T> {
>   const t = performance.now()
>   try { return await p } finally { console.log(`${label} ${Math.round(performance.now() - t)}ms`) }
> }
> ```
>
> ```text
> GET /c/phones   TTFB 1240 ms   x-nextjs-cache: (none)   route: ƒ dynamic
>   getCategory   180 ms
>   getProducts   620 ms   ← starts after getCategory
>   getFilters    410 ms   ← starts after getProducts
> cause 1: three awaits in sequence  (180 + 620 + 410)
> cause 2: app/layout.tsx reads cookies() for currency → every route is dynamic
>
> after: Promise.all + tags; currency moved to a client island
> GET /c/phones   TTFB  45 ms   CDN HIT   route: ● (ISR, revalidate 600, tag category:phones)
> cold cache:     TTFB 640 ms   (slowest single call, not the sum)
> ```
>
> Measure first, then fix the two causes in order of impact. Adding Redis would not have touched either one.
>
> **Common wrong answer:** Jumping straight to "add Redis" without measuring which layer is slow.
>
> **Learn it:** [[Caching CDNs and Shared Caches]] · [[System Design Observability]]

### Q13 · expert · How do you self-host Next.js on several instances behind Nginx? #level/senior

> [!success]- Answer
> **Short answer:** Build with `output: 'standalone'` into a small Docker image, run several instances behind Nginx (or a K8s Service/Ingress), configure a **shared cache handler** (e.g. Redis) so ISR and `revalidateTag` stay consistent across instances, serve `/_next/static` from a CDN with immutable caching, decide how image optimization runs, and pin a consistent build ID and Server Actions encryption key across instances.
>
> **Why:** By default each instance keeps its own cache on local disk/memory. Instance A revalidates, instance B keeps serving stale pages.
>
> ```js
> // next.config.js
> module.exports = {
>   output: 'standalone',
>   cacheHandler: require.resolve('./cache-handler.js'), // shared (e.g. Redis) cache
>   cacheMaxMemorySize: 0,                                // disable per-instance memory cache
>   generateBuildId: async () => process.env.GIT_SHA,     // same id on every instance
> }
> ```
>
> ```nginx
> location /_next/static/ {
>   proxy_pass http://next_upstream;
>   add_header Cache-Control "public, max-age=31536000, immutable";
> }
> location / {
>   proxy_pass http://next_upstream;
>   proxy_buffering off;            # let streamed responses flush
> }
> ```
>
> Other points: set `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` so actions work across instances and deploys; image optimization needs `sharp` and CPU (or use a CDN loader); health checks for the load balancer; graceful shutdown; keep old static assets during a rolling deploy so clients on the previous version don't 404 on chunks (version skew).
>
> **Example:**
>
> What actually breaks with 3 replicas and no shared setup, and the compose file that fixes it:
>
> ```text
> Symptom 1: admin cuts the price, then refreshes /products/a55 three times
>   replica A: 17,900,000   replica B: 18,900,000   replica C: 18,900,000   ← only A revalidated
> Symptom 2: right after a deploy, "Add to cart" fails
>   Error: Failed to find Server Action "7f3a…". This request might be from an older or newer deployment.
> ```
>
> ```yaml
> # docker-compose.yml
> services:
>   web:
>     image: shop-web:${GIT_SHA}              # same build (same build ID) on every replica
>     deploy: { replicas: 3 }
>     environment:
>       REDIS_URL: redis://redis:6379        # used by cache-handler.js → one shared cache
>       NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: ${ACTIONS_KEY}   # same key on all replicas
>   redis:
>     image: redis:7
>   nginx:
>     image: nginx:1.27
>     ports: ["443:443"]
> ```
>
> Expected: all three replicas return the same price right after `revalidateTag`. Server Actions work on any replica, and during a rolling deploy as long as old static assets stay available.
>
> **Common wrong answer:** "Just run `next start` on three servers." Caching and Server Actions break subtly.
>
> **Learn it:** [[Networking NGINX in Production]] · [[Caching In-Memory LRU vs Redis]]

### Q14 · expert · How do you migrate a large Pages Router app to the App Router? #level/senior

> [!success]- Answer
> **Short answer:** Incrementally: both routers run in one app, so move route by route. Start with a shared root layout and a low-risk leaf page, replace `getServerSideProps`/`getStaticProps` with data fetched in Server Components, move interactive parts into explicit client components, and compare RUM metrics before and after each step.
>
> **Why:** A big-bang rewrite blocks feature work and hides regressions.
>
> Plan:
> 1. **Upgrade first** to a Next version that supports both, fix deprecations, and get tests green.
> 2. **Shared pieces:** create `app/layout.tsx` that mirrors `_app`/`_document` (fonts, providers, `<html lang dir>`). Wrap providers that need client state in one `'use client'` component.
> 3. **Data layer:** extract data access into functions callable from both routers (`lib/jobs.ts`), so old and new pages share it.
> 4. **Migrate leaves:** a static page, then listing pages. A route must exist in only one router at a time.
> 5. **Translate concepts:** `getStaticProps` + `revalidate` → cached fetch with `revalidate`; `getServerSideProps` → dynamic Server Component; `useRouter` from `next/router` → `next/navigation` (`useRouter`, `usePathname`, `useSearchParams`); `next/head` → `metadata`/`generateMetadata`; API routes can stay or become route handlers.
> 6. **Watch out:** CSS-in-JS libraries that need registry setup for RSC (Emotion/MUI needs its App Router integration), client-only libraries used during SSR, and navigation between the two routers being a hard reload.
>
> **Example:**
>
> The first real bug most teams hit when they move one page over:
>
> ```tsx
> // components/OrderFilters.tsx, shared by pages/ and app/
> 'use client'
> import { useRouter } from 'next/router'          // ❌ Pages Router API
> const router = useRouter()
> const status = router.query.status
> // In app/: Error: NextRouter was not mounted.
>
> // ✅ App Router hooks
> import { useRouter, useSearchParams, useParams } from 'next/navigation'
> const router = useRouter()
> const status = useSearchParams().get('status')   // was router.query.status
> const { id } = useParams<{ id: string }>()       // was router.query.id
> router.push(`/account/orders?status=${next}`)    // push() exists in both, but no `shallow` option here
> ```
>
> While both routers live side by side, keep two thin wrappers (or pass the values in as props) so shared components don't import either router directly. Delete the wrapper once the last page has moved.
>
> **Common wrong answer:** "Mark everything `'use client'` and move the files." It works but throws away the benefits.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Next.js Basics]] · [[Front-end Interview - Next.js Intermediate]] · [[Front-end Interview - Next.js Senior]]

> [!lesson-nav] Front-end Interview · 24 of 63
> [[Front-end Interview - Next.js Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Performance Basics|Next → Performance Basics]]
