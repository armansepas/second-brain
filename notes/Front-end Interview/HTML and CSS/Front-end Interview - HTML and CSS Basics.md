---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: []
questions: 5
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior]
aliases: []
tags: [interview, front-end-interview, html-and-css]
---

# Front-end Interview - HTML and CSS Basics

> [!abstract] What this covers
> The layout basics every frontend screen asks about: the box model, Flexbox vs Grid, positioning, specificity and semantic HTML. Azki, SnappShop, Tapsell and Hamrah Mechanic name HTML/CSS skills directly, and SnappBox asks for responsive design ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q1 · easy · Explain the box model and `box-sizing`.

> [!success]- Answer
> **Short answer:** Every element is a box made of content, then padding, then border, then margin. With the default `content-box`, `width` sets only the content, so padding and border are added on top. With `border-box`, `width` includes padding and border, which is why most resets set it on everything.
>
> **Why:** Under `content-box`, a `width: 300px` element with `padding: 20px` and `border: 1px` takes up 342px, which breaks grids and percentage layouts. `border-box` makes the number you write the number you get.
>
> ```css
> /* the common reset */
> *, *::before, *::after { box-sizing: border-box; }
>
> .card { width: 300px; padding: 20px; border: 1px solid; } /* 300px total with border-box */
> ```
>
> Margins sit outside the box and don't count towards `width` under either model. Vertical margins of adjacent block elements **collapse**: the larger of the two wins instead of adding up. Margins don't collapse inside flex or grid containers, which is one reason to space siblings with `gap` instead of margins.
>
> **Example (real case):** a two-column checkout form wraps onto two rows.
>
> ```css
> /* bug: each column is 50% + 32px padding + 2px border = over 100% */
> .checkout { display: flex; flex-wrap: wrap; }
> .checkout .col { width: 50%; padding: 16px; border: 1px solid #ddd; }
> /* result: "Payment" drops below "Shipping address" on every screen size */
>
> /* fix */
> *, *::before, *::after { box-sizing: border-box; }
> /* result: both columns sit side by side; padding now eats into the 50% */
> ```
>
> Notice that nothing looks wrong in the CSS: the overflow only comes from how `width` is counted.
>
> **Common wrong answer:** "Padding is outside the border." Padding is between the content and the border, and margin is outside the border.
>
> **Follow-ups:** "When do margins collapse?" → Adjacent vertical margins in normal block flow, including a parent and its first or last child when nothing (padding, border, BFC) separates them.
>
> **Learn it:** _No vault lesson yet._

### Q2 · easy · Flexbox vs Grid: when do you use each?

> [!success]- Answer
> **Short answer:** Flexbox lays things out in **one dimension**, a row or a column, and lets the content decide the sizes. Grid lays things out in **two dimensions**: you define rows and columns and place items into them. Grid usually handles page and section layout, and Flexbox handles the components inside it.
>
> **Why:** Flex items share space along one axis (`flex: 1`, `flex-wrap`, `justify-content`, `align-items`), and it is perfect for toolbars, nav bars, button groups and centering. Grid controls both axes at once (`grid-template-columns`, `grid-template-areas`, `fr` units) and keeps items aligned across rows, which Flexbox can't do once items wrap.
>
> ```css
> /* flex: a toolbar whose last item is pushed right */
> .toolbar { display: flex; gap: 8px; align-items: center; }
> .toolbar .spacer { margin-inline-start: auto; }
>
> /* grid: responsive cards with no media query */
> .cards { display: grid; gap: 16px;
>          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
> ```
>
> Both support `gap`. `subgrid` lets nested items line up with the parent grid's tracks, for example card headers aligned across a row.
>
> **Example (real case):** a product list where the last row stretches and the "Add to cart" buttons don't line up.
>
> ```css
> /* bug: flex-wrap grows the last row's 2 cards to half the page each */
> .products { display: flex; flex-wrap: wrap; gap: 16px; }
> .products .card { flex: 1 1 220px; }
>
> /* fix: grid keeps every card the same width, even in the last row */
> .products { display: grid; gap: 16px;
>   grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
>
> /* and subgrid lines up title / price / button across a row,
>    even when one title wraps onto 3 lines */
> .products .card { display: grid; grid-row: span 3; grid-template-rows: subgrid; }
> ```
>
> Result: every card is the same width and all "Add to cart" buttons sit on one line. Inside the card, the button row itself can still be `display: flex`.
>
> **Common wrong answer:** "Grid replaced Flexbox." They solve different problems and are usually used together.
>
> **Follow-ups:** "Why does a flex child with long text overflow?" → Flex items default to `min-width: auto`; set `min-width: 0` so they can shrink.
>
> **Learn it:** _No vault lesson yet._

### Q3 · easy · How do `relative`, `absolute`, `fixed` and `sticky` positioning differ?

> [!success]- Answer
> **Short answer:** `relative` shifts the element from its normal spot but keeps its space. `absolute` removes it from the flow and positions it against the nearest positioned ancestor. `fixed` positions it against the viewport. `sticky` acts like `relative` until a scroll threshold, then sticks inside its scrolling container.
>
> **Why:**
> - `position: relative` also makes the element the **containing block** for absolutely positioned children, and that's its most common use.
> - `absolute` looks for the nearest ancestor whose `position` isn't `static`. If there isn't one, it uses the initial containing block.
> - `fixed` is relative to the viewport, **except** when an ancestor has `transform`, `filter`, `perspective` or `contain: paint`. That ancestor becomes the containing block, and this is a classic modal bug.
> - `sticky` needs a threshold (`top: 0`) and only sticks within its parent. It silently fails if an ancestor has `overflow: hidden` or `auto` without being the scroll container you expect.
>
> ```css
> .header { position: sticky; top: 0; z-index: 10; }
> .badge-host { position: relative; }
> .badge { position: absolute; inset-block-start: 4px; inset-inline-end: 4px; }
> ```
>
> **Example (real case):** a mobile "Add to cart" bar that should stick to the bottom of the product page never sticks.
>
> ```css
> .product-page { overflow-x: hidden; }       /* added months ago to hide a carousel overflow */
> .buy-bar { position: sticky; bottom: 0; }   /* bug: scrolls away with the page */
>
> /* why: overflow: hidden makes .product-page a scroll container,
>    so the bar sticks inside it, and .product-page itself never scrolls */
>
> /* fix: clip the overflow without creating a scroll container */
> .product-page { overflow-x: clip; }
> /* result: the bar sticks to the bottom of the viewport again */
> ```
>
> When `sticky` "does nothing", check the ancestors for `overflow` before anything else.
>
> **Common wrong answer:** "`fixed` is always relative to the viewport." A transformed ancestor breaks that.
>
> **Follow-ups:** "Why doesn't my sticky header stick?" → Look for an ancestor with `overflow` set, a missing `top` value, or a parent that is only as tall as the header.
>
> **Learn it:** _No vault lesson yet._

### Q4 · easy · How is specificity calculated?

> [!success]- Answer
> **Short answer:** Specificity is compared as a tuple **(IDs, classes/attributes/pseudo-classes, elements/pseudo-elements)**, left to right. Inline styles beat all selectors, and `!important` beats normal declarations. When specificity ties, the rule that comes later wins. Cascade layers and origin are compared *before* specificity.
>
> **Why:** The cascade resolves conflicts in this order: origin and importance → cascade layers → specificity → order of appearance.
>
> ```css
> #nav a          { } /* (1,0,1) */
> .nav .link:hover{ } /* (0,3,0) */
> a.link          { } /* (0,1,1) */
> :where(.nav) a  { } /* (0,0,1): :where() adds zero */
> :is(#nav, .x) a { } /* (1,0,1): :is() takes its most specific argument */
> ```
>
> Useful tools: `:where()` for zero-specificity defaults (design-system resets that are easy to override), and `@layer` so a utilities layer always beats a components layer, whatever their selectors.
>
> **Example (real case):** the design-system "Pay" button turns grey on the checkout page.
>
> ```css
> /* design system */
> .btn-primary { background: #0a62d0; color: #fff; }         /* (0,1,0) */
>
> /* checkout.css, written later by another team */
> .checkout-form button { background: #eee; color: #222; }   /* (0,1,1): wins */
> /* result: <button class="btn-primary"> inside the form renders grey */
>
> /* fix 1: make the page default weaker than any class */
> :where(.checkout-form) button { background: #eee; color: #222; }  /* (0,0,1) */
>
> /* fix 2: layers, so components always beat page defaults */
> @layer base, components;
> ```
>
> Result: the Pay button is blue again, with no `!important` and no longer selectors.
>
> **Common wrong answer:** "Ten classes beat one ID." They don't. The columns are compared separately, so one ID beats any number of classes.
>
> **Follow-ups:** "How do you avoid `!important` wars?" → Keep selectors flat (single classes) and use layers.
>
> **Learn it:** _No vault lesson yet._

### Q5 · easy · What is semantic HTML and why does it matter?

> [!success]- Answer
> **Short answer:** Semantic HTML means using the element that matches what the content *is*: `<button>`, `<nav>`, `<main>`, `<article>`, `<h1>`–`<h6>`, `<label>`, `<table>`. You get accessibility, keyboard support, SEO and readable code for free.
>
> **Why:** Screen readers build their navigation from landmarks and headings. Browsers give native elements focus, keyboard behavior and form participation. Search engines and reader modes read the structure.
>
> ```html
> <header>…</header>
> <nav aria-label="Main">…</nav>
> <main>
>   <h1>Order #1234</h1>
>   <form>
>     <label for="addr">Address</label>
>     <input id="addr" name="addr" autocomplete="street-address">
>     <button type="submit">Confirm</button>
>   </form>
> </main>
> ```
>
> Invalid nesting (a `<div>` inside a `<p>`, interactive content inside a `<button>` or `<a>`) also causes **hydration mismatches** in React, because the browser's parser fixes the markup differently from what React expects.
>
> **Example (real case):** a hydration error in a Next.js product page.
>
> ```tsx
> // bug: PriceBox renders a <div>, and a <div> is not allowed inside <p>
> <p className="desc">
>   {product.summary}
>   <PriceBox price={product.price} />
> </p>
> // console: "In HTML, <div> cannot be a descendant of <p>.
> //           This will cause a hydration error."
>
> // fix: use an element whose content model allows it
> <div className="desc">
>   <p>{product.summary}</p>
>   <PriceBox price={product.price} />
> </div>
> ```
>
> The browser's parser closes the `<p>` early, so the server HTML and React's tree no longer match. Correct nesting fixes the warning and the layout jump it causes.
>
> **Follow-ups:** "`<section>` vs `<div>`?" → `<section>` is a thematic group that usually has a heading. `<div>` has no meaning.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - HTML and CSS Intermediate]] · [[Front-end Interview - HTML and CSS Senior]] · [[Front-end Interview - HTML and CSS Expert]]

> [!lesson-nav] Front-end Interview · 9 of 63
> [[Front-end Interview - TypeScript Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - HTML and CSS Intermediate|Next → HTML and CSS Intermediate]]
