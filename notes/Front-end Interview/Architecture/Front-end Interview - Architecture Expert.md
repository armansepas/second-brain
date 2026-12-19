---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[System Design Interview Playbook]]", "[[System Design Caching and CDNs]]"]
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, architecture]
---

# Front-end Interview - Architecture Expert

> [!abstract] What this covers
> Frontend system design and large migrations. The listing-page exercise fits SnappShop and Azki. The Angular→React migration is named in the SnappBox posting ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q8 · expert · Frontend system design: an e-commerce product listing page. How do you structure your answer? #level/senior

> [!success]- Answer
> **Short answer:** Use a framework so you cover everything in about 40 minutes. **RADIO** works well: **R**equirements, **A**rchitecture, **D**ata model and API, **I**nterface (components), **O**ptimizations. Spend most of the time where the interviewer pushes.
>
> **Why, walked through:**
> 1. **Requirements:** functional (browse by category, filters and facets, sort, infinite scroll or pages, add to cart, search) and non-functional (mobile-first, SEO, LCP < 2.5 s on mid-range Android, RTL/Persian, a11y, millions of products). Ask which ones matter most.
> 2. **Architecture:** Next.js SSR/ISR for crawlable category pages, cached at the CDN. Client islands for filters and cart. The BFF/route handlers aggregate backend calls.
> 3. **Data model and API:** `Product {id, title, price, images[], inStock}`, `GET /products?category=…&filters=…&cursor=…` with **cursor pagination** (stable under inserts) and facet counts in the response. Filters live **in the URL** (shareable, back button works, SSR-friendly).
> 4. **Interface:** `ListingPage → FilterPanel | SortBar | ProductGrid → ProductCard`, with a cart store (Zustand), server state in React Query, and skeletons sized like the real cards.
> 5. **Optimizations:**
>    - LCP: SSR the first row, priority on the first image, AVIF with `srcset`.
>    - Large lists: virtualization.
>    - Faster navigation: prefetch the next page and product pages on hover.
>    - Filters: debounce changes and cancel stale requests.
>    - CLS: `aspect-ratio` on images.
>    - A11y: grid semantics, and announcing result counts with `aria-live`.
>    - Errors: per-section error boundaries.
>    - Monitoring: RUM for Web Vitals.
>
> **Example: the API contract and URL state you'd sketch on the whiteboard**
>
> ```ts
> // GET /api/products?category=tires&brand=michelin,pirelli&sort=price_asc&cursor=eyJpZCI6MTIzfQ&limit=24
> {
>   "items": [{ "id": "p_901", "title": "Michelin Primacy 4 205/55R16",
>               "price": 48500000, "currency": "IRR", "inStock": true,
>               "image": { "src": "https://img.example.ir/p_901.avif", "w": 600, "h": 600 } }],
>   "nextCursor": "eyJpZCI6MTQ3fQ",          // null on the last page
>   "facets": { "brand": [{ "value": "michelin", "count": 128 }, { "value": "pirelli", "count": 96 }] },
>   "total": 1240
> }
>
> // Filters live in the URL: shareable, back button works, SSR reads the same params
> function useFilters() {
>   const params = useSearchParams(), router = useRouter(), pathname = usePathname();
>   const set = (key: string, value: string | null) => {
>     const next = new URLSearchParams(params);
>     value ? next.set(key, value) : next.delete(key);
>     next.delete("cursor");                 // new filter → start from page 1
>     router.replace(`${pathname}?${next}`, { scroll: false });
>   };
>   return { brand: params.get("brand")?.split(",") ?? [], sort: params.get("sort") ?? "relevance", set };
> }
> ```
>
> Drawing the JSON response shows you thought about the image size (to avoid CLS), facet counts and cursor pagination. The hook shows the URL is the single source of truth for filters.
>
> **Common wrong answer:** Jumping straight into components without asking questions, or designing only the backend.
>
> **Follow-ups:** "Infinite scroll or pagination?" → Pagination is better for SEO and returning to a spot. Infinite scroll suits discovery but needs scroll restoration and a reachable footer. A hybrid "Load more" with URL cursors is a good middle ground.
>
> **Learn it:** [[System Design Interview Playbook]] · [[System Design Caching and CDNs]]

### Q9 · expert · How do you migrate a big Angular app to React without a freeze? #level/senior

> [!success]- Answer
> **Short answer:** Use the **strangler fig** pattern. Build new features in React, wrap and replace existing screens one at a time, and keep both running in production behind a shell until the Angular code is gone. Share tokens, auth and the API client, put each step behind flags and measure each one with RUM and error rates.
>
> **Why:** A big-bang rewrite freezes features for months and usually fails. The step-by-step approach keeps shipping value and lets you stop at any point.
>
> Mechanisms:
> - **Route-level split:** a reverse proxy or shell sends `/orders/*` to the React app and everything else to Angular. Best isolation, but you need shared session handling and a shared look.
> - **Embed React in Angular:** an Angular wrapper component that calls `createRoot(el).render(<X/>)` in `ngAfterViewInit` and unmounts in `ngOnDestroy`. Or expose React components as **custom elements** that Angular templates use.
> - **Module federation:** an Angular or React host loads remotes from the other framework.
>
> Bridging concerns: **state** (go through the backend or URL, or bridge with a small event bus or an RxJS↔store adapter), **auth** (one token source), **styles** (shared tokens, avoid global CSS collisions), **routing** (one owner of history), and **bundle size** (two frameworks for a while, so lazy-load).
>
> Plan: inventory screens by traffic and complexity → build the shared foundations (design system, API client) → migrate leaf screens first → measure each step → delete Angular code as you go → decide when to remove Angular entirely.
>
> **Example: route split in Nginx, and React mounted inside Angular**
>
> ```ts
> # nginx.conf: one domain, two apps; move routes over one by one
> location /orders/   { proxy_pass http://react-web:3000; }   # migrated
> location /          { proxy_pass http://angular-web:80; }   # everything else
>
> // Angular wrapper that hosts a React screen (for leaf widgets inside Angular pages)
> import { Component, ElementRef, Input, NgZone, ViewChild } from "@angular/core";
> import { createElement } from "react";
> import { createRoot, type Root } from "react-dom/client";
> import { OrdersPage } from "@acme/orders-react";
>
> @Component({ selector: "app-react-orders", standalone: true, template: `<div #host></div>` })
> export class ReactOrdersComponent {
>   @ViewChild("host", { static: true }) host!: ElementRef<HTMLDivElement>;
>   @Input() userId!: string;
>   private root?: Root;
>   constructor(private zone: NgZone) {}
>   ngAfterViewInit() { this.zone.runOutsideAngular(() => { this.root = createRoot(this.host.nativeElement); this.render(); }); }
>   ngOnChanges() { this.render(); }
>   ngOnDestroy() { this.root?.unmount(); }
>   private render() { this.root?.render(createElement(OrdersPage, { userId: this.userId })); }
> }
> ```
>
> Nginx moves whole routes. The wrapper moves single widgets inside Angular pages. `runOutsideAngular` stops React's events from triggering Angular change detection, and `unmount` in `ngOnDestroy` prevents leaks.
>
> **Common wrong answer:** "Freeze features and rewrite in 6 months."
>
> **Follow-ups:** "How do you keep the two UIs consistent?" → Shared design tokens as CSS variables, which both frameworks consume.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Architecture Basics]] · [[Front-end Interview - Architecture Intermediate]] · [[Front-end Interview - Architecture Senior]]

> [!lesson-nav] Front-end Interview · 52 of 63
> [[Front-end Interview - Architecture Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Live Coding Basics|Next → Live Coding Basics]]
