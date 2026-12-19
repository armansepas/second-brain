---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Web Platform IndexedDB]]", "[[System Design Idempotency and Rate Limiting]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, pwa]
---

# Front-end Interview - PWA Senior

> [!abstract] What this covers
> Shipping updates safely, handling offline actions, and the iOS limits you'll hit. SnappBox, SnappShop and Hamrah Mechanic ("PWAs that work reliably across desktop and mobile devices") — see [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified. iOS PWA support changes with each iOS release; check the current state.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q6 · hard · How do you ship updates without breaking users? #level/senior

> [!success]- Answer
> **Short answer:** Detect the new worker waiting, show a "New version available, reload" prompt, and when the user accepts, tell the worker to `skipWaiting()` and reload the page once on `controllerchange`. Version caches and clean old ones on activate, and keep the API backward-compatible with the previous app shell, because some users run the old version for days.
>
> **Why:** Silent `skipWaiting` can mix an old page's JS with new lazy chunks (404s or mismatched code). Never updating leaves users on stale versions.
>
> ```ts
> // page
> const reg = await navigator.serviceWorker.register('/sw.js')
>
> function promptUpdate(worker: ServiceWorker) {
>   showToast('New version available', {
>     action: 'Reload',
>     onAction: () => worker.postMessage({ type: 'SKIP_WAITING' }),
>   })
> }
>
> if (reg.waiting) promptUpdate(reg.waiting)
> reg.addEventListener('updatefound', () => {
>   const w = reg.installing!
>   w.addEventListener('statechange', () => {
>     if (w.state === 'installed' && navigator.serviceWorker.controller) promptUpdate(w)
>   })
> })
>
> let reloaded = false
> navigator.serviceWorker.addEventListener('controllerchange', () => {
>   if (!reloaded) { reloaded = true; location.reload() }
> })
>
> // sw.js
> self.addEventListener('message', (e) => {
>   if (e.data?.type === 'SKIP_WAITING') self.skipWaiting()
> })
> ```
>
> Extras: call `reg.update()` periodically for long-lived sessions (courier apps stay open all day); for critical fixes, the server can return a minimum supported version and force the update; keep a kill switch (a no-op `sw.js` that unregisters itself) in case a bad worker ships.
>
> **Example:**
>
> Real version-skew bug: a user on yesterday's app shell taps Checkout after today's deploy.
>
> ```text
> TypeError: Failed to fetch dynamically imported module: https://shop.ir/assets/Checkout-91ab.js
> → old shell asks for yesterday's chunk; the new deploy deleted it → 404 → blank checkout
> ```
>
> ```ts
> // ✅ 1. keep the previous release's /assets for a few days (deploy step)
> // ✅ 2. recover once instead of showing a blank page (Vite fires this event)
> window.addEventListener('vite:preloadError', (event) => {
>   event.preventDefault()
>   if (!sessionStorage.getItem('reloaded-for-update')) {
>     sessionStorage.setItem('reloaded-for-update', '1')
>     location.reload()                        // loads the new shell + new chunks
>   }
> })
> // ✅ 3. API stays backward compatible: v2 still accepts the old `address` string
> //       while the new app sends `address: { street, plate, unit }`
> ```
>
> Expected: users never see a blank screen. At worst they get one automatic reload, and the `sessionStorage` flag stops a reload loop if the chunk is really missing.
>
> **Common wrong answer:** "Just bump the cache name." Old tabs still run old code.
>
> **Learn it:** _No vault lesson yet._

### Q7 · hard · How do you handle actions taken while offline? #level/senior

> [!success]- Answer
> **Short answer:** Write each mutation to an outbox in IndexedDB with a client-generated idempotency key, update the UI optimistically with a "pending" state, and replay the outbox when connectivity returns: with Background Sync where supported (Chromium), otherwise on the `online` event, app start and a timer. The server must treat the idempotency key as "already done" so retries never double-apply.
>
> **Why:** Mobile networks drop requests mid-flight; without idempotency, a retry can create two orders or two status changes.
>
> ```ts
> // page: queue the action
> import { openDB } from 'idb'
> const db = await openDB('outbox', 1, { upgrade: d => d.createObjectStore('ops', { keyPath: 'id' }) })
>
> async function markDelivered(orderId: string) {
>   const op = { id: crypto.randomUUID(), type: 'deliver', orderId, at: Date.now() }
>   await db.put('ops', op)
>   setLocalStatus(orderId, 'delivered-pending')
>   const reg = await navigator.serviceWorker.ready
>   if ('sync' in reg) await (reg as any).sync.register('flush-outbox')
>   else flushOutbox()
> }
>
> async function flushOutbox() {
>   for (const op of await db.getAll('ops')) {
>     const res = await fetch(`/api/orders/${op.orderId}/deliver`, {
>       method: 'POST',
>       headers: { 'Idempotency-Key': op.id, 'Content-Type': 'application/json' },
>       body: JSON.stringify({ at: op.at }),
>     }).catch(() => null)
>     if (res?.ok || res?.status === 409) await db.delete('ops', op.id)  // done or already applied
>     else break                                                          // retry later, keep order
>   }
> }
> window.addEventListener('online', flushOutbox)
> ```
>
> Decide conflict rules (server wins, last write wins, or version checks), keep operations ordered per entity, show sync status in the UI, and cap retries with backoff.
>
> **Example:**
>
> The server half that makes retries safe. A courier in an elevator taps "Delivered": the request reaches the server, but the response is lost.
>
> ```ts
> // POST /api/orders/:id/deliver   (Express-style)
> app.post('/api/orders/:id/deliver', async (req, res) => {
>   const key = req.get('Idempotency-Key')
>   if (!key) return res.status(400).json({ error: 'Idempotency-Key required' })
>
>   const saved = await redis.get(`idem:${key}`)
>   if (saved && saved !== 'pending') return res.status(200).json(JSON.parse(saved)) // replay
>   const locked = await redis.set(`idem:${key}`, 'pending', 'EX', 60, 'NX')       // first one wins
>   if (!locked) return res.set('Retry-After', '5').status(503).json({ error: 'in progress' }) // not 409: the client drops ops on 409
>
>   const result = await orders.markDelivered(req.params.id, req.body.at)
>   await redis.set(`idem:${key}`, JSON.stringify(result), 'EX', 86400)
>   res.json(result)
> })
> ```
>
> ```text
> 10:42:00  POST deliver (key 7f3c…) → server writes DELIVERED → response lost in the elevator
> 10:43:10  outbox retries same key  → 200, same body, no second write
> DB: one "delivered" event; customer gets one SMS, not two
> ```
>
> **Learn it:** [[Web Platform IndexedDB]] · [[System Design Idempotency and Rate Limiting]]

### Q8 · hard · What are the iOS PWA limitations? #level/senior

> [!success]- Answer
> **Short answer:** On iOS every browser uses WebKit, so Safari's rules apply. Web Push works only for PWAs added to the home screen (since iOS 16.4) and needs a user gesture to request permission; there's no `beforeinstallprompt` (users install via Share → Add to Home Screen); no Background Sync or Periodic Sync; storage can be evicted after a period of no use unless the app is installed; and some APIs and manifest fields lag behind Chromium.
>
> **Why:** These shape product decisions: you can't rely on background features for anything critical on iPhone.
>
> What to do:
> - **Install:** detect iOS Safari not in standalone mode (`navigator.standalone` / `matchMedia('(display-mode: standalone)')`) and show your own short "Add to Home Screen" instructions.
> - **Sync:** replay the outbox on app start, on `online` and on `visibilitychange`, not only via Background Sync.
> - **Push:** ask for permission after a clear user action, and fall back to SMS/in-app for critical alerts.
> - **Storage:** call `navigator.storage.persist()`, keep the server as the source of truth, and handle an empty cache gracefully.
> - **Test** on real iPhones; the iOS simulator and desktop Safari behave differently.
>
> Also note: rules for EU users changed in 2024 under the DMA (Apple briefly planned to remove home-screen web apps, then reversed it); check current status if the product serves those markets.
>
> **Example:**
>
> Real bug: the courier app asked for notification permission on page load. On iPhone nothing happened.
>
> ```ts
> // ❌ on load: iOS ignores it (no user gesture) and Safari tabs can't get Web Push at all
> Notification.requestPermission()
>
> // ✅ inside a tap, and only when installed to the home screen
> enableAlertsBtn.addEventListener('click', async () => {
>   const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone
>   if (!standalone) return showAddToHomeScreenSheet()     // "Share → Add to Home Screen"
>   if (await Notification.requestPermission() !== 'granted') return
>   const reg = await navigator.serviceWorker.ready
>   const sub = await reg.pushManager.subscribe({
>     userVisibleOnly: true,
>     applicationServerKey: VAPID_PUBLIC_KEY,             // your VAPID key as a Uint8Array
>   })
>   await fetch('/api/push/subscribe', { method: 'POST', body: JSON.stringify(sub),
>     headers: { 'Content-Type': 'application/json' } })
> })
> ```
>
> Expected: in a Safari tab the courier sees install instructions. In the installed app the system permission dialog appears, and the subscription is saved on the server. Critical alerts (a new order assigned) still need an SMS fallback.
>
> **Common wrong answer:** "PWAs don't work on iOS at all."
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - PWA Basics]] · [[Front-end Interview - PWA Intermediate]] · [[Front-end Interview - PWA Expert]]

> [!lesson-nav] Front-end Interview · 31 of 63
> [[Front-end Interview - PWA Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - PWA Expert|Next → PWA Expert]]
