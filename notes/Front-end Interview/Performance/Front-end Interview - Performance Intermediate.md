---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[JavaScript Modules]]", "[[React Suspense and Error Boundaries]]", "[[Caching CDNs and Shared Caches]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, performance]
---

# Front-end Interview - Performance Intermediate

> [!abstract] What this covers
> The core techniques: optimizing the LCP image, understanding the critical rendering path, and code splitting. Every posting ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q3 · medium · How do you optimize the LCP image? #level/mid

> [!success]- Answer
> **Short answer:** Make it discoverable in the initial HTML (not injected by JS or a CSS background), don't lazy-load it, give it `fetchpriority="high"` (or preload it), serve a right-sized modern format (AVIF/WebP) with `srcset`/`sizes`, serve it from a CDN, and reserve its dimensions.
>
> **Why:** LCP time = TTFB + resource load delay + resource load time + render delay. Each fix targets one part.
>
> ```html
> <!-- hero image: eager, high priority, responsive -->
> <img
>   src="/hero-800.avif"
>   srcset="/hero-400.avif 400w, /hero-800.avif 800w, /hero-1600.avif 1600w"
>   sizes="(max-width: 600px) 100vw, 800px"
>   width="800" height="450"
>   fetchpriority="high"
>   alt="Courier delivering a parcel">
>
> <!-- if the image is only discovered late (CSS background, JS carousel) -->
> <link rel="preload" as="image" href="/hero-800.avif"
>       imagesrcset="/hero-400.avif 400w, /hero-800.avif 800w" imagesizes="100vw"
>       fetchpriority="high">
> ```
>
> In Next.js, `<Image priority>` does this. Also check: the server's TTFB (an LCP can't beat it), render-blocking CSS delaying paint, and web fonts if the LCP element is text (`font-display: swap` or `optional`). Use the DevTools Performance panel's LCP breakdown to see which phase is slow.
>
> **Example:**
>
> Real bug: the homepage hero is the first slide of a JS carousel, so the browser can't see the image until the carousel's JS runs.
>
> ```text
> before (DevTools → Performance → LCP breakdown)
>   TTFB 400 ms | load delay 1900 ms | load time 600 ms | render delay 300 ms  → LCP 3.2 s
>   load delay is huge: the <img> only exists after swiper.js downloads and runs
> ```
>
> ```tsx
> // ✅ render slide 1 as a real <img> in the server HTML; the carousel takes over later
> <div className="hero">
>   <img src="/banners/yalda-1280.avif"
>        srcSet="/banners/yalda-640.avif 640w, /banners/yalda-1280.avif 1280w"
>        sizes="100vw" width={1280} height={480}
>        fetchPriority="high" alt="Yalda sale: up to 30% off phones" />
>   <HeroCarousel slides={rest} />     {/* client, lazy, slides 2..n */}
> </div>
> ```
>
> Expected: load delay drops to about 100 ms and LCP to about 1.4 s, because the image request starts while the HTML is still parsing. (Timings illustrative.)
>
> **Common wrong answer:** Adding `loading="lazy"` to every image, including the hero. It delays the LCP.
>
> **Learn it:** [[Caching CDNs and Shared Caches]]

### Q4 · medium · Explain the critical rendering path. #level/mid

> [!success]- Answer
> **Short answer:** The browser parses HTML into the DOM and CSS into the CSSOM, combines them into the render tree, computes layout, paints, and composites layers. CSS blocks rendering (the page won't paint until stylesheets in `<head>` load), and classic scripts without `defer`/`async` block HTML parsing. Make the critical path short: small critical CSS, deferred JS, few round trips.
>
> **Why:**
>
> ```html
> <head>
>   <!-- render-blocking, keep it small; inline the critical part on landing pages -->
>   <link rel="stylesheet" href="/app.css">
>
>   <!-- early connection to the image/API origin -->
>   <link rel="preconnect" href="https://cdn.example.com">
>
>   <!-- defer: download in parallel, run after parsing, in order -->
>   <script src="/app.js" defer></script>
>
>   <!-- async: run as soon as it downloads, any order: good for independent analytics -->
>   <script src="/analytics.js" async></script>
>
>   <!-- modules are deferred by default -->
>   <script type="module" src="/main.js"></script>
> </head>
> ```
>
> After first render, the same pipeline runs on every change: style → layout → paint → composite. Changing `transform` or `opacity` can skip layout and paint (compositor only), which is why they're the cheap properties to animate. Reading layout (`offsetHeight`) right after writing styles forces a synchronous layout (layout thrashing).
>
> **Example:**
>
> Real case: a Persian site loads its font with `@import` inside its CSS, which builds a chain of round trips before the first paint.
>
> ```css
> /* ❌ app.css */
> @import url('https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700&display=swap');
> /* HTML → app.css → fonts.googleapis.com CSS → fonts.gstatic.com woff2
>    3 round trips (+2 new connections) before text can render in the right font */
> ```
>
> ```html
> <!-- ✅ self-host, preload the one weight used above the fold -->
> <link rel="preload" href="/fonts/vazirmatn-400.woff2" as="font" type="font/woff2" crossorigin>
> <style>
>   @font-face { font-family: Vazirmatn; src: url(/fonts/vazirmatn-400.woff2) format('woff2');
>                font-weight: 400; font-display: swap; }
>   body { font-family: Vazirmatn, Tahoma, sans-serif; }
> </style>
> ```
>
> Expected: in the Network panel's waterfall the font now starts in parallel with the CSS instead of after it, and first paint on a slow 4G profile moves several hundred ms earlier. `crossorigin` is required on font preloads even for same-origin files, or the font downloads twice.
>
> **Follow-ups:** "`defer` vs `async`?" → `defer` keeps order and waits for parsing; `async` runs whenever ready.
>
> **Learn it:** _No vault lesson yet._

### Q5 · medium · How do you approach code splitting? #level/mid

> [!success]- Answer
> **Short answer:** Split by route first (frameworks do this automatically), then split heavy, rarely used widgets with dynamic `import()` (rich-text editors, charts, maps, PDF viewers), and load third-party scripts late. Prefetch the next likely chunk on intent (hover, viewport) so splitting doesn't make navigation feel slow.
>
> **Why:** Users shouldn't download code for screens they never open.
>
> ```tsx
> import { lazy, Suspense, useState } from 'react'
>
> // a separate chunk, only fetched when rendered
> const ReportChart = lazy(() => import('./ReportChart'))
>
> export function Dashboard() {
>   const [show, setShow] = useState(false)
>   return (
>     <>
>       <button
>         onMouseEnter={() => import('./ReportChart')}   // prefetch on intent
>         onClick={() => setShow(true)}>
>         Show report
>       </button>
>       {show && (
>         <Suspense fallback={<div style={{ height: 300 }} />}>
>           <ReportChart />
>         </Suspense>
>       )}
>     </>
>   )
> }
> ```
>
> Don't over-split: dozens of tiny chunks cost requests and compression efficiency. Watch for shared dependencies being duplicated across chunks (the bundler's `splitChunks`/`manualChunks` settings), and for a chunk being imported eagerly somewhere else, which silently undoes the split.
>
> **Example:**
>
> Real result from splitting an admin panel built with Vite + React Router:
>
> ```tsx
> // router.tsx: heavy screens load only when visited
> const router = createBrowserRouter([
>   { path: '/orders', element: <OrdersPage /> },
>   { path: '/products/:id/edit', lazy: () => import('./pages/ProductEditor') },  // rich-text editor
>   { path: '/reports', lazy: () => import('./pages/Reports') },                  // chart library
> ])
> // ProductEditor.tsx / Reports.tsx export `Component` (React Router's lazy-route convention)
> ```
>
> ```text
> vite build, before                                         after
> dist/assets/index-a1b2.js   812 kB │ gzip: 248 kB         index-c3d4.js          296 kB │ gzip:  92 kB
>                                                            ProductEditor-e5f6.js  401 kB │ gzip: 121 kB
>                                                            Reports-g7h8.js        115 kB │ gzip:  35 kB
> ```
>
> Bug to watch for: `Header.tsx` still had `import { RichEditor } from '@/components'`, and that one eager import pulled the editor back into `index`. Search for static imports of anything you split. (Sizes illustrative.)
>
> **Learn it:** [[JavaScript Modules]] · [[React Suspense and Error Boundaries]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Performance Basics]] · [[Front-end Interview - Performance Senior]] · [[Front-end Interview - Performance Expert]]

> [!lesson-nav] Front-end Interview · 26 of 63
> [[Front-end Interview - Performance Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Performance Senior|Next → Performance Senior]]
