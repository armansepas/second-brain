---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[React Refs and the DOM]]"]
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid]
aliases: []
tags: [interview, front-end-interview, accessibility]
---

# Front-end Interview - Accessibility Intermediate

> [!abstract] What this covers
> The middle rung: ARIA basics, focus management in modals, and color contrast. These come up whenever you build custom UI on MUI or Tailwind (Hamrah Mechanic, Azki, SnappShop). SnappShop and Tapsell name WCAG explicitly. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q3 · medium · What is the first rule of ARIA? `aria-label` vs `aria-labelledby`? #level/mid

> [!success]- Answer
> **Short answer:** First rule: don't use ARIA if a native HTML element or attribute already does the job. ARIA only changes what assistive tech is told; it adds no behavior. `aria-label` gives an element a name as a string, which suits icon buttons with no visible text. `aria-labelledby` points to the ID of visible text and takes priority. Prefer it when visible text exists: it stays in sync with what sighted users see and gets translated with the page.
>
> **Why:**
>
> ```html
> <!-- Icon-only button: no visible text, so aria-label -->
> <button aria-label="Remove item from cart"><svg aria-hidden="true">…</svg></button>
>
> <!-- Dialog named by its visible heading -->
> <div role="dialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-desc">
>   <h2 id="dlg-title">Cancel order #A12?</h2>
>   <p id="dlg-desc">The courier has not picked it up yet.</p>
> </div>
>
> <!-- Live region: announce async status without moving focus -->
> <div aria-live="polite">3 results found</div>
> ```
>
> The name for an element is computed in a fixed priority order: `aria-labelledby` → `aria-label` → native label (`<label>`, `alt`, text content) → `title`.
>
> Common ARIA you'll actually use: `aria-expanded` (menus, accordions), `aria-controls`, `aria-current="page"` (active nav link), `aria-invalid` plus `aria-describedby` pointing to an error message, `aria-hidden="true"` on decorative icons, and `aria-live` for toasts.
>
> Dangers: `role="button"` on a div without keyboard handling is a lie to screen readers. `aria-hidden` on something that holds focus confuses users. Live regions must exist in the DOM *before* the text changes, or nothing is announced.
>
> **Example (real case):** a cart with three items and three buttons all called "Remove", plus a phone field whose error is never read.
>
> ```html
> <!-- bug: the screen reader's button list shows "Remove, Remove, Remove" -->
> <li><span>Galaxy A55</span> <button>Remove</button></li>
>
> <!-- fix: join the visible texts into a unique name -->
> <li><span id="p42">Galaxy A55</span>
>   <button id="rm42" aria-labelledby="rm42 p42">Remove</button></li>
> <!-- announced: "Remove Galaxy A55, button" -->
>
> <!-- error text: connect it with aria-describedby -->
> <label for="phone">Mobile number</label>
> <input id="phone" inputmode="numeric" aria-invalid="true" aria-describedby="phone-err">
> <p id="phone-err">Enter 11 digits starting with 09</p>
> <!-- announced: "Mobile number, invalid entry, edit text, Enter 11 digits starting with 09" -->
> ```
>
> Both fixes reuse visible text, so they stay correct when the UI is translated.
>
> **Common wrong answer:** "Add ARIA everywhere to be accessible." Bad ARIA is worse than none; surveys of large sites have repeatedly found more errors on pages with more ARIA.
>
> **Follow-ups:** "`aria-describedby`?" → extra description read after the name, such as a hint or error text.
>
> **Learn it:** _No vault lesson yet._

### Q4 · medium · How should focus work in a modal? #level/mid

> [!success]- Answer
> **Short answer:** When it opens, move focus into it, to the first useful control or the dialog's heading. While it's open, keep Tab cycling inside it and make the page behind it inert. Escape closes it. When it closes, return focus to the element that opened it. A native `<dialog>` opened with `showModal()` gives you most of this: focus moves in, the rest of the page becomes inert, Escape closes it, and `::backdrop` styles the overlay.
>
> **Why:**
>
> ```tsx
> function ConfirmDialog({ open, onClose, children }: Props) {
>   const ref = useRef<HTMLDialogElement>(null);
>   const opener = useRef<Element | null>(null);
>
>   useEffect(() => {
>     const dlg = ref.current!;
>     if (open && !dlg.open) {
>       opener.current = document.activeElement;     // remember who opened it
>       dlg.showModal();                             // focus moves in, background inert
>     } else if (!open && dlg.open) {
>       dlg.close();
>       (opener.current as HTMLElement | null)?.focus(); // give focus back
>     }
>   }, [open]);
>
>   return (
>     <dialog ref={ref} onClose={onClose} aria-labelledby="confirm-title">
>       <h2 id="confirm-title">Delete address?</h2>
>       {children}
>       <button onClick={onClose}>Cancel</button>
>     </dialog>
>   );
> }
> ```
>
> Without a native dialog (older design systems), you need a focus trap (cycle Tab between the first and last focusable elements), the `inert` attribute or `aria-hidden` on the app root, `role="dialog"`, `aria-modal="true"`, and body scroll locking. MUI's `Modal` and Radix Dialog already do this, so check they're configured rather than rewriting them.
>
> UX details: don't autofocus a destructive button. Closing on a backdrop click is fine for simple dialogs and risky for forms with unsaved input. On mobile, make sure the virtual keyboard doesn't hide the focused field.
>
> **Example (real case):** after closing the "Delete address?" modal, a keyboard user is thrown back to the top of the page.
>
> ```tsx
> // bug: a div modal; on close, the focused button is removed, so focus falls to <body>
> {open && <div className="modal"><button onClick={() => setOpen(false)}>Cancel</button></div>}
>
> // fix when you can't use <dialog>: remember the opener and restore it
> const opener = useRef<HTMLElement | null>(null);
> function openModal() { opener.current = document.activeElement as HTMLElement; setOpen(true); }
> function closeModal() { setOpen(false); opener.current?.focus(); }
>
> <main inert={open}>…</main>   {/* background can't be tabbed into or clicked */}
> {open && <div role="dialog" aria-modal="true" aria-labelledby="del-t">
>   <h2 id="del-t">Delete address?</h2>
>   <button autoFocus onClick={closeModal}>Cancel</button>
> </div>}
> ```
>
> Result: Tab stays in the modal and focus returns to the "Delete" button that opened it. React 19 accepts `inert` as a boolean; React 18 needs `inert=""`.
>
> **Common wrong answer:** "Set `z-index` high and it's a modal." Visually yes, but keyboard and screen-reader users can still reach the page behind it.
>
> **Follow-ups:** "Toasts?" → don't move focus; announce them through a polite live region, and keep them on screen long enough to read (or let users pause them).
>
> **Learn it:** [[React Refs and the DOM]]

### Q5 · medium · What are the WCAG AA contrast requirements? #level/mid

> [!success]- Answer
> **Short answer:** Normal text needs at least 4.5:1 against its background. Large text (about 24 px regular, or about 18.66 px bold) needs 3:1. Non-text UI parts that users must see (input borders, icons, focus indicators, chart lines) need 3:1 against adjacent colors. AAA raises text to 7:1 and 4.5:1.
>
> **Why:** Contrast ratio compares relative luminance, from 1:1 (same color) to 21:1 (black on white). Low contrast fails people with low vision, older users, and anyone using a phone in sunlight, such as couriers outdoors (SnappBox).
>
> Practical checks:
> - DevTools color picker shows the ratio and AA/AAA badges. Lighthouse and axe flag failures automatically.
> - Check every state: placeholder text (often too light), disabled text (exempt from the rule, but should still be readable if it carries information), hover and focus, and text over images (add an overlay).
> - Check both themes: dark mode often fails with mid-gray text.
> - Don't use color as the only signal (WCAG 1.4.1): an error shown by a red border alone fails. Add an icon and text ("Invalid phone number").
>
> ```css
> /* Design tokens make it fixable in one place */
> :root { --text: #1d2430; --text-muted: #5a6678; --bg: #fff; }  /* muted ≈ 5.9:1 on white */
> .error { color: var(--danger); }
> .error::before { content: "⚠ "; }  /* not color alone */
> :focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; } /* ≥ 3:1 */
> ```
>
> In a design system, check contrast when the tokens are defined, so every component inherits passing pairs.
>
> **Example (real case):** the brand green fails as a button color with white text.
>
> ```css
> /* bug: white on brand green */
> .btn-pay { background: #00b14f; color: #fff; }  /* 2.84:1  fails 4.5:1 */
> .error   { color: #ff4d4f; }                     /* 3.27:1 on white, fails */
>
> /* fix: a darker shade of the same hue for text and buttons */
> .btn-pay { background: #007a37; color: #fff; }  /* 5.47:1  passes */
> .error   { color: #d32f2f; }                     /* 4.98:1  passes */
>
> /* keep the bright brand green for large illustrations and borders (3:1 rule) */
> ```
>
> Engineers can propose a darker "accessible" shade in the token set, so the brand stays recognizable and the text stays readable.
>
> **Common wrong answer:** "Brand colors can't change, so contrast is the designer's problem." Engineers can propose accessible shades and block failing pairs in token tests.
>
> **Follow-ups:** "What's APCA?" → a newer contrast model proposed for future WCAG versions; WCAG 2.x ratios are still what audits use.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Accessibility Basics]] · [[Front-end Interview - Accessibility Senior]] · [[Front-end Interview - Accessibility Expert]]

> [!lesson-nav] Front-end Interview · 38 of 63
> [[Front-end Interview - Accessibility Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Accessibility Senior|Next → Accessibility Senior]]
