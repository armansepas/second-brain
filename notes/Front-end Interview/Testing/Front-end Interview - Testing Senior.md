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

# Front-end Interview - Testing Senior

> [!abstract] What this covers
> E2E tool choice and keeping a test suite trustworthy. Tapsell mentions Playwright, and SnappShop and Hamrah Mechanic list Playwright or Cypress ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs, and the code has not been run. Treat them as a draft until verified.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer.

### Q6 · hard · Playwright vs Cypress? #level/senior

> [!success]- Answer
> **Short answer:** **Playwright** drives Chromium, Firefox and WebKit from outside the browser. It runs tests in parallel workers by default, handles multiple tabs, origins and iframes, waits automatically on locators, and has an excellent trace viewer. **Cypress** runs inside the browser with a great interactive time-travel runner, but it's weaker with multiple tabs and origins and parallelizes mainly through its paid cloud or CI splitting.
>
> **Why:** The architecture explains the trade-offs. Cypress's in-browser model makes debugging pleasant but limits it to one tab and needs `cy.origin` for cross-origin flows. Playwright controls the browser through CDP and its own protocols, so it can handle OAuth redirects, popups and mobile emulation.
>
> ```ts
> // Playwright
> test('checkout', async ({ page }) => {
>   await page.goto('/cart');
>   await page.getByRole('button', { name: 'Pay' }).click();
>   await expect(page.getByText('Order confirmed')).toBeVisible(); // auto-retrying assertion
> });
> ```
>
> How to choose: Playwright for cross-browser coverage (WebKit matters if Safari or iOS users do), WebView-like checks (Tapsell), auth redirects (Keycloak) and fast CI. Cypress when the team already has it and values its runner. Both support component testing.
>
> Senior extras: run E2E against a **preview deploy**, seed data through an API instead of the UI, reuse logged-in state (`storageState`), and keep traces or videos on failure.
>
> **Example (real case):** logging in through the UI before every test made the suite take 12 minutes. Log in once and reuse the session.
>
> ```ts
> // tests/auth.setup.ts
> import { test as setup, expect } from "@playwright/test";
> setup("log in", async ({ page }) => {
>   await page.goto("/login");
>   await page.getByLabel("Mobile number").fill("09120000000");
>   await page.getByLabel("Code").fill("123456");                     // test OTP on staging
>   await page.getByRole("button", { name: "Log in" }).click();
>   await expect(page.getByRole("link", { name: "My orders" })).toBeVisible();
>   await page.context().storageState({ path: "playwright/.auth/user.json" });
> });
>
> // playwright.config.ts
> projects: [
>   { name: "setup", testMatch: /.*\.setup\.ts/ },
>   { name: "chromium", dependencies: ["setup"],
>     use: { ...devices["Desktop Chrome"], storageState: "playwright/.auth/user.json" } },
> ],
> ```
>
> Result: every test starts already logged in, and the suite runs in parallel in a few minutes.
>
> **Common wrong answer:** "Cypress can't do X at all." Many limits have workarounds now (`cy.origin`). The difference is the architecture and how much friction you hit.
>
> **Follow-ups:** "How do you test logged-in flows fast?" → Log in once in a setup project, save the `storageState`, and reuse it in every test.
>
> **Learn it:** _No vault lesson yet._

### Q7 · hard · What makes tests flaky, and how do you fix it? #level/senior

> [!success]- Answer
> **Short answer:** The usual causes are timing (fixed sleeps, animations, races), shared state (database rows, localStorage, module singletons, a QueryClient cache), real network or real time, and dependence on test order. The fixes are web-first auto-waiting assertions, isolated data per test, mocking at the network boundary, a frozen clock, disabled animations, and a quarantine process so flaky tests are tracked, not ignored.
>
> **Why:** A flaky suite teaches the team to hit "re-run", and real failures then slip through. Make flakiness visible: retries with reporting (Playwright marks tests that passed on retry as "flaky") and a dashboard.
>
> ```ts
> // bad
> await page.click('#save'); await page.waitForTimeout(2000);
> expect(await page.textContent('.toast')).toBe('Saved');
> // good: waits until true or times out
> await page.getByRole('button', { name: 'Save' }).click();
> await expect(page.getByRole('status')).toHaveText('Saved');
> ```
>
> Checklist:
> - Unit and integration: a fresh QueryClient and store per test, `vi.useFakeTimers()` for time, `server.resetHandlers()`, and no reliance on test order (run with `--sequence.shuffle`).
> - E2E: unique data per test (`order-${testInfo.workerIndex}-${Date.now()}`), seeding through the API, `prefers-reduced-motion` or disabled animations, stable selectors (roles, not CSS chains), and wait on network responses (`page.waitForResponse`) when needed.
> - Environment: pin browser versions, pin the timezone and locale (Persian dates), and give CI containers enough resources.
>
> **Example (real case):** "Delivery: tomorrow" passes on laptops in Tehran but fails in CI every night after 20:30.
>
> ```ts
> // bug: depends on the real clock and the machine's time zone (CI runs in UTC,
> // so between 20:30 UTC and midnight it is already "tomorrow" in Tehran)
> await expect(page.getByText("Delivery: tomorrow")).toBeVisible();
>
> // fix (Playwright): fixed time zone and clock
> // playwright.config.ts
> use: { timezoneId: "Asia/Tehran", locale: "fa-IR" },
> // in the test
> await page.clock.setFixedTime(new Date("2026-12-06T10:00:00+03:30"));
> await page.goto("/product/42");
> await expect(page.getByText("Delivery: tomorrow")).toBeVisible();
>
> // fix (Vitest): TZ=Asia/Tehran in the test script, and
> vi.setSystemTime(new Date("2026-12-06T10:00:00+03:30"));
> ```
>
> Result: the test gives the same answer at any hour and on any machine.
>
> **Common wrong answer:** "Increase the timeout." That hides the race and slows the suite.
>
> **Follow-ups:** "When are retries OK?" → In E2E, as a safety net *with reporting*. Never silently.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Testing Basics]] · [[Front-end Interview - Testing Intermediate]] · [[Front-end Interview - Testing Expert]]

> [!lesson-nav] Front-end Interview · 35 of 63
> [[Front-end Interview - Testing Intermediate|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Testing Expert|Next → Testing Expert]]
