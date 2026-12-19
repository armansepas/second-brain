---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: []
questions: 3
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, html-and-css]
---

# Front-end Interview - HTML and CSS Senior

> [!abstract] What this covers
> The CSS bugs and architecture choices seniors are expected to explain: stacking contexts, the cost of CSS-in-JS (MUI's default engine) and theming with design tokens. These matter for Azki, SnappShop, Tapsell and Hamrah Mechanic ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q11 · hard · Why does `z-index: 9999` sometimes not work? #level/senior

> [!success]- Answer
> **Short answer:** Because of stacking contexts. `z-index` only competes with siblings inside the same stacking context. If a parent forms its own context with a low z-index, nothing inside it can rise above an element in a higher context, whatever number you write.
>
> **Why:** These all create a new stacking context: the root, `position` (`relative`/`absolute`) combined with a `z-index` other than `auto`, `position: fixed` or `sticky`, `opacity < 1`, `transform`, `filter`, `backdrop-filter`, `perspective`, `isolation: isolate`, `mix-blend-mode`, `will-change` on those properties, `contain: paint`, and flex or grid items with a `z-index`.
>
> ```css
> .sidebar { position: relative; z-index: 1; }   /* context A, level 1 */
> .sidebar .dropdown { position: absolute; z-index: 9999; } /* still under… */
> .header  { position: relative; z-index: 2; }   /* …context B, level 2 */
> ```
>
> Fixes:
> 1. Render overlays (modals, dropdowns, toasts) in a **portal** at the end of `<body>`, or use the native `<dialog>` or popover API, which render in the **top layer** above all z-indexes.
> 2. Keep a small **z-index scale** in tokens (`--z-dropdown: 100; --z-modal: 200; --z-toast: 300`).
> 3. Use `isolation: isolate` on components so their internal z-indexes don't leak out.
>
> Debug it in DevTools: the Layers panel, or check each ancestor's computed `transform`, `opacity` and `filter`.
>
> **Example (real case):** a product card's "⋯" menu opens **under** the next card.
>
> ```css
> .card { transition: transform .15s; }
> .card:hover { transform: translateY(-2px); }   /* every hovered card: new stacking context */
> .card .menu { position: absolute; z-index: 100; }
> /* result: the menu in card 1 is painted under card 2,
>    because z-index: 100 only counts inside card 1 */
>
> /* fix: lift the whole card while its menu is open */
> .card:has(.menu:not([hidden])) { position: relative; z-index: 1; }
> ```
>
> ```html
> <!-- or use the top layer: no z-index at all -->
> <button popovertarget="card-42-menu">⋯</button>
> <div id="card-42-menu" popover>…</div>
> ```
>
> Raising the menu to 99999 changes nothing. You have to raise the card that holds it, or move the menu out with a popover or a portal.
>
> **Common wrong answer:** "Increase the z-index." It can't escape the parent's context.
>
> **Follow-ups:** "What's the top layer?" → A browser-managed layer above the document, used by `showModal()` dialogs, popovers and fullscreen elements.
>
> **Learn it:** _No vault lesson yet._

### Q12 · hard · Runtime CSS-in-JS vs zero-runtime: what are the costs? #level/senior

> [!success]- Answer
> **Short answer:** Runtime CSS-in-JS (Emotion, styled-components, which MUI uses by default) serializes styles and inserts `<style>` rules *in the browser while rendering*. That costs CPU on every render with dynamic props, adds JS to the bundle and needs extra setup for SSR and streaming. Zero-runtime options (CSS Modules, Tailwind, vanilla-extract, Linaria, MUI's Pigment CSS) extract static CSS at build time.
>
> **Why:**
> - **Performance:** style hashing and insertion happen during render, which adds to INP and hydration cost on low-end Android. Inserting styles during concurrent rendering forces recalculation. React added `useInsertionEffect` for this case.
> - **Server Components:** runtime CSS-in-JS relies on context and runtime, so styled components must be client components. With the App Router that pushes more of the tree to the client.
> - **SSR:** you need style registries to collect critical CSS while streaming.
> - **DX upside:** styles live with components, props drive styles and themes are typed, which is why teams still choose it.
>
> Migration options: keep MUI but move custom styles to CSS Modules or Sass, use MUI's CSS variables mode so theme switches don't re-render, or evaluate Pigment CSS (check how mature it is at the time). Measure before migrating: profile render time with React DevTools and the Performance panel.
>
> **Example (real case):** a Next.js App Router migration breaks a styled-components page.
>
> ```tsx
> // app/product/[id]/page.tsx  (a Server Component by default)
> const Title = styled.h1`font-size: 24px;`;
> export default async function Page() { return <Title>…</Title>; }
> // error: createContext only works in Client Components.
> // Runtime CSS-in-JS needs React context in the browser.
>
> // fix (zero-runtime): CSS Modules work in Server Components
> import s from "./product.module.css";
> export default async function Page() { return <h1 className={s.title}>…</h1>; }
>
> // dynamic values: a data attribute or a CSS variable, not a new class per value
> <tr data-status={order.status} style={{ "--late-days": order.lateDays } as React.CSSProperties} />
> /* product.module.css */
> .row[data-status="late"] { background: var(--warning-bg); }
> ```
>
> In a 1,000-row orders table, a props-based `styled.tr` would create and inject styles while rendering. The CSS Module version ships one static file.
>
> **Common wrong answer:** "CSS-in-JS is always slow." With mostly static styles, the cost is small. It shows up with heavy dynamic styling in long lists.
>
> **Follow-ups:** "How does Emotion work with streaming SSR in Next.js?" → Through a style registry with `useServerInsertedHTML` that flushes collected styles.
>
> **Learn it:** _No vault lesson yet._

### Q13 · hard · How do you build a dark mode with design tokens? #level/senior

> [!success]- Answer
> **Short answer:** Define **semantic** tokens as CSS custom properties (`--surface`, `--text`, `--accent`), with light values on `:root`. Redefine them under `@media (prefers-color-scheme: dark)` and under an explicit `[data-theme="dark"]`. Components only use tokens, never raw hex values. Avoid a flash of the wrong theme by setting the attribute before first paint.
>
> **Why:** Raw palette tokens (`--blue-600`) describe the color. Semantic tokens describe its role, so a theme swaps roles without touching components.
>
> ```css
> :root { --surface: #fff; --text: #16202e; --accent: #0f6b8f; color-scheme: light; }
> @media (prefers-color-scheme: dark) {
>   :root:not([data-theme="light"]) { --surface: #10151c; --text: #e4e9f0; --accent: #5cb8dc; color-scheme: dark; }
> }
> :root[data-theme="dark"] { --surface: #10151c; --text: #e4e9f0; --accent: #5cb8dc; color-scheme: dark; }
> .card { background: var(--surface); color: var(--text); }
> ```
>
> Details that come up:
> - **No flash:** a tiny inline script in `<head>` reads the saved preference and sets `data-theme` before paint. With SSR, read it from a cookie.
> - `color-scheme` makes scrollbars and form controls follow the theme.
> - Dark mode isn't inverted colors. Lower the saturation of accents and lift surfaces for elevation instead of using shadows.
> - Check contrast (4.5:1) in **both** themes.
> - Tokens can live in a shared JSON file (Style Dictionary) that generates CSS, TS and native outputs.
>
> **Example (real case):** users with dark mode saved see a white flash on every page load.
>
> ```tsx
> // bug: the theme is applied after hydration
> useEffect(() => {
>   document.documentElement.dataset.theme = localStorage.getItem("theme") ?? "";
> }, []);
> // result: the server HTML paints light first, then switches ~300 ms later
>
> // fix: a tiny blocking script in <head>, before the page paints
> // app/layout.tsx
> <html lang="fa" dir="rtl" suppressHydrationWarning>
>   <head>
>     <script dangerouslySetInnerHTML={{ __html:
>       `try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}` }} />
>   </head>
> ```
>
> Result: the correct theme is set before first paint. `suppressHydrationWarning` is needed because the server doesn't know the attribute the script added.
>
> **Follow-ups:** "Three states?" → Light, dark and *system*. System means no attribute, so it follows the OS.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - HTML and CSS Basics]] · [[Front-end Interview - HTML and CSS Intermediate]] · [[Front-end Interview - HTML and CSS Expert]]

> [!lesson-nav] Front-end Interview · 11 of 63
> [[Front-end Interview - HTML and CSS Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - HTML and CSS Expert|Next → HTML and CSS Expert]]
