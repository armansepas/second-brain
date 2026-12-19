---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Caching TTL and Invalidation]]", "[[React Suspense and Error Boundaries]]", "[[Auth Concepts Sessions and Cookies]]", "[[Auth Concepts Token Storage and XSS]]"]
questions: 4
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, nextjs]
---

# Front-end Interview - Next.js Senior

> [!abstract] What this covers
> The trade-offs a senior owns in a Next.js app: revalidation strategy, streaming, where auth checks belong, and keeping the client bundle small. Azki, SnappShop and Hamrah Mechanic ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q8 · hard · Time-based vs on-demand revalidation? #level/senior

> [!success]- Answer
> **Short answer:** Time-based (`revalidate: 60`) regenerates cached data or pages at most once per interval, using stale-while-revalidate: the first request after expiry still gets the old version and triggers a background refresh. On-demand calls `revalidateTag('products')` or `revalidatePath('/products/1')` from a webhook, Server Action or route handler, so content updates right after it changes.
>
> **Why:** Time-based is simple but always either too stale or too frequent. On-demand is precise but needs a trigger for every change.
>
> ```ts
> // tag the data when you fetch it
> await fetch(`${API}/products/${id}`, { next: { tags: ['products', `product:${id}`] } })
>
> // after an admin edits a product (Server Action)
> 'use server'
> import { revalidateTag } from 'next/cache'
> export async function updateProduct(id: string, data: FormData) {
>   await api.products.update(id, data)
>   revalidateTag(`product:${id}`)   // just this product
>   revalidateTag('products')        // and the listings that include it
> }
> ```
>
> A good answer combines both: tags for precise updates, plus a long time-based fallback in case a webhook is missed. Recent versions also added `updateTag` / read-your-own-writes helpers and a profile argument to `revalidateTag`; check the version. With several self-hosted instances, the cache must be shared (custom cache handler) or each instance revalidates separately.
>
> **Example:**
>
> Real bug during a sale: the admin cuts the A55 price, the product page updates, the category listing doesn't.
>
> ```ts
> // product page: tagged, so revalidateTag works
> fetch(`${API}/products/a55`, { next: { revalidate: 3600, tags: ['product:a55'] } })
>
> // ❌ category listing: no tag, only the 1-hour timer
> fetch(`${API}/categories/phones/products`, { next: { revalidate: 3600 } })
>
> // admin action at 10:00 → revalidateTag('product:a55')
> // 10:00:05  /products/a55       → 17,900,000 ✅ new price
> // 10:00:05  /categories/phones  → 18,900,000 ❌ old price until ~11:00
>
> // ✅ tag the listing with what it contains
> fetch(`${API}/categories/phones/products`, {
>   next: { revalidate: 3600, tags: ['products', 'category:phones'] },
> })
> // admin action → revalidateTag('product:a55'); revalidateTag('category:phones')
> ```
>
> Expected after the fix: both pages show the new price on the next request after the admin saves. The 1-hour `revalidate` stays as a safety net in case a webhook is missed.
>
> **Common wrong answer:** Setting `revalidate: 1` everywhere. That's SSR with extra steps.
>
> **Follow-ups:** "Price changes every minute but the description rarely does?" → Cache the page, stream or client-fetch the price separately.
>
> **Learn it:** [[Caching TTL and Invalidation]]

### Q9 · hard · How does streaming work, and what does it buy you? #level/senior

> [!success]- Answer
> **Short answer:** With `loading.tsx` or `<Suspense>` boundaries, the server sends the layout and fast parts of the page immediately, then streams each slow section's HTML into the same response as its data resolves. You get a faster TTFB and first paint, and the page isn't held hostage by its slowest query.
>
> **Why:** Without streaming, SSR waits for *all* data before sending any HTML.
>
> ```tsx
> // app/products/[slug]/page.tsx
> import { Suspense } from 'react'
>
> export default async function Page({ params }) {
>   const { slug } = await params
>   const product = await getProduct(slug)            // fast, needed for LCP
>   return (
>     <>
>       <ProductHero product={product} />
>       <Suspense fallback={<ReviewsSkeleton />}>
>         <Reviews slug={slug} />                      {/* slow: streams later */}
>       </Suspense>
>       <Suspense fallback={<RecsSkeleton />}>
>         <Recommendations slug={slug} />              {/* personalised: streams later */}
>       </Suspense>
>     </>
>   )
> }
> ```
>
> Design boundaries around *what the user needs first*: keep the LCP element outside Suspense, make skeletons the same size as the real content (no CLS), and don't put a boundary around every tiny piece (too many spinners). Partial Prerendering (PPR) takes this further: a static shell served from the CDN with dynamic holes streamed in; in Next 16 this comes through Cache Components.
>
> **Example:**
>
> Order-tracking page where the courier-location API takes about 2 seconds.
>
> ```tsx
> // ❌ everything awaited at the top: nothing is sent until the slowest call finishes
> const [order, courier] = await Promise.all([getOrder(id), getCourierLocation(id)])
> // TTFB ≈ 2.1 s, blank screen until then
>
> // ✅ app/orders/[id]/page.tsx
> export default async function Page({ params }: { params: Promise<{ id: string }> }) {
>   const { id } = await params
>   const order = await getOrder(id)                     // ~80 ms
>   return (
>     <>
>       <OrderHeader order={order} />                     {/* LCP: outside Suspense */}
>       <Suspense fallback={<MapSkeleton height={320} />}>
>         <CourierMap orderId={id} />                     {/* awaits the 2 s API inside */}
>       </Suspense>
>     </>
>   )
> }
> ```
>
> Expected timeline: the header and items appear at about 100 ms; the map replaces its same-sized skeleton at about 2.1 s, so there's no layout shift. Behind Nginx you need `proxy_buffering off` (or `X-Accel-Buffering: no`), or the proxy holds the stream until it ends.
>
> **Common wrong answer:** "Streaming means the page loads in chunks over WebSockets." It's one HTTP response sent progressively.
>
> **Learn it:** [[React Suspense and Error Boundaries]]

### Q10 · hard · Where should you check auth in a Next.js app? #level/senior

> [!success]- Answer
> **Short answer:** Use middleware/proxy only for an *optimistic* check (is there a session cookie? redirect to login). Do the *real* check next to the data: in the Server Component, Server Action or route handler that reads or writes it, through a shared data-access layer. Keep sessions in `httpOnly`, `Secure`, `SameSite` cookies, and never treat hiding UI as authorization.
>
> **Why:** Middleware can be skipped by routing quirks and only sees the request, not the resource. Server Actions are public HTTP endpoints, so each one must verify the user itself.
>
> ```ts
> // lib/dal.ts — data access layer
> import 'server-only'
> import { cache } from 'react'
> import { cookies } from 'next/headers'
>
> export const getSession = cache(async () => {
>   const token = (await cookies()).get('session')?.value
>   return token ? verifySession(token) : null      // verify signature / look up session
> })
>
> export async function getOrder(id: string) {
>   const s = await getSession()
>   if (!s) throw new Error('Unauthenticated')
>   const order = await db.order.find(id)
>   if (order.userId !== s.userId) throw new Error('Forbidden')  // authorization, not just authn
>   return order
> }
> ```
>
> Return DTOs, not raw DB rows, so secrets never reach client components. Mention CSRF: Server Actions only accept POST and Next checks the Origin header, but custom route handlers need their own protection.
>
> **Example:**
>
> A real IDOR bug: the Cancel button is only shown to the order's owner, but the Server Action trusts its input.
>
> ```ts
> // ❌ app/orders/actions.ts
> 'use server'
> export async function cancelOrder(orderId: string) {
>   await db.order.update({ where: { id: orderId }, data: { status: 'CANCELLED' } })
> }
> // Attacker: copy the action POST from DevTools, replay it with orderId = 'ord_1002'
> // → someone else's order is cancelled. Hiding the button protected nothing.
>
> // ✅ authenticate AND authorize inside the action
> export async function cancelOrder(orderId: string) {
>   const user = await getUser()                          // DAL: verifies the session cookie
>   const { count } = await db.order.updateMany({
>     where: { id: orderId, userId: user.id, status: 'PENDING' },   // ownership in the query
>     data: { status: 'CANCELLED' },
>   })
>   if (count === 0) throw new Error('Order not found')   // same answer for "not yours"
> }
> ```
>
> Expected: replaying the request with another user's order ID changes nothing and returns the same "not found" error, so the attacker can't even learn whether that order exists.
>
> **Common wrong answer:** "Middleware protects the routes, so we're done."
>
> **Learn it:** [[Auth Concepts Sessions and Cookies]] · [[Auth Concepts Token Storage and XSS]]

### Q11 · hard · How do you shrink the client JS bundle? #level/senior

> [!success]- Answer
> **Short answer:** Keep components on the server, push `'use client'` to the leaves, `next/dynamic` heavy widgets (maps, editors, charts), check `@next/bundle-analyzer`, avoid importing barrel files into client code, replace heavy libraries, and load third-party scripts with `next/script` `strategy="lazyOnload"` or move them off the main thread.
>
> **Why:** On low-end Android phones, JS parse and execution cost dominates INP and time to interactive.
>
> ```tsx
> import dynamic from 'next/dynamic'
>
> // only loads when rendered, never on the server
> const CourierMap = dynamic(() => import('./courier-map'), {
>   ssr: false,
>   loading: () => <div style={{ height: 320 }} />,   // reserve space
> })
>
> // tree-shake: import the function, not the whole library
> import { format } from 'date-fns/format'   // not: import * as dfns from 'date-fns'
> ```
>
> Checklist: run the analyzer and look for duplicates (two versions of one lib), moment/lodash-style full imports, icon libraries imported whole, polyfills you don't need, and big JSON or translations shipped to the client. Set `optimizePackageImports` for libraries with big barrels. Measure with field INP, not just bundle size.
>
> **Example:**
>
> Real case from a Persian shop: the order history page ships a date library only to show Jalali dates.
>
> ```tsx
> // ❌ 'use client' OrderCard
> import moment from 'moment-jalaali'                 // pulls in all of moment: tens of KB gzipped
> moment(order.createdAt).format('jYYYY/jMM/jDD')     // "1405/09/15"
>
> // ✅ built into the browser and Node: 0 KB shipped
> new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' })
>   .format(new Date(order.createdAt))                // "۱۵ آذر ۱۴۰۵"
>
> // ✅ even better: format on the server and keep OrderCard a Server Component
> ```
>
> ```text
> next build, /account/orders   First Load JS
> before: 214 kB   (moment-jalaali + a client-only OrderCard)
> after:  131 kB
> ```
>
> Check the result with `@next/bundle-analyzer`. The numbers above are illustrative; the point is to find the biggest block in the analyzer and ask whether the browser needs it at all.
>
> **Common wrong answer:** "Turn on minification." It's already on; the problem is *what* you ship.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Next.js Basics]] · [[Front-end Interview - Next.js Intermediate]] · [[Front-end Interview - Next.js Expert]]

> [!lesson-nav] Front-end Interview · 23 of 63
> [[Front-end Interview - Next.js Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Next.js Expert|Next → Next.js Expert]]
