---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Caching Patterns]]", "[[Caching TTL and Invalidation]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, pwa]
---

# Front-end Interview - PWA Intermediate

> [!abstract] What this covers
> The service worker lifecycle, caching strategies, and Workbox. SnappBox, SnappShop and Hamrah Mechanic ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q3 · medium · Explain the service worker lifecycle. #level/mid

> [!success]- Answer
> **Short answer:** Register → **install** (precache the app shell) → **waiting** (while pages controlled by the old worker are still open) → **activate** (delete old caches) → controls fetches for pages in its scope. A changed `sw.js` (byte-different) starts this again. `self.skipWaiting()` and `clients.claim()` skip the waiting step, but then old pages can end up running against new cached assets.
>
> **Why:** The waiting step exists so one tab never runs two versions of your app at once.
>
> ```js
> const VERSION = 'v42'
> const SHELL = `shell-${VERSION}`
>
> self.addEventListener('install', (event) => {
>   event.waitUntil(
>     caches.open(SHELL).then(c => c.addAll(['/', '/app.css', '/app.js', '/offline.html']))
>   )
>   // self.skipWaiting()   // only if old pages can safely use the new worker
> })
>
> self.addEventListener('activate', (event) => {
>   event.waitUntil((async () => {
>     const keys = await caches.keys()
>     await Promise.all(keys.filter(k => k.startsWith('shell-') && k !== SHELL).map(k => caches.delete(k)))
>     // await self.clients.claim() // take control of already-open pages now
>   })())
> })
> ```
>
> Notes: the browser checks for an updated `sw.js` on navigation (and at least every 24 hours), bypassing the HTTP cache for the script by default, but still serve `sw.js` with `no-cache`. A refresh doesn't activate a waiting worker if the same tab stays open; all controlled tabs must close (or you call `skipWaiting`).
>
> **Example:**
>
> Real support ticket: "We deployed at 10:00, but couriers still have the old app at 15:00."
>
> ```text
> 10:00  deploy v43 (sw.js changed, precache list changed)
> 10:05  courier's tab (open since 08:00) navigates → browser fetches /sw.js → v43 installs
>        DevTools → Application → Service Workers:  #43 "waiting to activate"
>        the page keeps running v42 code from the shell-v42 cache   ← by design
> 18:30  courier closes the app → reopens → v43 activates, shell-v42 deleted
> ```
>
> ```nginx
> # make sure the browser always sees the newest sw.js
> location = /sw.js {
>   add_header Cache-Control "no-cache";
> }
> ```
>
> Expected behavior, not a bug: the new worker waits until no tab uses the old one. If you need the update sooner, show a "reload to update" prompt (see the Senior question on shipping updates) instead of calling `skipWaiting()` silently.
>
> **Common wrong answer:** "Deploying a new `sw.js` updates users immediately."
>
> **Learn it:** _No vault lesson yet._

### Q4 · medium · Cache-first vs network-first vs stale-while-revalidate: when do you use each? #level/mid

> [!success]- Answer
> **Short answer:** **Cache-first** for versioned static assets and fonts (fast, they never change under the same URL). **Network-first** for HTML and API data that must be fresh, with the cache as an offline fallback (and a timeout so a slow network falls back quickly). **Stale-while-revalidate** for things that may be a little old (avatars, category lists, non-critical JSON): answer from cache instantly and update the cache in the background. Never cache personal or sensitive responses carelessly.
>
> **Why:**
>
> ```js
> // stale-while-revalidate, by hand
> async function staleWhileRevalidate(request) {
>   const cache = await caches.open('swr-v1')
>   const cached = await cache.match(request)
>   const network = fetch(request).then(res => {
>     if (res.ok) cache.put(request, res.clone())   // a Response body can be read once
>     return res
>   }).catch(() => cached)
>   return cached || network
> }
>
> // network-first with a timeout
> async function networkFirst(request, ms = 3000) {
>   const cache = await caches.open('pages-v1')
>   try {
>     const res = await Promise.race([
>       fetch(request),
>       new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
>     ])
>     cache.put(request, res.clone())
>     return res
>   } catch {
>     return (await cache.match(request)) || caches.match('/offline.html')
>   }
> }
> ```
>
> Others: *cache-only* (precached shell) and *network-only* (payments, auth, POST requests; the Cache API only stores GET). Decide per route, not one strategy for the whole app.
>
> **Example:**
>
> A real per-route plan for a shop or courier PWA:
>
> ```text
> Request                           Strategy                 Why
> /assets/*.[hash].js|css           cache-first              URL changes every build, never stale
> /fonts/vazirmatn-400.woff2        cache-first              never changes
> navigations (/, /orders/…)        network-first, 3 s       new deploys show up; offline → cached shell
> GET /api/orders/today             network-first, 3 s       must be fresh, but must work offline
> GET /api/categories               stale-while-revalidate   fine if an hour old, instant from cache
> /avatars/*                        stale-while-revalidate   cosmetic
> POST /api/*, /api/payment/*       network-only             Cache API stores GET only; payments must be live
> GET /api/me                       network-only             personal data, don't leave it in a shared cache
> ```
>
> Real bug this prevents: network-first *without* a timeout on "lie-fi" (one bar of signal) leaves the courier staring at a spinner for 30+ seconds before the cache fallback kicks in.
>
> **Common wrong answer:** Cache-first for `index.html`. Users never see the new deploy.
>
> **Learn it:** [[Caching Patterns]] · [[Caching TTL and Invalidation]]

### Q5 · medium · What does Workbox give you? #level/mid

> [!success]- Answer
> **Short answer:** Workbox is Google's library for service workers. It generates a precache manifest from your build output (with revision hashes), gives you routing plus ready-made strategies in a few lines, and adds plugins for cache expiration, background sync, broadcast updates and navigation preload. You stop hand-writing fetch handlers and cache cleanup.
>
> **Why:**
>
> ```js
> // sw.js (built with workbox-build, vite-plugin-pwa, or a Next.js PWA plugin)
> import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching'
> import { registerRoute, NavigationRoute } from 'workbox-routing'
> import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies'
> import { ExpirationPlugin } from 'workbox-expiration'
> import { BackgroundSyncPlugin } from 'workbox-background-sync'
>
> precacheAndRoute(self.__WB_MANIFEST)   // injected at build: [{ url, revision }]
> cleanupOutdatedCaches()
>
> registerRoute(({ request }) => request.destination === 'image',
>   new CacheFirst({ cacheName: 'img', plugins: [new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * 86400 })] }))
>
> registerRoute(({ url }) => url.pathname.startsWith('/api/catalog'),
>   new StaleWhileRevalidate({ cacheName: 'catalog' }))
>
> registerRoute(new NavigationRoute(new NetworkFirst({ cacheName: 'pages', networkTimeoutSeconds: 3 })))
>
> registerRoute(({ url }) => url.pathname === '/api/orders/status',
>   new NetworkFirst({ plugins: [new BackgroundSyncPlugin('status-queue', { maxRetentionTime: 24 * 60 })] }),
>   'POST')
> ```
>
> On the page side, `workbox-window` helps you detect a waiting worker and show an "update available" prompt. In Vite projects, `vite-plugin-pwa` wraps Workbox.
>
> **Example:**
>
> Real setup in a Vite + React app with `vite-plugin-pwa` (it wraps Workbox):
>
> ```ts
> // vite.config.ts
> import { VitePWA } from 'vite-plugin-pwa'
> export default defineConfig({
>   plugins: [react(), VitePWA({
>     strategies: 'injectManifest',          // we write src/sw.ts, Workbox injects the precache list
>     srcDir: 'src', filename: 'sw.ts',
>     registerType: 'prompt',                // let the user choose when to update
>     manifest: { name: 'Courier', short_name: 'Courier', theme_color: '#0f6b8f',
>                 icons: [{ src: '/icons/512.png', sizes: '512x512', type: 'image/png' }] },
>     injectManifest: { globPatterns: ['**/*.{js,css,html,woff2,svg,png}'] },
>   })],
> })
> ```
>
> ```tsx
> // UpdateToast.tsx
> import { useRegisterSW } from 'virtual:pwa-register/react'
> export function UpdateToast() {
>   const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()
>   return needRefresh ? <Toast action="Reload" onAction={() => updateServiceWorker(true)}>
>     New version available</Toast> : null
> }
> ```
>
> Expected: `vite build` prints something like `PWA mode injectManifest · precache 34 entries`, and after the next deploy the toast appears in open tabs.
>
> **Learn it:** [[Caching Patterns]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - PWA Basics]] · [[Front-end Interview - PWA Senior]] · [[Front-end Interview - PWA Expert]]

> [!lesson-nav] Front-end Interview · 30 of 63
> [[Front-end Interview - PWA Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - PWA Senior|Next → PWA Senior]]
