---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Networking TLS and Certificates]]"]
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior]
aliases: []
tags: [interview, front-end-interview, pwa]
---

# Front-end Interview - PWA Basics

> [!abstract] What this covers
> What a Progressive Web App is and what a service worker can do. SnappBox, SnappShop and Hamrah Mechanic all name PWAs, and Hamrah Mechanic asks for "service workers, caching, and offline behavior" ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q1 · easy · What makes a web app a PWA?

> [!success]- Answer
> **Short answer:** Three pieces: it's served over HTTPS, it has a web app manifest (name, icons, `start_url`, `display`, colors), and it registers a service worker that controls caching and offline behavior. With those, browsers can offer to install it to the home screen and launch it in its own window.
>
> **Why:**
>
> ```json
> // /manifest.webmanifest, linked with <link rel="manifest" href="/manifest.webmanifest">
> {
>   "name": "Courier App",
>   "short_name": "Courier",
>   "start_url": "/?source=pwa",
>   "scope": "/",
>   "display": "standalone",
>   "dir": "rtl",
>   "lang": "fa",
>   "background_color": "#ffffff",
>   "theme_color": "#0f6b8f",
>   "icons": [
>     { "src": "/icons/192.png", "sizes": "192x192", "type": "image/png" },
>     { "src": "/icons/512.png", "sizes": "512x512", "type": "image/png" },
>     { "src": "/icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
>   ]
> }
> ```
>
> ```ts
> if ('serviceWorker' in navigator) {
>   window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
> }
> ```
>
> "Progressive" means it works as a normal website everywhere and adds features where the browser supports them. `localhost` counts as secure for development. Chromium fires `beforeinstallprompt` so you can show your own install button; iOS has no such event (users install via Share → Add to Home Screen).
>
> **Example:**
>
> Real install flow for the courier app: your own Install button in Chromium, instructions on iOS.
>
> ```ts
> let deferredPrompt: any = null
>
> window.addEventListener('beforeinstallprompt', (e) => {   // Chromium only
>   e.preventDefault()                // stop the mini-infobar; we show our own button
>   deferredPrompt = e
>   installBtn.hidden = false
> })
>
> installBtn.addEventListener('click', async () => {
>   deferredPrompt.prompt()
>   const { outcome } = await deferredPrompt.userChoice    // 'accepted' | 'dismissed'
>   track('pwa_install_prompt', { outcome })
>   deferredPrompt = null
>   installBtn.hidden = true
> })
>
> window.addEventListener('appinstalled', () => track('pwa_installed'))
> ```
>
> Expected: on Android Chrome the button appears once the install criteria are met, and tapping it opens the system dialog. On iPhone the event never fires, so show the "Share → Add to Home Screen" hint instead.
>
> **Common wrong answer:** "A PWA is a React Native app" or "a PWA needs an app store."
>
> **Learn it:** [[Networking TLS and Certificates]]

### Q2 · easy · What can a service worker do, and what can't it?

> [!success]- Answer
> **Short answer:** A service worker is a JS worker that sits between your pages and the network for its scope. It can intercept `fetch` requests and answer from a cache, precache files, receive push messages, and run background sync. It can't touch the DOM, can't use synchronous APIs like `localStorage`, only works over HTTPS, and the browser stops it when idle, so it can't keep state in memory.
>
> **Why:**
>
> ```js
> // sw.js — minimal offline fallback
> const CACHE = 'shell-v1'
>
> self.addEventListener('install', (e) => {
>   e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/offline.html', '/icons/192.png'])))
> })
>
> self.addEventListener('fetch', (e) => {
>   if (e.request.mode === 'navigate') {
>     e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html')))
>   }
> })
> ```
>
> Communication with pages goes through `postMessage` (or `BroadcastChannel`). Storage available inside it: Cache Storage and IndexedDB. Its *scope* defaults to the folder it's served from, so serve `sw.js` from the root to control the whole site.
>
> **Example:**
>
> Two real bugs from teams adding their first service worker:
>
> ```js
> // ❌ 1. scope: the worker file lives under /static/
> navigator.serviceWorker.register('/static/js/sw.js')
> // scope = /static/js/ → /orders and / are NOT controlled; the offline page never shows
> // ✅ serve it from the root (or send the header  Service-Worker-Allowed: /)
> navigator.serviceWorker.register('/sw.js')
>
> // ❌ 2. keeping state in the worker's memory
> let authToken                                   // set via postMessage on login
> self.addEventListener('fetch', e => { /* adds authToken to API calls */ })
> // works for a minute, then the browser stops the idle worker → authToken is undefined
> // ✅ store what must survive in IndexedDB (or let the page send credentials itself)
> ```
>
> Check with DevTools → Application → Service Workers: it shows the real scope and whether the worker is running or stopped.
>
> **Common wrong answer:** "A service worker runs all the time in the background." It runs only when there are events to handle.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - PWA Intermediate]] · [[Front-end Interview - PWA Senior]] · [[Front-end Interview - PWA Expert]]

> [!lesson-nav] Front-end Interview · 29 of 63
> [[Front-end Interview - Performance Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - PWA Intermediate|Next → PWA Intermediate]]
