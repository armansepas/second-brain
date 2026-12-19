---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: []
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, html-and-css]
---

# Front-end Interview - HTML and CSS Expert

> [!abstract] What this covers
> CSS at scale: preventing layout shift (CLS, a Core Web Vital that SnappShop and Hamrah Mechanic name) and organizing CSS for a large codebase ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q14 · expert · How do you prevent layout shift? #level/senior

> [!success]- Answer
> **Short answer:** Reserve space for everything that loads late. Give images and video `width`/`height` or `aspect-ratio`, size ad and embed slots up front, load fonts with matched fallback metrics, and never insert content above what the user is reading unless they asked for it.
>
> **Why:** CLS adds up unexpected movement of visible content. "Good" is ≤ 0.1 at p75. Shifts within 500 ms of user input don't count.
>
> ```html
> <img src="p.avif" width="400" height="300" alt="…">  <!-- browser derives aspect-ratio -->
> ```
> ```css
> .ad-slot { min-height: 250px; }                      /* reserve the slot */
> .embed  { aspect-ratio: 16 / 9; width: 100%; }
>
> /* font swap without a jump: fallback tuned to match the web font's metrics */
> @font-face {
>   font-family: "Vazir Fallback"; src: local("Tahoma");
>   size-adjust: 104%; ascent-override: 92%; descent-override: 24%;
> }
> body { font-family: "Vazirmatn", "Vazir Fallback", sans-serif; }
> ```
>
> Other sources of shift: skeletons whose size differs from the real content, cookie banners that push content down (overlay them instead), late client-side rendering that replaces SSR markup, and animating `top` or `height` instead of `transform`. `next/font` generates fallback metrics automatically.
>
> Debug: the Performance panel's Layout Shift track, the `web-vitals` attribution build (it reports which element shifted), and `PerformanceObserver` for `layout-shift` entries.
>
> **Example (real case):** a "Free shipping today" banner loads after the product page and pushes the "Add to cart" button down just as the user taps, so they tap "Remove" instead.
>
> ```tsx
> // bug: content inserted above existing content after a fetch
> {promo && <PromoBanner text={promo.text} />}   // 48px tall, appears after 800 ms
> <ProductTitle /> <AddToCart />
>
> // fix: reserve the space from the start
> <div style={{ minHeight: 48 }}>{promo ? <PromoBanner text={promo.text} /> : null}</div>
> ```
>
> ```js
> // find which element shifted, in the browser console
> new PerformanceObserver(list => {
>   for (const e of list.getEntries())
>     if (!e.hadRecentInput) console.log(e.value.toFixed(3), e.sources?.map(s => s.node));
> }).observe({ type: "layout-shift", buffered: true });
> ```
>
> Result: the console points at the banner's container, and after the fix the page's CLS drops from about 0.2 to near 0.
>
> **Common wrong answer:** "Add a loading spinner." A spinner that gets replaced by taller content still shifts the layout.
>
> **Follow-ups:** "Why does CLS look fine in Lighthouse but bad in the field?" → Lighthouse only measures page load. Field CLS includes shifts during scrolling and interaction over the whole session.
>
> **Learn it:** _No vault lesson yet._

### Q15 · expert · How do you organize CSS for a large codebase? #level/senior

> [!success]- Answer
> **Short answer:** Combine a token layer, **cascade layers** to set priority explicitly, and **scoped** component styles (CSS Modules or BEM), and enforce it with Stylelint. Components never override each other's internals. They expose variants or CSS variables instead.
>
> **Why:** At scale, the problems are unpredictable overrides, dead CSS and specificity wars. Layers fix priority: an unlayered style beats all layered styles, and later layers beat earlier ones, regardless of specificity.
>
> ```css
> @layer reset, tokens, base, components, utilities;
> @layer reset      { *, *::before, *::after { box-sizing: border-box; } }
> @layer components { .btn { padding: 8px 12px; } }
> @layer utilities  { .mt-0 { margin-top: 0; } }   /* always wins over .btn */
>
> /* component API through custom properties, not deep overrides */
> .btn { background: var(--btn-bg, var(--accent)); }
> .danger-zone .btn { --btn-bg: var(--danger); }
> ```
>
> Also mention: CSS Modules for local class names with a hash, `:where()` for zero-specificity defaults, `@scope` (newer, check browser support) for donut scoping, lint rules (no IDs, max nesting depth, no `!important` outside utilities), finding dead CSS with coverage tools, and a design system that owns tokens and primitives.
>
> **Example (real case):** a third-party date picker's CSS restyles every button in the app.
>
> ```css
> /* vendor/datepicker.css contains:  button { border-radius: 0; background: #eee; } */
>
> /* fix: put vendor CSS in the lowest layer */
> @layer reset, vendor, base, components, utilities;
> @import url("vendor/datepicker.css") layer(vendor);
> @layer components { .btn { border-radius: 10px; background: var(--accent); } }
> /* result: .btn wins over the vendor rule, whatever the selectors */
>
> /* gotcha during migration: unlayered CSS beats ALL layers */
> .legacy-header button { background: red; }  /* not in a layer: wins over components */
> ```
>
> Move legacy files into a `legacy` layer one at a time, otherwise any old unlayered rule silently overrides the new system.
>
> **Common wrong answer:** "Use BEM and it's solved." BEM is naming. It doesn't fix third-party CSS, dead code or token drift.
>
> **Follow-ups:** "How do third-party styles fit?" → Import them into a low layer (`@import url(lib.css) layer(vendor)`) so your styles win.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - HTML and CSS Basics]] · [[Front-end Interview - HTML and CSS Intermediate]] · [[Front-end Interview - HTML and CSS Senior]]

> [!lesson-nav] Front-end Interview · 12 of 63
> [[Front-end Interview - HTML and CSS Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - React Basics|Next → React Basics]]
