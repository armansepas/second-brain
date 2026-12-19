---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Project Architectures Folder Structures for Next.js and Hono]]", "[[Caching CDNs and Shared Caches]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior]
aliases: []
tags: [interview, front-end-interview, nextjs]
---

# Front-end Interview - Next.js Basics

> [!abstract] What this covers
> The rendering vocabulary every Next.js interview starts with: SSR, SSG, CSR, ISR, the two routers, and the built-in components. Azki, SnappShop and Hamrah Mechanic ask for production Next.js; SnappBox doesn't name it but works in React web apps ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified. Next.js changes fast; check the version the company runs.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q1 · easy · SSR vs SSG vs CSR vs ISR?

> [!success]- Answer
> **Short answer:** SSR renders HTML on the server for every request. SSG renders HTML once at build time. CSR sends a mostly empty HTML shell and renders in the browser with JS. ISR serves static HTML and regenerates it in the background, on a timer or on demand.
>
> **Why:** They trade freshness against speed and server cost.
>
> | Strategy | When HTML is made | Good for | Cost |
> |---|---|---|---|
> | SSG | build time | marketing, docs, blog | stale until rebuild |
> | ISR | build + background regen | product pages, listings | slightly stale (stale-while-revalidate) |
> | SSR | every request | personalized or real-time pages | server work per request, slower TTFB |
> | CSR | in the browser | dashboards behind login | slow first paint, weak SEO |
>
> In the App Router you don't pick a mode per page with a function name. A route is static by default and becomes dynamic when it uses request-time data (`cookies()`, `headers()`, `searchParams`, uncached fetches). Client components still SSR their first HTML and then hydrate.
>
> **Example:**
>
> A shop on Next 15. This is what `next build` prints, and the bug that silently turns every page into SSR:
>
> ```text
> Route (app)                    Size   First Load JS
> ┌ ○ /about                      1.2 kB   98 kB     ← SSG: HTML built once
> ├ ● /products/[slug]            3.4 kB  104 kB     ← SSG + ISR (generateStaticParams, revalidate 300)
> │   ├ /products/samsung-a55
> │   └ [+97 more paths]
> ├ ƒ /cart                       2.1 kB  101 kB     ← SSR: reads cookies() on every request
> └ ○ /account/orders             1.8 kB  112 kB     ← static shell, orders fetched in the browser (CSR)
> ○ Static   ● SSG   ƒ Dynamic
> ```
>
> ```tsx
> // ❌ app/layout.tsx: currency read from a cookie in the ROOT layout
> export default async function RootLayout({ children }) {
>   const currency = (await cookies()).get('currency')?.value ?? 'IRT'
>   return <html lang="fa" dir="rtl"><body><Header currency={currency} />{children}</body></html>
> }
> // next build now shows ƒ for /about and /products/[slug] too.
> // Product TTFB goes from ~50 ms (CDN hit) to ~400 ms (server render per request).
>
> // ✅ keep the layout static; read the cookie in a small client component
> // <Header><CurrencySwitcher /></Header>   ('use client', reads document.cookie)
> ```
>
> Expected result: after the fix, the build output shows ○/● again for the product pages, and only `/cart` stays ƒ.
>
> **Common wrong answer:** "Client components aren't server-rendered." They are, for the initial HTML; they just also ship JS and hydrate.
>
> **Follow-ups:** "What would you use for an e-commerce product page?" → ISR/static with on-demand revalidation for content, plus client or streamed parts for price, stock and the cart.
>
> **Learn it:** [[Caching CDNs and Shared Caches]]

### Q2 · easy · App Router vs Pages Router?

> [!success]- Answer
> **Short answer:** The App Router (`app/`) is built on React Server Components: nested layouts, streaming, and special files (`page`, `layout`, `loading`, `error`, `not-found`, `route`). The Pages Router (`pages/`) uses `getServerSideProps`, `getStaticProps` and `_app`. Both are supported and can live in one app; new work goes in the App Router.
>
> **Why:**
>
> ```text
> app/
> ├─ layout.tsx          # root layout, wraps every page, keeps state across navigations
> ├─ page.tsx            # "/"
> ├─ jobs/
> │  ├─ layout.tsx       # nested layout for /jobs/*
> │  ├─ loading.tsx      # Suspense fallback while page streams
> │  ├─ error.tsx        # error boundary (client component)
> │  └─ [id]/page.tsx    # "/jobs/123"
> └─ api/health/route.ts # route handler (GET, POST…)
> ```
>
> Key differences: in the App Router, components are Server Components by default and fetch data with `async`/`await` directly; layouts don't re-render on navigation; data loading streams with Suspense. In the Pages Router, everything is a client component and data comes in through page-level functions.
>
> **Example:**
>
> The same "order details" page in both routers, and the behavior difference users notice:
>
> ```tsx
> // Pages Router: pages/account/orders/[id].tsx
> export const getServerSideProps = async ({ params, req }) => {
>   const order = await api.getOrder(params.id, req.cookies.session)
>   return { props: { order } }              // whole page, sent as JSON + hydrated
> }
> export default function OrderPage({ order }) {
>   return <AccountShell><OrderDetails order={order} /></AccountShell>
> }
>
> // App Router: app/account/layout.tsx  (sidebar with a search box)
> export default function AccountLayout({ children }) {
>   return <div className="account"><OrdersSidebar />{children}</div>
> }
> // app/account/orders/[id]/page.tsx
> export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
>   const order = await getOrder((await params).id)
>   return <OrderDetails order={order} />
> }
> ```
>
> Behavior: type "Samsung" in the sidebar search, then click another order. In the Pages Router the whole page re-renders and the search box is cleared. In the App Router only `page.tsx` changes, so the sidebar and its text stay.
>
> **Follow-ups:** "Can you migrate gradually?" → Yes, route by route; the two routers coexist.
>
> **Learn it:** [[Project Architectures Folder Structures for Next.js and Hono]]

### Q3 · easy · What do `next/image` and `next/link` give you?

> [!success]- Answer
> **Short answer:** `next/image` resizes and serves images in modern formats with a responsive `srcset`, lazy-loads them by default, and reserves their size so the layout doesn't shift. `next/link` does client-side navigation (no full reload) and prefetches routes as links come into view.
>
> **Why:**
>
> ```tsx
> import Image from 'next/image'
> import Link from 'next/link'
>
> export function JobCard({ job }) {
>   return (
>     <Link href={`/jobs/${job.id}`}>
>       <Image
>         src={job.logo}
>         alt={`${job.company} logo`}
>         width={64}
>         height={64}        // reserves space → no CLS
>         sizes="64px"
>       />
>       {job.title}
>     </Link>
>   )
> }
>
> // the hero / LCP image: don't lazy-load it
> <Image src="/hero.avif" alt="" fill priority sizes="100vw" />
> ```
>
> Things to know: remote images need `images.remotePatterns` in `next.config`; the optimizer runs on your server (or a custom loader / CDN), which costs CPU when self-hosting; the LCP image needs `priority` (newer versions also accept `preload`/`fetchPriority`; check yours). `next/font` is the third built-in worth mentioning: it self-hosts fonts and adds size-adjusted fallbacks to cut CLS.
>
> **Example:**
>
> Product grid with images from the shop's CDN. Two bugs you meet on day one:
>
> ```tsx
> // ❌ 1. remote image without config
> <Image src="https://cdn.shop.ir/p/a55.jpg" alt="Galaxy A55" width={300} height={300} />
> // Error: Invalid src prop ... hostname "cdn.shop.ir" is not configured under images in next.config
>
> // ✅ next.config.ts
> images: { remotePatterns: [{ protocol: 'https', hostname: 'cdn.shop.ir', pathname: '/p/**' }] }
>
> // ❌ 2. plain <img> in a card: no size reserved, the grid jumps when images load
> <img src={p.image} alt={p.name} />
>
> // ✅ fixed-ratio box + fill: space is reserved before the image arrives
> <div style={{ position: 'relative', aspectRatio: '1 / 1' }}>
>   <Image src={p.image} alt={p.name} fill sizes="(max-width: 768px) 50vw, 25vw" />
> </div>
> ```
>
> Expected: the grid no longer shifts while images load (CLS on the listing drops to about 0), and phones download a ~400px image instead of the full-size original.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Next.js Intermediate]] · [[Front-end Interview - Next.js Senior]] · [[Front-end Interview - Next.js Expert]]

> [!lesson-nav] Front-end Interview · 21 of 63
> [[Front-end Interview - State and Data Fetching Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Next.js Intermediate|Next → Next.js Intermediate]]
