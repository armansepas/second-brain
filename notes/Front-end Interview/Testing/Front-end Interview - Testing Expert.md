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
tags: [interview, front-end-interview, testing]
---

# Front-end Interview - Testing Expert

> [!abstract] What this covers
> Testing strategy at the level of a team or library: testing a design system (Tapsell and Azki mention design systems and Storybook) and treating coverage as a signal rather than a goal ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q8 · expert · How do you test a design system? #level/senior

> [!success]- Answer
> **Short answer:** In layers. **Stories** are the test cases. Storybook **interaction tests** (play functions) cover behavior. **Visual regression** (Chromatic, or Playwright screenshots) catches pixel changes. **axe** checks every story for a11y. **Type tests** protect the public props API. Plus unit tests for tricky logic (focus management, keyboard handling).
>
> **Why:** Design system components are used everywhere, so a regression ships to every product. Most bugs are visual or a11y bugs that unit tests can't see.
>
> ```tsx
> // Button.stories.tsx (Storybook 9-style play context; older versions use within(canvasElement))
> export const Disabled: Story = {
>   args: { disabled: true, children: 'Pay' },
>   play: async ({ canvas, userEvent, args }) => {
>     await userEvent.click(canvas.getByRole('button', { name: 'Pay' }));
>     await expect(args.onClick).not.toHaveBeenCalled();
>   },
> };
> ```
> ```ts
> // type test (expect-type / vitest typecheck)
> expectTypeOf<ButtonProps['variant']>().toEqualTypeOf<'primary' | 'ghost' | undefined>();
> ```
>
> What to cover: every variant × size × state (hover, focus, disabled, loading), **RTL and LTR**, light and dark themes, long Persian text and overflow, keyboard paths for composite widgets (menu, combobox, tabs), and reduced motion. Gate PRs on visual diffs that are reviewed and approved, not auto-accepted. Use semantic versioning and changelogs so consumers know about breaking changes.
>
> **Example (real case):** a padding change in `Button` shifted the `Select` next to it by 2px in a toolbar. Only a visual test across all stories caught it.
>
> ```ts
> // tests/visual.spec.ts — one screenshot per Storybook story
> import { test, expect } from "@playwright/test";
> import index from "../storybook-static/index.json";
>
> const stories = Object.values(index.entries).filter((e: any) => e.type === "story");
> for (const s of stories as any[]) {
>   test(s.id, async ({ page }) => {
>     await page.goto(`/iframe.html?id=${s.id}&viewMode=story`);
>     await expect(page).toHaveScreenshot(`${s.id}.png`, { animations: "disabled" });
>   });
> }
> // CI output: 1 failed  toolbar--with-filters.png  (412 pixels differ)
> ```
>
> The failing screenshot points to the `Toolbar` story, which nobody touched. That is exactly the kind of regression unit tests can't see.
>
> **Common wrong answer:** "Snapshot tests of the rendered HTML." They're noisy, they miss CSS regressions and people rubber-stamp them.
>
> **Follow-ups:** "How do you keep visual tests stable?" → Fixed fonts and viewport, disabled animations, and mocked dates and data.
>
> **Learn it:** _No vault lesson yet._

### Q9 · expert · Is coverage a good goal? #level/senior

> [!success]- Answer
> **Short answer:** It's a useful **signal** and a bad **target**. Low coverage on risky code (payments, auth, pricing) is a warning. High coverage proves nothing, because a test can execute a line without asserting anything about it. Use **mutation testing** to measure test strength and **contract tests** to catch API drift.
>
> **Why:** Goodhart's law: when a measure becomes a target, it stops being a good measure. Teams forced to hit 90% write assertion-free tests over getters.
>
> Better practices:
> - **Diff coverage** in CI: new or changed code must be tested, and legacy code isn't punished.
> - **Mutation testing** (Stryker for JS/TS): it changes code (`>` to `>=`, removes calls), and if no test fails, the tests are weak there.
> - **Contract testing:** consumer-driven contracts (Pact) or schema checks against the OpenAPI spec, so a backend change that breaks the frontend fails in CI, not in production.
> - **Risk-based focus:** money, auth, data loss and accessibility of key flows.
> - **Production signals:** error tracking and RUM catch what tests miss. Tests and monitoring work together.
>
> **Example (real case):** free shipping has 100% coverage, and a boundary bug still shipped.
>
> ```ts
> // shipping.ts
> export const shippingFee = (total: number) => (total > 500_000 ? 0 : 35_000);
> // spec: free shipping from 500,000 toman *inclusive*
>
> // shipping.test.ts: 100% lines and branches
> expect(shippingFee(600_000)).toBe(0);
> expect(shippingFee(100_000)).toBe(35_000);
>
> // Stryker report (simplified):
> //   Survived  shipping.ts:2  ">"  ->  ">="
> //   Mutation score: 50%
>
> // the missing test, which also exposes the real bug
> expect(shippingFee(500_000)).toBe(0);  // fails: returns 35,000
> ```
>
> Coverage said every line ran. The surviving mutant pointed straight at the untested boundary, where the real bug was.
>
> **Common wrong answer:** "We have 95% coverage, so we're safe."
>
> **Follow-ups:** "Branch vs line coverage?" → Branch coverage is stricter. Both `if` paths must run.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Testing Basics]] · [[Front-end Interview - Testing Intermediate]] · [[Front-end Interview - Testing Senior]]

> [!lesson-nav] Front-end Interview · 36 of 63
> [[Front-end Interview - Testing Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Accessibility Basics|Next → Accessibility Basics]]
