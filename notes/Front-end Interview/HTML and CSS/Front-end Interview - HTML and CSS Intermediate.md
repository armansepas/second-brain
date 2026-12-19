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
levels: [mid]
aliases: []
tags: [interview, front-end-interview, html-and-css]
---

# Front-end Interview - HTML and CSS Intermediate

> [!abstract] What this covers
> The styling tools these postings name: mobile-first layout, Sass/SCSS (SnappShop, Hamrah Mechanic), Tailwind and MUI (Azki, Hamrah Mechanic), and RTL support that every Persian product needs ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q6 · medium · What does mobile-first mean in practice? #level/mid

> [!success]- Answer
> **Short answer:** Write the base styles for the smallest screen, then add `min-width` media queries to enhance the layout as space grows. Container queries let a component respond to its *container's* width instead of the viewport.
>
> **Why:** Small screens get the simplest CSS, and you don't spend most of your effort undoing desktop rules. It also matches how the product is used: most Iranian e-commerce and delivery traffic is mobile.
>
> ```css
> .list { display: grid; gap: 12px; }                       /* phone: one column */
> @media (min-width: 640px)  { .list { grid-template-columns: 1fr 1fr; } }
> @media (min-width: 1024px) { .list { grid-template-columns: repeat(3, 1fr); } }
>
> /* container queries: the card adapts wherever it's placed */
> .card-wrap { container-type: inline-size; }
> @container (min-width: 420px) { .card { display: flex; } }
> ```
>
> Other tools: `clamp()` for fluid type (`font-size: clamp(1rem, 2.5vw, 1.5rem)`), `rem` units so user font settings are respected, responsive images (`srcset`/`sizes`), and touch targets of at least about 24×24 CSS px (WCAG 2.2).
>
> **Example (real case):** product filters are a full-screen drawer on phones and a sidebar on desktop.
>
> ```css
> /* base = phone: filters hidden behind a "Filters" button */
> .filters { position: fixed; inset: 0; transform: translateY(100%); transition: transform .2s; }
> .filters[data-open="true"] { transform: none; }
> .filters-toggle { display: inline-flex; }
>
> /* add layout when there is room */
> @media (min-width: 1024px) {
>   .layout { display: grid; grid-template-columns: 260px 1fr; gap: 24px; }
>   .filters { position: static; transform: none; }
>   .filters-toggle { display: none; }
> }
> ```
>
> Bug this avoids: desktop-first code with `max-width: 1024px` and `min-width: 1024px` breakpoints makes **both** rules apply at exactly 1024px. Mobile-first only uses `min-width`, so there is no overlap.
>
> **Common wrong answer:** "Mobile-first means hiding things on mobile." It means designing the small screen *first*, with the content prioritized.
>
> **Follow-ups:** "Media query vs container query?" → Use media queries for page layout and container queries for reusable components.
>
> **Learn it:** _No vault lesson yet._

### Q7 · medium · Which Sass features do you use, and what replaced `@import`? #level/mid

> [!success]- Answer
> **Short answer:** I use variables, mixins, nesting, functions, maps and loops, and `@extend` rarely. `@import` is deprecated in Dart Sass in favor of `@use` and `@forward`, which give each module a namespace and load it only once.
>
> **Why:** `@import` put everything into one global scope, so names collided and files got loaded several times. `@use` scopes members to a namespace. `@forward` re-exports a module's members, which suits a `_index.scss` barrel for tokens.
>
> ```scss
> // _tokens.scss
> $radius: 8px;
> @mixin focus-ring { outline: 2px solid var(--accent); outline-offset: 2px; }
>
> // button.scss
> @use 'tokens' as t;
> .btn {
>   border-radius: t.$radius;
>   &:focus-visible { @include t.focus-ring; }
>   &--primary { background: var(--accent); }   // BEM modifier via &
> }
> ```
>
> Sass variables exist only at compile time. CSS custom properties exist at runtime and can change per theme or per element. Use Sass for build-time math and mixins, and CSS variables for theming. Native CSS nesting now covers basic nesting, so plain CSS needs less Sass.
>
> **Example (real case):** two partials both define `$primary`, and `@import` lets the last one win silently.
>
> ```scss
> // bug with @import: one global scope
> @import 'brand';      // $primary: #00b14f
> @import 'mui-bridge'; // $primary: #1976d2  <- overwrites it
> .pay { background: $primary; }  // blue, but the brand is green
>
> // fix with @use: every module has its own namespace
> @use 'brand';
> @use 'mui-bridge' as mui;
> .pay { background: brand.$primary; }   // green, clearly from brand
>
> // configure a library's defaults once (needs `!default` in the library)
> @use 'design-system' with ($radius: 10px);
> ```
>
> Result: the color comes from where you can see it. `@import` is deprecated in Dart Sass and prints warnings on every build.
>
> **Common wrong answer:** "Sass variables can be switched for dark mode at runtime." They can't. They're gone after compilation.
>
> **Follow-ups:** "`@extend` vs mixin?" → `@extend` merges selectors, which can produce surprising selector chains. Mixins copy declarations and are more predictable.
>
> **Learn it:** _No vault lesson yet._

### Q8 · medium · What are Tailwind's trade-offs? #level/mid

> [!success]- Answer
> **Short answer:** Pros: no naming, design tokens built into the utilities, only the classes you use end up in the CSS, styles live next to the markup, and you iterate fast. Cons: long class strings, a learning curve, and the need for a component layer and variant helpers so markup doesn't get repeated everywhere.
>
> **Why:** Tailwind scans your source files for class names and generates only those. Constraining spacing and colors to a scale gives consistency. Recent versions (v4) moved configuration into CSS (`@theme`) and use a faster engine. Check which version the team uses.
>
> ```tsx
> import { cva } from 'class-variance-authority';
> const button = cva('inline-flex items-center rounded-md px-3 py-2 text-sm', {
>   variants: {
>     intent: { primary: 'bg-blue-600 text-white', ghost: 'bg-transparent' },
>     size: { sm: 'h-8', md: 'h-10' },
>   },
>   defaultVariants: { intent: 'primary', size: 'md' },
> });
> <button className={button({ intent: 'ghost' })} />
> ```
>
> Pitfalls: class names built dynamically (`` `bg-${color}-500` ``) are invisible to the scanner, so map them to full class names. Conflicting classes need `tailwind-merge`. Overusing `@apply` brings back the CSS you were trying to avoid.
>
> **Example (real case):** a status badge has no color in production.
>
> ```tsx
> // bug: Tailwind scans source files for complete class names.
> // "bg-green-500" never appears in the code, so it is not generated.
> <span className={`bg-${color}-500 text-white`}>{label}</span>
>
> // fix: write every class in full
> const STATUS = {
>   paid:    "bg-green-500 text-white",
>   pending: "bg-amber-400 text-black",
>   failed:  "bg-red-600 text-white",
> } as const;
> <span className={STATUS[order.status]}>{label}</span>
>
> // second real bug: parent passes className="px-2" but "px-4" still wins
> import { twMerge } from "tailwind-merge";
> const cn = (...c: string[]) => twMerge(c.join(" "));
> cn("px-4 py-2", "px-2");  // "py-2 px-2": the later padding wins
> ```
>
> Works in dev, fails after the production build, which is why it's a favorite interview question.
>
> **Follow-ups:** "How do you do RTL in Tailwind?" → Use logical utilities (`ms-`, `me-`, `ps-`, `start-`) and `rtl:` and `ltr:` variants.
>
> **Learn it:** _No vault lesson yet._

### Q9 · medium · How do you customize MUI consistently? #level/mid

> [!success]- Answer
> **Short answer:** Put everything in the theme: palette, typography, spacing, shape and breakpoints in `createTheme`, plus component defaults and overrides in `theme.components`. Build reusable variants with `styled()` or theme `variants`, and keep `sx` for one-off tweaks.
>
> **Why:** One-off `sx` props scattered around turn into drift. The theme is the single source of truth, and MUI components read from it.
>
> ```ts
> const theme = createTheme({
>   direction: 'rtl',
>   palette: { primary: { main: '#0f6b8f' } },
>   typography: { fontFamily: 'Vazirmatn, sans-serif' },
>   shape: { borderRadius: 8 },
>   components: {
>     MuiButton: {
>       defaultProps: { disableElevation: true },
>       styleOverrides: { root: { textTransform: 'none' } },
>     },
>   },
> });
> ```
>
> Also: extend the TS types for custom palette keys (module augmentation of `Palette`), use `CssVarsProvider` or `cssVariables` for dark mode without re-rendering, and wrap MUI in your own components (`<AppButton>`) so you can change libraries or patterns later. MUI's default styling engine is Emotion, which is runtime CSS-in-JS, so think about its cost and how it works with RSC.
>
> **Example (real case):** design asks for a green "brand" button color that MUI doesn't have, and people keep hard-coding it with `sx`.
>
> ```ts
> // theme.ts: add the color once, with TypeScript support
> declare module "@mui/material/styles" {
>   interface Palette { brand: Palette["primary"] }
>   interface PaletteOptions { brand?: PaletteOptions["primary"] }
> }
> declare module "@mui/material/Button" {
>   interface ButtonPropsColorOverrides { brand: true }
> }
> let theme = createTheme();
> theme = createTheme(theme, {
>   palette: { brand: theme.palette.augmentColor({ color: { main: "#007a37" }, name: "brand" }) },
> });
>
> // usage everywhere
> <Button color="brand" variant="contained">Pay</Button>
> ```
>
> Result: hover, light and dark shades and the text color are computed for you, and `color="brnd"` is a type error.
>
> **Follow-ups:** "`sx` vs `styled`?" → `sx` is inline and quick. `styled` gives a reusable named component.
>
> **Learn it:** _No vault lesson yet._

### Q10 · medium · How do you support RTL (Persian) layouts? #level/mid

> [!success]- Answer
> **Short answer:** Set `dir="rtl"` and `lang="fa"` on `<html>`, write CSS with **logical properties** (`margin-inline-start`, `padding-inline`, `inset-inline-end`, `text-align: start`), mirror icons that show direction but not media controls or logos, and test text that mixes directions. In MUI, use `direction: 'rtl'` plus the stylis RTL plugin.
>
> **Why:** Physical properties (`left`, `margin-right`) are wrong in RTL. Logical properties flip automatically, so the same CSS works for both directions.
>
> ```css
> .item { padding-inline-start: 16px; border-inline-end: 1px solid var(--line); }
> .chevron:dir(rtl) { transform: scaleX(-1); }   /* or [dir="rtl"] .chevron */
> ```
>
> ```ts
> // MUI + Emotion RTL
> import createCache from '@emotion/cache';
> import rtlPlugin from 'stylis-plugin-rtl';
> import { prefixer } from 'stylis';
> const cacheRtl = createCache({ key: 'muirtl', stylisPlugins: [prefixer, rtlPlugin] });
> ```
>
> Edge cases: phone numbers, prices and English product names inside Persian text need `<bdi>` or `unicode-bidi: isolate`. Persian digits (`Intl.NumberFormat('fa-IR')`). Inputs for numbers and emails usually stay `dir="ltr"`. Flex and grid order follows the direction automatically. Animations and swipe gestures may need flipping.
>
> **Example (real case):** the cart drawer opens from the wrong side in the Persian build.
>
> ```css
> /* bug: physical properties */
> .cart-drawer { position: fixed; left: 0; transform: translateX(-100%); }
> .cart-drawer .close { position: absolute; right: 12px; } /* covers the RTL title */
>
> /* fix: logical properties for position */
> .cart-drawer { position: fixed; inset-inline-start: 0; }
> .cart-drawer .close { position: absolute; inset-inline-end: 12px; }
>
> /* transforms are always physical, so flip them yourself */
> .cart-drawer { transform: translateX(-100%); }
> [dir="rtl"] .cart-drawer { transform: translateX(100%); }
> ```
>
> Result: the drawer slides in from the right in Persian and from the left in English, from the same code. Remember that `translate`, gradients' `to left` and background positions don't flip automatically.
>
> **Common wrong answer:** "Just add `direction: rtl` to the body." That flips the text but leaves physical margins and positions wrong.
>
> **Follow-ups:** "Which icons do you NOT mirror?" → Play/pause, checkmarks, logos, clocks.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - HTML and CSS Basics]] · [[Front-end Interview - HTML and CSS Senior]] · [[Front-end Interview - HTML and CSS Expert]]

> [!lesson-nav] Front-end Interview · 10 of 63
> [[Front-end Interview - HTML and CSS Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - HTML and CSS Senior|Next → HTML and CSS Senior]]
