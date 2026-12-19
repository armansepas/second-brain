---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Web Platform IndexedDB]]", "[[Web Platform Web Storage]]", "[[System Design Idempotency and Rate Limiting]]", "[[System Design Consistency and CAP]]"]
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, pwa]
---

# Front-end Interview - PWA Expert

> [!abstract] What this covers
> A full offline-first design (very close to SnappBox's delivery and courier domain) and storage quotas. SnappBox, SnappShop and Hamrah Mechanic ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q9 · expert · Design an offline-first delivery app for couriers on flaky networks. #level/senior

> [!success]- Answer
> **Short answer:** Precache the app shell so it always opens. Store the courier's assigned orders in IndexedDB (synced from the server). Write every status change to an outbox with idempotency keys and sync it with backoff. Batch location pings. Resolve conflicts on the server using entity versions. Show sync status clearly so the courier always knows what has reached the server.
>
> **Why:** A courier in a basement or elevator must still be able to mark a parcel "picked up" and see the next address.
>
> Design, layer by layer:
>
> | Layer | Choice |
> |---|---|
> | Shell | precached HTML/JS/CSS/icons (cache-first, versioned); navigation falls back to the cached shell |
> | Read data | `orders` store in IndexedDB; on open, show local data immediately, then refresh from the API (network-first with timeout) |
> | Writes | outbox: `{ id: uuid, orderId, type, payload, baseVersion, createdAt }`; optimistic UI with a "pending" badge |
> | Sync | flush on `online`, app start, `visibilitychange`, Background Sync where available; exponential backoff + jitter; preserve order per order |
> | Server | `Idempotency-Key` makes retries safe; `baseVersion` check returns 409 on conflict with the current state |
> | Conflicts | rules per field: e.g. "delivered" beats "out for delivery"; cancellation by ops wins and is shown to the courier |
> | Location | sample every N seconds or N meters, buffer locally, send in batches; drop stale points if the buffer is huge |
> | Media | proof-of-delivery photos compressed on device, uploaded in the background with resumable retries |
> | UX | global sync indicator, per-item pending/failed state, "last synced at" time, manual retry |
> | Ops | log sync failures with app version; a minimum-version check to force updates |
>
> Mention security too: the device can be lost, so keep tokens short-lived, encrypt sensitive data at rest where possible, and clear local data on logout.
>
> **Example:**
>
> A real conflict, end to end: the courier marks an order delivered while offline, but support cancelled it two minutes earlier.
>
> ```http
> POST /api/orders/ord_881/status
> Idempotency-Key: 7f3c9a1e-…
> Content-Type: application/json
>
> { "status": "DELIVERED", "baseVersion": 4, "at": "2026-12-06T10:42:00Z" }
>
> HTTP/1.1 409 Conflict
> { "code": "VERSION_CONFLICT",
>   "current": { "status": "CANCELLED", "version": 5, "by": "support", "at": "2026-12-06T10:40:12Z" } }
> ```
>
> ```ts
> // outbox handler on 409: server wins, the courier is told what to do
> if (res.status === 409) {
>   const { current } = await res.json()
>   await db.put('orders', { ...local, ...current })        // adopt server state
>   await db.delete('outbox', op.id)                        // don't retry forever
>   notify(`Order #881 was cancelled by support at 10:40. Return the parcel to the hub.`)
> }
> ```
>
> Expected: the order card turns red with that message, the outbox moves on to the next item, and nothing is silently overwritten on either side.
>
> **Common wrong answer:** "Cache the API responses in the service worker and we're offline-ready." Reads work, but writes are lost.
>
> **Learn it:** [[Web Platform IndexedDB]] · [[System Design Idempotency and Rate Limiting]] · [[System Design Consistency and CAP]]

### Q10 · expert · How do you avoid storage quota problems? #level/senior

> [!success]- Answer
> **Short answer:** Measure with `navigator.storage.estimate()`, cap every runtime cache (max entries and max age), request persistent storage with `navigator.storage.persist()` for critical data, and handle `QuotaExceededError` by evicting low-value caches first. Remember that storage is "best effort" by default: the browser may clear an origin's data under storage pressure.
>
> **Why:**
>
> ```ts
> const { usage, quota } = await navigator.storage.estimate()
> console.log(`Using ${(usage! / 1e6).toFixed(1)} MB of ${(quota! / 1e6).toFixed(0)} MB`)
>
> // ask to make storage persistent (granted automatically in some browsers for installed apps)
> const persisted = await navigator.storage.persisted() || await navigator.storage.persist()
>
> async function safePut(cacheName: string, req: Request, res: Response) {
>   try {
>     const c = await caches.open(cacheName)
>     await c.put(req, res)
>   } catch (e) {
>     if ((e as DOMException).name === 'QuotaExceededError') {
>       await caches.delete('img-cache')              // drop the least important cache
>     } else throw e
>   }
> }
> ```
>
> Rules of thumb: quotas differ by browser and by free disk space, so never hard-code a number; opaque (no-CORS) responses can count much more than their real size in some browsers, so avoid caching them; prioritize what to keep (outbox > assigned orders > catalog > images); and treat everything local as a cache that can disappear, with the server as the source of truth.
>
> **Example:**
>
> Real case: proof-of-delivery photos fill up storage on couriers' phones.
>
> ```ts
> // 1. shrink before storing: a 4 MB camera JPEG becomes ~250 KB
> async function compress(file: File): Promise<Blob> {
>   const bmp = await createImageBitmap(file, { resizeWidth: 1280, resizeQuality: 'medium' })
>   const canvas = new OffscreenCanvas(bmp.width, bmp.height)
>   canvas.getContext('2d')!.drawImage(bmp, 0, 0)
>   return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.7 })  // Safari can't encode WebP
> }
>
> // 2. on quota errors, evict in priority order. Never touch the outbox.
> async function savePhoto(orderId: string, blob: Blob) {
>   const put = () => db.put('photos', { orderId, blob, synced: 0 })  // 0/1: booleans can't be index keys
>   try { await put() } catch (e) {
>     if ((e as DOMException).name !== 'QuotaExceededError') throw e
>     await caches.delete('img')                                          // re-downloadable
>     for (const p of await db.getAllFromIndex('photos', 'bySynced', 1)) // already uploaded
>       await db.delete('photos', p.orderId)
>     await put()                                                         // retry once
>   }
> }
> ```
>
> Expected: `navigator.storage.estimate()` might go from "610 MB of 640 MB" down to around 90 MB, and the unsent outbox and unsynced photos survive. Note that IndexedDB can't index boolean values, so store `synced` as 0/1.
>
> **Common wrong answer:** "`localStorage` has 5 MB, so we're fine." Service worker caches and IndexedDB have separate, much larger but evictable quotas, and `localStorage` isn't available in workers.
>
> **Learn it:** [[Web Platform IndexedDB]] · [[Web Platform Web Storage]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - PWA Basics]] · [[Front-end Interview - PWA Intermediate]] · [[Front-end Interview - PWA Senior]]

> [!lesson-nav] Front-end Interview · 32 of 63
> [[Front-end Interview - PWA Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Testing Basics|Next → Testing Basics]]
