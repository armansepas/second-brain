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
tags: [interview, front-end-interview, testing]
---

# Front-end Interview - Testing Basics

> [!abstract] What this covers
> The basic vocabulary of frontend testing: the test levels and the two test runners these postings mention. Azki, SnappShop, Tapsell and Hamrah Mechanic name testing tools, and SnappBox asks for automated testing ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q1 · easy · Unit vs integration vs E2E: what do you put where?

> [!success]- Answer
> **Short answer:** **Unit** tests cover pure logic in isolation (formatters, reducers, validators). **Integration** tests render a component with its real children and a mocked network and check what the user sees. **E2E** tests drive a real browser against a running app for a few critical journeys (login, checkout). Most frontend confidence per minute comes from integration tests.
>
> **Why:** The classic "pyramid" says many unit tests and few E2E tests. Kent C. Dodds' "testing trophy" puts static analysis (TS, ESLint) at the base and the **integration** layer as the biggest. Component tests that render real children catch wiring bugs that unit tests miss, and they're much faster and less flaky than E2E.
>
> | Level | Tool | Example |
> |---|---|---|
> | Static | TypeScript, ESLint | wrong prop type |
> | Unit | Vitest/Jest | `formatPrice(120000, 'fa-IR')` |
> | Integration | Vitest + React Testing Library + MSW | the cart page shows totals after the API responds |
> | E2E | Playwright/Cypress | log in → add to cart → pay (sandbox) |
>
> Rules of thumb: test **behavior**, not implementation. Every bug fix gets a regression test at the lowest level that can reproduce it. Keep E2E tests to the journeys where breaking costs money.
>
> **Example (real case):** one coupon feature, tested at the three levels, and what each one catches.
>
> ```ts
> // unit: the math (catches rounding and percent bugs)
> expect(applyCoupon(200_000, { type: "percent", value: 10 })).toBe(180_000);
>
> // integration: form + real children + MSW (catches wiring bugs,
> // e.g. the Apply button is type="button" so Enter does nothing)
> render(<Cart />);
> await user.type(screen.getByLabelText(/coupon/i), "OFF10{Enter}");
> expect(await screen.findByText(/180,000/)).toBeVisible();
>
> // E2E: the whole journey on staging (catches deploy/config bugs,
> // e.g. the coupon API URL is wrong in production env vars)
> await page.getByLabel("Coupon").fill("OFF10");
> await page.getByRole("button", { name: "Apply" }).click();
> await expect(page.getByText("180,000")).toBeVisible();
> ```
>
> Each layer catches a different kind of bug. That's why you need a mix of all three, not 100% of one.
>
> **Common wrong answer:** "100% unit test coverage means it works." Unit tests with mocked children can all pass while the screen is broken.
>
> **Follow-ups:** "Where do snapshot tests fit?" → Rarely. They break on every markup change and people approve them without reading. Prefer explicit assertions.
>
> **Learn it:** _No vault lesson yet._

### Q2 · easy · Jest vs Vitest?

> [!success]- Answer
> **Short answer:** Their APIs are almost the same (`describe`, `it`, `expect`, mocks). **Vitest** runs on Vite's transform pipeline, so it handles ESM and TypeScript natively, shares your Vite config and is fast in watch mode. **Jest** is older, has a huge ecosystem and is everywhere in legacy projects, but ESM and TS need extra configuration (babel-jest or ts-jest, or experimental ESM).
>
> **Why:** In a Vite or modern monorepo, Vitest avoids keeping a second transform setup. Tapsell uses Vite + Vitest. Hamrah Mechanic and SnappShop mention Jest or Vitest.
>
> ```ts
> // vitest.config.ts
> import { defineConfig } from 'vitest/config';
> export default defineConfig({
>   test: { environment: 'jsdom', setupFiles: ['./test/setup.ts'], globals: true },
> });
>
> // test
> import { describe, it, expect, vi } from 'vitest';
> it('debounces', () => {
>   vi.useFakeTimers();
>   const fn = vi.fn(); const d = debounce(fn, 300);
>   d(); d(); vi.advanceTimersByTime(300);
>   expect(fn).toHaveBeenCalledTimes(1);
> });
> ```
>
> Differences worth knowing: `vi` vs `jest` for mocks; Vitest can run tests in a **real browser** (browser mode) in addition to jsdom or happy-dom; both support coverage (Vitest through v8 or istanbul). Migrating is mostly renaming `jest.fn` to `vi.fn` and fixing module mocks.
>
> **Example (real case):** upgrading an ESM-only package breaks Jest but not Vitest.
>
> ```bash
> # after: npm i nanoid@5   (ESM-only)
> npx jest
> #  SyntaxError: Cannot use import statement outside a module
> #  > 1 | import { nanoid } from "nanoid";
>
> # Jest workaround: transform that package too (jest.config.js)
> #  transformIgnorePatterns: ["/node_modules/(?!nanoid)/"]
>
> npx vitest run
> #  ✓ src/cart/cart.test.ts (12 tests) 180ms
> ```
>
> Vitest uses the same ESM pipeline as Vite, so ESM-only dependencies work with no extra configuration.
>
> **Follow-ups:** "jsdom vs happy-dom?" → happy-dom is faster but less complete. jsdom is the safer default.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Testing Intermediate]] · [[Front-end Interview - Testing Senior]] · [[Front-end Interview - Testing Expert]]

> [!lesson-nav] Front-end Interview · 33 of 63
> [[Front-end Interview - PWA Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Testing Intermediate|Next → Testing Intermediate]]
