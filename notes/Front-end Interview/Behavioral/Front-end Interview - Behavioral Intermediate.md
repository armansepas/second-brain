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
levels: [mid]
aliases: []
tags: [interview, front-end-interview, behavioral]
---

# Front-end Interview - Behavioral Intermediate

> [!abstract] What this covers
> Working with other people: product, design and backend (all five postings), code reviews (Azki, Tapsell, Hamrah Mechanic) and debugging stories ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs. The skeletons have placeholders like [your project]: fill them with your own real stories.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer. Answer with STAR.

### Q3 · medium · Tell me about a disagreement with a designer or PM. #level/mid

> [!success]- Answer
> **Short answer:** Show that you understood **their goal**, made the cost or risk visible with data or a quick prototype, offered **options** instead of a flat "no", and **committed** once the decision was made, even if it wasn't your preference.
>
> **What they're testing:** collaboration, whether ego gets in the way, and whether you can turn "this is hard" into choices.
>
> **STAR outline:**
> - **S:** "The design for [feature] had [animation / layout / interaction] that [hurt performance on low-end Android / broke a11y / needed a backend change]."
> - **T:** "We had to ship by [date] without hurting [metric/users]."
> - **A:** "I asked what the design was trying to achieve ([goal]). I built a quick prototype and measured [INP / bundle size]. I proposed (a) [cheaper version], (b) the full version in two phases, (c) [alternative]. We picked [option]."
> - **R:** "We shipped on time, [metric held/improved], and the designer and I now review [performance / feasibility] together at the design stage."
>
> **Sample answer (STAR):** *an illustration with realistic numbers. Swap in your own project.*
> - **S:** Design wanted the insurance quote list to animate all 30 cards in with a staggered blur. About 60% of our users are on low-end Android.
> - **T:** Ship in two weeks without hurting responsiveness.
> - **A:** I asked what the animation was for (making the results feel alive while prices load). I built both versions in a day and measured: the full effect pushed INP to 480 ms on a Galaxy A10. I offered three options, and we picked a skeleton shimmer plus a fade on the first 6 cards.
> - **R:** We shipped on time with INP at 150 ms. Design now invites a frontend developer to every motion-heavy design review.
>
> *What the interviewer listens for:* They want to hear that you understood the other person's goal, used data instead of opinions, offered options, and kept the relationship good.
>
> **Red flags:** "I was right and they were wrong"; escalating without talking first; going along silently and then complaining.
>
> **Follow-ups:** "What if they overruled you?" → Disagree and commit, document the risk, and measure after launch.
>
> **Learn it:** _No vault lesson yet._

### Q4 · medium · How do you give code review feedback? #level/mid

> [!success]- Answer
> **Short answer:** Review for **correctness, security and clarity first** and style last (linters should handle style). Ask questions instead of handing down verdicts, explain *why*, label nits as optional, praise good work, and keep reviews fast. Approve with small comments when you trust the author. Pair on anything large.
>
> **What they're testing:** whether you raise the team's quality without blocking or demoralizing people. This is a senior responsibility in the Azki and Tapsell postings.
>
> **What a good review covers:**
> 1. Does it do what the ticket says? Edge cases (empty, error, loading, RTL, slow network)?
> 2. Security (XSS sinks, secrets, auth checks) and performance (re-renders, bundle size)?
> 3. Tests that would fail if the code broke?
> 4. Readability and fitting existing patterns?
> 5. Nits, marked as such.
>
> **Phrasing examples:**
> - "What happens if `items` is empty here? Could we render the empty state?" (a question, not an order)
> - "nit (non-blocking): could rename `d` to `deliveryDate`."
> - "Blocking: this puts the token in localStorage. Let's keep it in the httpOnly cookie because [XSS reason]."
>
> **Skeleton story:** "On [team], reviews were slow and nitpicky. I [introduced a PR template / lint rules for style / a 24-hour review target / conventional comment labels], and [review time dropped / juniors started asking more questions]."
>
> **Sample answer (STAR):** *an illustration with realistic numbers. Swap in your own project.*
> - **S:** PRs on our team waited 2 days for a first review, and juniors said the comments felt harsh.
> - **T:** As the senior on the team, I wanted reviews that were faster and taught people something.
> - **A:** I moved style rules into ESLint and Prettier in CI, added a PR template with a "how to test" section, and started labeling comments (blocking / nit / question). When a junior's PR stored the JWT in localStorage, I wrote a blocking comment explaining the XSS risk and paired with them for 30 minutes on the httpOnly cookie version.
> - **R:** Median time to first review fell from 2 days to 5 hours. That junior later caught the same issue in someone else's PR.
>
> *What the interviewer listens for:* They listen for review priorities (correctness and security before style), a kind tone, automation for nits, and teaching instead of rewriting.
>
> **Red flags:** rewriting other people's PRs yourself; "LGTM" without reading; style arguments that a linter should settle.
>
> **Learn it:** _No vault lesson yet._

### Q5 · medium · Tell me about a hard bug you fixed. #level/mid

> [!success]- Answer
> **Short answer:** Walk through a **systematic process**: reproduce → narrow it down (bisect, logs, profiler, network panel) → find the **root cause** → fix → add a **regression test** → share what you learned (or add monitoring). Good stories are race conditions, hydration mismatches, memory leaks, timezone or locale bugs and caching bugs.
>
> **What they're testing:** how you debug, persistence, and whether you fix the cause or just the symptom.
>
> **STAR outline:**
> - **S:** "Users on [device / browser] saw [stale prices / a blank screen / the wrong order status] about [x%] of the time. We couldn't reproduce it locally."
> - **T:** "I took ownership of finding the root cause."
> - **A:** "I [added logging/Sentry breadcrumbs], reproduced it with [CPU throttling / a slow 3G profile / a specific locale], and found [responses arriving out of order / a service worker serving an old shell / a `Date` parsed in local time on the server vs the client]. Fix: [AbortController / cache versioning / formatting in UTC]. I added [a test] and [an alert]."
> - **R:** "The error rate dropped from [x] to [y]. I wrote a short post-mortem, and we added [lint rule / checklist item]."
>
> **Sample answer (STAR):** *an illustration with realistic numbers. Swap in your own project.*
> - **S:** After a promo started, about 2% of shoppers saw the old price in their cart. Nobody could reproduce it.
> - **T:** I took ownership because it was causing refunds.
> - **A:** Sentry breadcrumbs showed every affected user had the PWA installed. With an installed PWA I found the service worker served `/api/cart` cache-first from an old precache rule. I switched API routes to network-first with a 3 s timeout, versioned the cache name, and added a Playwright test that changes a price and checks the cart.
> - **R:** Price complaints went from about 40 a week to zero. We also added a review checklist item for every new service worker caching rule.
>
> *What the interviewer listens for:* They want a method (data → reproduce → root cause → fix → regression test → prevention), not luck or a `setTimeout` patch.
>
> **Red flags:** "I added a `setTimeout` and it went away"; no root cause; blaming another team.
>
> **Follow-ups:** "How would you catch it earlier next time?" → A test, monitoring or a lint rule.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Behavioral Basics]] · [[Front-end Interview - Behavioral Senior]] · [[Front-end Interview - Behavioral Expert]]

> [!lesson-nav] Front-end Interview · 58 of 63
> [[Front-end Interview - Behavioral Basics|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Behavioral Senior|Next → Behavioral Senior]]
