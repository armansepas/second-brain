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
tags: [interview, front-end-interview, behavioral]
---

# Front-end Interview - Behavioral Expert

> [!abstract] What this covers
> The hardest senior conversations: owning a wrong decision, explaining trade-offs to non-technical people (Azki asks for this directly) and getting a team to adopt something new (Tapsell: "evaluate new technologies and present clear engineering rationale") ([[src 2026-12-06 jobinja frontend postings]]).

> [!ai] Added context, not from a source
> These answers are written from model knowledge, not yet checked against freshly fetched official docs. The skeletons have placeholders like [your project]: fill them with your own real stories.

> [!tip] How to use it
> Read the question, answer out loud, then open the answer. Answer with STAR.

### Q9 · expert · Tell me about a technical decision you got wrong. #level/senior

> [!success]- Answer
> **Short answer:** Choose a real mistake with real consequences, but not a disaster that's still unresolved. Explain what you knew **at the time** and why the decision seemed right, **how you noticed** it was wrong, **what you did** to reverse or contain it, and **what you changed in your process** so it doesn't happen again.
>
> **What they're testing:** self-awareness, honesty, learning, and whether you can be trusted with decisions.
>
> **STAR outline:**
> - **S:** "On [project] I chose [global Redux for all server data / a heavy UI library / building our own date picker / micro-frontends too early]."
> - **T:** "The goal was [speed / consistency]. Given [constraints], it looked reasonable."
> - **A:** "After [N months], [symptom: stale data bugs / a 300 KB bundle / slow onboarding]. I [measured it], [wrote a short RFC], and we [migrated to React Query step by step / replaced it]."
> - **R:** "[Bugs dropped / bundle −x KB]. What I changed: I now [write an ADR with exit criteria / spike first / ask for a second opinion on irreversible choices]."
>
> **Sample answer (STAR):** *an illustration with realistic numbers. Swap in your own project.*
> - **S:** On a new admin dashboard, I put all server data in Redux with hand-written thunks, because the team already knew Redux.
> - **T:** The goal was to ship fast with familiar tools.
> - **A:** Six months later we had stale-data bugs and about 120 lines of boilerplate per endpoint. I counted that 14 of our 40 bugs were stale data, wrote an RFC, and we moved server state to TanStack Query one page at a time, keeping Redux only for UI state.
> - **R:** Stale-data bugs dropped to almost zero, and a new endpoint took about 15 lines. Now every library choice gets a short ADR that says when we'd reverse it.
>
> *What the interviewer listens for:* They want honest ownership, the reasoning you had at the time, how you noticed the problem, and a lasting process change, with no blaming.
>
> **Red flags:** a fake weakness ("I care too much"); blaming others; a mistake with no lesson; not being able to name one at all.
>
> **Follow-ups:** "How do you tell reversible decisions from irreversible ones?" → Move fast on two-way doors, slow down and get review on one-way doors.
>
> **Learn it:** _No vault lesson yet._

### Q10 · expert · Explain a technical trade-off to a non-technical stakeholder. #level/senior

> [!success]- Answer
> **Short answer:** Translate it into what they care about: **user impact, risk, time and money**. Offer **two or three options** with clear consequences, recommend one, and avoid jargon (or define it in one sentence). Check that they understood, and write the decision down.
>
> **What they're testing:** communication with product and business people. Azki asks for the ability to "explain technical concepts to non-technical stakeholders".
>
> **Example: SSR vs client-side rendering for the product pages:**
> > "Option A: we render pages on the server. Google indexes them fully and they appear about a second faster on phones. Our estimate is [x]% more organic traffic. It costs about 2 extra weeks and a bit more server cost.
> > Option B: keep the current setup. We ship 2 weeks earlier, but search visibility stays weak.
> > My recommendation is A for product and category pages only, which gets most of the benefit for about one week of work."
>
> **Techniques:** analogies (a cache is "a photocopy we keep near the door"); numbers over adjectives; showing a prototype or a Lighthouse comparison; making the cost of *not* doing it visible.
>
> **Sample answer (STAR):** *an illustration with realistic numbers. Swap in your own project.*
> - **S:** Before a campaign, marketing asked to load a live-chat widget, two analytics tags and a heatmap tool on the landing page.
> - **T:** Explain to the head of marketing why loading all of them up front would hurt the campaign.
> - **A:** I didn't say "main-thread blocking". I showed a side-by-side video in which the page appeared 2.5 s later on a cheap phone. I gave three options: everything up front (our past data suggested about 10% fewer sign-ups), load the scripts after the page is usable (same data, one day of work), or chat only on the pricing page. I recommended the second.
> - **R:** They chose it. LCP stayed under 2.5 s, and the campaign converted 8% better than the previous one.
>
> *What the interviewer listens for:* They listen for no jargon, options with business numbers, a clear recommendation, and the decision written down.
>
> **Red flags:** jargon dumps; one option presented as the only one; sounding condescending.
>
> **Learn it:** _No vault lesson yet._

### Q11 · expert · How would you get the team to adopt something new (App Router, a new state library)? #level/senior

> [!success]- Answer
> **Short answer:** Start with the **problem**, not the tool. Write a short **RFC** (the problem, options, recommendation, risks, rollout, exit criteria), build a **proof of concept on a real feature**, define **success metrics**, get feedback and buy-in, then roll out **step by step** with docs, codemods, lint rules and pairing, and keep a rollback plan.
>
> **What they're testing:** influence without authority, change management and technical judgment.
>
> **Example: moving server data from Redux to TanStack Query:**
> 1. **Problem:** 40% of frontend bugs are stale or duplicated server data, and there's a lot of boilerplate per endpoint.
> 2. **RFC:** compare RTK Query vs TanStack Query vs the status quo, recommend one, and say why.
> 3. **POC:** migrate the orders page, then measure the code removed, bugs fixed and request count.
> 4. **Decision meeting:** address the concerns (learning curve, SSR hydration).
> 5. **Rollout:** new code uses the new approach, old code migrates when touched, a lint rule bans the old pattern in new files, and pairing sessions plus a short guide help people learn it.
> 6. **Review after 2 months:** check the metrics and keep it or roll back.
>
> **Sample answer (STAR):** *an illustration with realistic numbers. Swap in your own project.*
> - **S:** Our Next.js app used the Pages Router. Data loading was duplicated between `getServerSideProps` and client hooks, and pages shipped 300 KB of JS.
> - **T:** Get the team to move to the App Router without a risky big-bang rewrite.
> - **A:** I wrote a 2-page RFC (problem, options, exit criteria), migrated the blog as a proof of concept, and shared the result: 45% less JS on those pages. From then on new pages went in `app/` and old pages moved when someone touched them. I ran two workshops and wrote a short server-vs-client components guide.
> - **R:** Within 4 months 70% of routes had moved with no TTFB regression, and the two developers who had been skeptical now review App Router PRs.
>
> *What the interviewer listens for:* They want influence without authority: start from the problem, prove it on a real feature, move step by step, measure it and keep a way to roll back.
>
> **Red flags:** "I'd just start using it"; mandating it without consulting the team; rewriting everything at once; adopting a tool because it's trendy.
>
> **Follow-ups:** "A senior colleague strongly disagrees?" → Understand their concerns, run a joint spike, agree on how the result will be judged, and let the data decide.
>
> **Learn it:** _No vault lesson yet._

## Related

[[_Front-end Interview|Front-end Interview]] · [[Front-end Interview - Behavioral Basics]] · [[Front-end Interview - Behavioral Intermediate]] · [[Front-end Interview - Behavioral Senior]]

> [!lesson-nav] Front-end Interview · 60 of 63
> [[Front-end Interview - Behavioral Senior|← Previous]] · [[_Front-end Interview|Topic map]] · [[Front-end Interview - One-off Tapsell|Next → One-off Tapsell]]
