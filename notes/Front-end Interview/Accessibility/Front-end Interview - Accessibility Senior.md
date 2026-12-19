---
type: interview
status: draft
sources: ["[[src 2026-12-06 jobinja frontend postings]]"]
topics: ["[[_Front-end Interview|Front-end Interview]]"]
lessons: ["[[Programming Fundamentals Testing Basics]]"]
questions: 2
created: 2026-12-06
updated: 2026-12-06
verified:
review_after: 2027-06-06
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
levels: [senior]
aliases: []
tags: [interview, front-end-interview, accessibility]
---

# Front-end Interview - Accessibility Senior

> [!abstract] What this covers
> The senior rung: building complex accessible widgets, and testing accessibility as part of the workflow. Tapsell's design-system work, Hamrah Mechanic's MUI customization and SnappShop's WCAG requirement all lead here. See [[src 2026-12-06 jobinja frontend postings]].

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q6 · hard · How do you build an accessible custom select or combobox? #level/senior

> [!success]- Answer
> **Short answer:** Follow the WAI-ARIA Authoring Practices (APG) combobox or listbox pattern. The input has `role="combobox"`, `aria-expanded`, `aria-controls` pointing to a `role="listbox"`, and `aria-activedescendant` pointing to the highlighted `role="option"`. Focus stays in the input. Arrow keys move the highlight, Enter selects, Escape closes, Home and End jump, and typing filters or does type-ahead. Selected options get `aria-selected`. In real projects, prefer a tested headless library (React Aria, Radix, Downshift, MUI Autocomplete) and customize its styles.
>
> **Why:** Native `<select>` is accessible but hard to style. Custom ones are where most a11y bugs live, because the keyboard and screen-reader contract is large.
>
> | Key | Expected behavior |
> |---|---|
> | ↓ / ↑ | open the list / move the highlight |
> | Enter | select the highlighted option, close |
> | Esc | close (second Esc may clear the input) |
> | Home / End | first / last option |
> | Printable characters | filter (combobox) or jump to matching option (listbox) |
> | Tab | close and move on, without trapping focus |
>
> Why `aria-activedescendant` instead of moving real focus to each option: the user keeps typing in the input while the screen reader announces the highlighted option.
>
> Other details: options need unique, stable IDs (`useId`); the list needs a visible highlight beyond color; announce the result count through a polite live region ("5 suggestions"); label the input with a visible `<label>`; for multi-select, announce selected chips and make them removable by keyboard. In RTL layouts, left and right arrow keys in horizontal menus should follow the visual direction.
>
> A quick check: can you use it with the keyboard alone, and does VoiceOver or NVDA announce the name, role, expanded state and the current option?
>
> **Example (real case):** a "City" autocomplete in an address form, built with divs. Arrow keys do nothing and the screen reader doesn't know a list opened.
>
> ```tsx
> // fix: use a component that already implements the APG combobox pattern
> import Autocomplete from "@mui/material/Autocomplete";
> import TextField from "@mui/material/TextField";
>
> <Autocomplete
>   options={cities}                         // [{ id: 1, name: "Tabriz" }, …]
>   getOptionLabel={(c) => c.name}
>   noOptionsText="No city found"
>   renderInput={(params) => <TextField {...params} label="City" />}
> />
>
> // test the keyboard behavior like a user
> await user.type(screen.getByRole("combobox", { name: "City" }), "Tab");
> await user.keyboard("{ArrowDown}{Enter}");
> expect(screen.getByRole("combobox", { name: "City" })).toHaveValue("Tabriz");
> ```
>
> Result: the combobox role, `aria-expanded`, active option and keyboard support come built in, and the test proves they work.
>
> **Common wrong answer:** "I added `role="listbox"`, so it's accessible." Roles promise behaviors; without keyboard support the promise is broken.
>
> **Follow-ups:** "When should you just use native `<select>`?" → short, simple option lists, especially on mobile, where the native picker is the best UX.
>
> **Learn it:** _No vault lesson yet._ · see also [[Front-end Interview - Live Coding Senior]] (autocomplete)

### Q7 · hard · How do you test accessibility? #level/senior

> [!success]- Answer
> **Short answer:** In layers. Automated checks (axe-core through jest-axe/vitest-axe, Playwright's axe integration, Storybook's a11y addon, Lighthouse in CI) catch a meaningful share of issues, commonly quoted as roughly a third. They can't judge whether alt text makes sense or whether the focus order is logical. Add manual checks: keyboard-only walkthroughs, screen readers (NVDA on Windows, VoiceOver on macOS/iOS, TalkBack on Android), zoom to 200–400% and reflow at 320 px wide, reduced motion, and high-contrast or forced-colors mode.
>
> **Why:**
>
> ```ts
> // Component test: role-based queries are themselves an a11y check
> import { render, screen } from "@testing-library/react";
> import userEvent from "@testing-library/user-event";
> import { axe } from "vitest-axe";
>
> test("address dialog is accessible and keyboard-operable", async () => {
>   const { container } = render(<AddressDialog open />);
>   expect(await axe(container)).toHaveNoViolations();
>
>   const dialog = screen.getByRole("dialog", { name: /edit address/i });
>   await userEvent.keyboard("{Escape}");
>   expect(dialog).not.toBeInTheDocument();
> });
> ```
>
> ```ts
> // E2E: scan whole pages in real browsers
> import AxeBuilder from "@axe-core/playwright";
> test("checkout has no WCAG A/AA violations", async ({ page }) => {
>   await page.goto("/checkout");
>   const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
>   expect(results.violations).toEqual([]);
> });
> ```
>
> Process matters as much as tools: put a11y acceptance criteria in tickets, include keyboard and screen-reader checks in the PR checklist, fix issues in design-system components (one fix helps every screen), and do periodic manual audits of key flows (sign-up, checkout, order tracking).
>
> Testing Library's guidance to query by role and name (`getByRole("button", { name: "Save" })`) means tests fail when an element loses its accessible name. That's a free regression check.
>
> **Example (real case):** an axe check in a component test finds a coupon field labelled only by its placeholder.
>
> ```tsx
> import { axe } from "jest-axe";   // Vitest: the vitest-axe package has the same API
>
> test("checkout form has no axe violations", async () => {
>   const { container } = render(<CheckoutForm />);
>   expect(await axe(container)).toHaveNoViolations();
> });
> // fails with:
> //   label: Form elements must have labels
> //   <input name="coupon" placeholder="Coupon code">
>
> // fix
> <label htmlFor="coupon">Coupon code</label>
> <input id="coupon" name="coupon" placeholder="e.g. OFF10" />
> ```
>
> Axe found it in milliseconds. A keyboard run is still needed to check that Tab moves through the form in a sensible order.
>
> **Common wrong answer:** "Lighthouse a11y score is 100, so we're accessible." The score only covers automatable rules.
>
> **Follow-ups:** "What's the fastest manual check?" → unplug the mouse and complete the main flow with Tab, Enter, Space and the arrow keys.
>
> **Learn it:** [[Programming Fundamentals Testing Basics]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Accessibility Basics]] · [[Front-end Interview - Accessibility Intermediate]] · [[Front-end Interview - Accessibility Expert]]

> [!lesson-nav] Front-end Interview · 39 of 63
> [[Front-end Interview - Accessibility Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Accessibility Expert|Next → Accessibility Expert]]
