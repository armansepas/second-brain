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
levels: [junior]
aliases: []
tags: [interview, front-end-interview, accessibility]
---

# Front-end Interview - Accessibility Basics

> [!abstract] What this covers
> The first rung of accessibility: semantic HTML and alt text. SnappShop and Tapsell name WCAG, and Hamrah Mechanic asks for accessible apps. SnappBox and Azki imply it through accessibility, UI quality and code-quality requirements. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q1 · easy · Why `<button>` and not `<div onClick>`?

> [!success]- Answer
> **Short answer:** A `<button>` comes with keyboard focus, activation with Enter and Space, the "button" role and name for screen readers, `disabled` support and form submission. A `<div>` has none of these. You'd have to add `role="button"`, `tabIndex={0}`, key handlers and disabled logic yourself, and you'd still miss details.
>
> **Why:**
>
> ```tsx
> // ❌ Mouse-only, invisible to screen readers as a control
> <div className="btn" onClick={save}>Save</div>
>
> // ❌ The "fix" you'd have to write, and it's still incomplete
> <div role="button" tabIndex={0} onClick={save}
>      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); save(); } }}>
>   Save
> </div>
>
> // ✅ All of it for free
> <button type="button" onClick={save}>Save</button>
> ```
>
> The general rule is: use the element that matches the meaning.
> - `<button>` for actions, `<a href>` for navigation (so it opens in a new tab and shows in history).
> - `<nav>`, `<main>`, `<header>` and `<footer>` create landmarks that screen-reader users jump between.
> - Headings `<h1>`–`<h6>` in order form the page outline; many screen-reader users navigate by headings.
> - `<label for>` (or wrapping) names inputs, and clicking the label focuses the input.
> - `<ul>`/`<li>` announces "list, 5 items".
>
> Watch out: `<button>` inside a `<form>` defaults to `type="submit"`, so set `type="button"` for non-submit actions. Styling buttons is easy: reset with `all: unset` carefully, and keep a visible focus style.
>
> **Example (real case):** keyboard users can't add products to the cart, and a test catches it.
>
> ```tsx
> // bug: the card's "Add to cart" is a div
> <div className="add-btn" onClick={() => addToCart(p.id)}>Add to cart</div>
> // Tab skips it, Enter does nothing, a screen reader reads plain text
>
> // the RTL test fails, which is the point:
> screen.getByRole("button", { name: /add to cart/i });
> // TestingLibraryElementError: Unable to find an accessible element with the role "button"
>
> // fix
> <button type="button" className="add-btn" onClick={() => addToCart(p.id)}>Add to cart</button>
> ```
>
> Result: it's reachable with Tab, works with Enter and Space, is announced as "Add to cart, button", and the test passes.
>
> **Common wrong answer:** "Accessibility is about screen readers only." Keyboard users, voice control and switch devices all depend on correct semantics too.
>
> **Follow-ups:** "A link styled as a button, or a button styled as a link?" → pick by behavior (navigate vs act), then style freely.
>
> **Learn it:** _No vault lesson yet._

### Q2 · easy · How do you write good alt text?

> [!success]- Answer
> **Short answer:** Describe what the image is for in this context, not every visual detail. A product photo gets the product name and a key detail. An icon-only button gets the action ("Delete order"). Decorative images get `alt=""` so screen readers skip them. Don't start with "image of", and never leave out `alt`: a missing `alt` makes screen readers read the file name.
>
> **Why:**
>
> ```html
> <!-- Informative: what the user needs to know -->
> <img src="/p/123.jpg" alt="Samsung Galaxy A55, navy blue, 128 GB">
>
> <!-- Functional: describe the action, not the picture -->
> <a href="/"><img src="/logo.svg" alt="Hamrah Mechanic home"></a>
> <button aria-label="Close dialog"><svg aria-hidden="true">…</svg></button>
>
> <!-- Decorative: empty alt, ignored by assistive tech -->
> <img src="/divider-wave.svg" alt="">
>
> <!-- Complex (chart): short alt + a longer text alternative nearby -->
> <figure>
>   <img src="/sales.png" alt="Monthly orders, 2026: steady growth, peak in Esfand">
>   <figcaption>Full data in the table below.</figcaption>
> </figure>
> ```
>
> Context matters: the same photo can need different alt text on a product page ("Red Nike running shoe") and in a blog post about design ("Shoe with a gradient sole").
>
> Other points:
> - Don't repeat nearby text. If the caption already says it, the alt can be shorter or empty.
> - Write alt text in the page's language (Persian for a Persian page).
> - CSS background images are invisible to screen readers, so use `<img>` for content images.
> - For user-uploaded images, provide a field for a description, or fall back to the product name.
>
> **Example (real case):** a product gallery where a screen reader hears "Galaxy A55" five times.
>
> ```html
> <!-- bug: every thumbnail repeats the product name -->
> <button><img src="a55-1.jpg" alt="Galaxy A55"></button>
> <button><img src="a55-2.jpg" alt="Galaxy A55"></button>
>
> <!-- fix: the thumbnails are buttons, so name the action and the view -->
> <button aria-label="Show image 1 of 5: front view, blue">
>   <img src="a55-1.jpg" alt=""></button>
> <button aria-label="Show image 2 of 5: back view, camera close-up">
>   <img src="a55-2.jpg" alt=""></button>
>
> <!-- the large image says what is shown now -->
> <img src="a55-2-large.jpg" alt="Galaxy A55 in blue, back view with triple camera">
> ```
>
> Result: the user can tell the thumbnails apart and knows which one is active.
>
> **Common wrong answer:** `alt="image"` or the file name. That's noise, not a description.
>
> **Follow-ups:** "SVG icons?" → `aria-hidden="true"` when decorative; `role="img"` plus `aria-label` (or a `<title>`) when meaningful.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Accessibility Intermediate]] · [[Front-end Interview - Accessibility Senior]] · [[Front-end Interview - Accessibility Expert]]

> [!lesson-nav] Front-end Interview · 37 of 63
> [[Front-end Interview - Testing Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Accessibility Intermediate|Next → Accessibility Intermediate]]
