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
tags: [interview, front-end-interview, behavioral]
---

# Front-end Interview - Behavioral Basics

> [!abstract] What this covers
> The two openers that come up in every interview, including all five of these companies. Prepare them like code: written down, rehearsed and short ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs. The skeletons have placeholders like [your project]: fill them with your own real stories.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer. Answer with **STAR**: **S**ituation, **T**ask, **A**ction, **R**esult.

### Q1 · easy · Walk me through a project you're proud of.

> [!success]- Answer
> **Short answer:** Pick **one** project with real scale and a measurable result, and tell it in about 2 minutes: the context, your role, the hardest decision and its trade-off, and the outcome with a number. Then stop and let them dig in.
>
> **What they're testing:** whether you can communicate clearly, how much you owned, and your technical depth (they'll pick a detail and go deeper).
>
> **STAR outline:**
> - **S:** "[Company/product], [N users / traffic], [team size]. The [checkout / tracking / dashboard] had [problem: slow, buggy, hard to change]."
> - **T:** "I owned [the frontend architecture / the migration / the feature] from design to release."
> - **A:** "I [chose X over Y because…], [built…], [worked with backend on the API contract…], [added tests / monitoring]."
> - **R:** "[LCP from 4.1 s to 2.2 s / conversion +x% / bug reports −y% / release time halved]. What I'd do differently: [one honest point]."
>
> **Sample skeleton:** "At [company] I led the rebuild of [area] in [React/Next.js + TS]. The main challenge was [concrete problem]. I proposed [approach], weighed it against [alternative] because [trade-off], and rolled it out [incrementally behind flags]. The result was [metric]. The part I'm proudest of is [decision], and I'd [improvement] next time."
>
> **Sample answer (STAR):** *an illustration with realistic numbers. Swap in your own project.*
> - **S:** Our car-parts marketplace rendered product pages on the client. LCP on mid-range Android phones was 4.3 s, and organic traffic had been flat for a year.
> - **T:** I owned moving 40k product and category pages to Next.js without freezing feature work.
> - **A:** I chose ISR for category pages and SSR for product pages (live stock), moved one route at a time behind a flag, lazy-loaded the reviews widget (−180 KB JS) and added Lighthouse CI budgets.
> - **R:** p75 LCP went from 4.3 s to 2.1 s and organic sessions rose 22% in three months. The budgets have since blocked two regressions.
>
> *What the interviewer listens for:* They listen for one project, clear ownership ("I", not "we"), a real trade-off (ISR vs SSR) and a number. Keep it to about 2 minutes and expect them to dig into the hardest part.
>
> **Red flags to avoid:** "we did" with no "I"; no numbers; a 10-minute monologue; a project you can't go deep on; badmouthing the old team.
>
> **Follow-ups:** "What was the hardest bug?" · "What would you change?" · "How did you test it?" Have those details ready.
>
> **Learn it:** _No vault lesson yet._

### Q2 · easy · Why this company?

> [!success]- Answer
> **Short answer:** Connect **their product and technical challenges** to **your experience and what you want to work on next**. Name one specific problem you'd enjoy solving there. Avoid generic answers ("big company, good culture").
>
> **What they're testing:** motivation, whether you did your homework, and whether you're likely to stay.
>
> **Per company (from the postings):**
> - **SnappBox:** last-mile delivery, couriers on flaky networks → PWA and offline work, an Nx monorepo, an Angular→React migration, AI-assisted development.
> - **Azki:** insurance comparison and purchase → complex forms, trust, Next.js performance and SEO, Keycloak auth, mentoring juniors.
> - **SnappShop:** quick commerce at high traffic → SSR/SSG, Core Web Vitals, e-commerce scale. *(The posting is marked expired; check whether it's still open.)*
> - **Tapsell:** ad-tech SDKs running inside thousands of apps → vanilla JS, SolidJS, bundle budgets, old webviews. This is about engineering craft more than product UI.
> - **Hamrah Mechanic:** car marketplace and inspections → Next.js, MUI, PWA, taking ownership of features end to end.
>
> **Skeleton:** "I've spent [N years] on [relevant area]. [Company]'s [specific challenge from the posting] is exactly the kind of problem I want to own. For example, [your related experience]. I'd also like to grow in [something they offer: monorepo scale / SDK engineering / mentoring]."
>
> **Sample answer (STAR):** *an illustration with realistic numbers. Swap in your own project.*
> - **S:** (Tapsell) For two years I built a checkout widget that runs inside partner websites, so I know what it's like to ship code into pages you don't control.
> - **T:** I want a role where that is the whole product.
> - **A:** Your posting lists vanilla JS, SolidJS, bundle budgets and old Android WebViews. Those are exactly the problems I hit when our widget broke on a partner's Android 7 WebView.
> - **R:** I cut that widget from 64 KB to 19 KB. Keeping your SDK small and fast on low-end devices is the problem I'd most like to own.
>
> *What the interviewer listens for:* Specific beats generic: name their product, a line from the posting and one problem you want to solve. Swap the company and the story for each interview.
>
> **Red flags:** salary as the only reason; not knowing what the product does; reading the posting back to them word for word.
>
> **Learn it:** [[src 2026-12-06 jobinja frontend postings]]

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Behavioral Intermediate]] · [[Front-end Interview - Behavioral Senior]] · [[Front-end Interview - Behavioral Expert]]

> [!lesson-nav] Front-end Interview · 57 of 63
> [[Front-end Interview - Live Coding Expert|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - Behavioral Intermediate|Next → Behavioral Intermediate]]
