---
type: howto
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid]
aliases: [System design interview, How to run a system design interview, Design interview framework]
tags: [system-design, interview, howto]
---

# System Design Interview Playbook

> [!abstract] In one breath
> A system design interview is a 45–60 minute conversation where you turn a vague prompt ("design a job board") into requirements, numbers, a simple working design, and then a scaled, resilient one, **saying the trade-off behind every box**. The structure below follows Google's NALSD loop: possible → better → feasible → resilient.

## The story

The prompt: "Design a job board like the one on our careers site, for a country."
The weak answer draws Kafka, Kubernetes and five microservices in minute two. The interviewer asks "why Kafka?" and there's no number to point at.
The strong answer asks questions first, does five lines of arithmetic, and lets the numbers pick the boxes.

## The picture

```mermaid
flowchart TB
  A["1. Clarify<br/>~5 min"] --> B["2. Estimate<br/>~5 min"]
  B --> C["3. API + data model<br/>~5–10 min"]
  C --> D["4. Basic design<br/>works on one box<br/>~10 min"]
  D --> E["5. Scale + failures<br/>~15 min"]
  E --> F["6. Wrap-up<br/>trade-offs, next steps"]
  E -.->|"a number breaks the design"| D
```
*Iterate like NALSD: each design is tested against the requirements and replaced when it fails.*[^1]

> [!ai] Added context, not from a source
> The step names and minute budgets are a common interview convention, not from a source. The underlying loop (requirements, then iterate "Is it possible? Can we do better? Is it feasible? Is it resilient?") is Google's NALSD method.[^1]

## How it works

### 1. Clarify (requirements)
Ask until you can write both lists ([[System Design Requirements and Estimates]]).
- **Functional:** "Search, view, apply, save, post jobs. Do we need chat or analytics?" → cut to 3–4 core flows.
- **Non-functional:** "How many users? Read-heavy? How fresh must search be? What may never be lost?" → turn answers into SLOs.

### 2. Estimate
Five lines, out loud, powers of ten. NALSD rounds up "to make sure we don't prematurely hit a limit".[^1]
> 1M DAU × 30 reads ≈ 3×10⁷/day ≈ 350 QPS average, ~1,000 peak. Writes < 1/s. Jobs ≈ 1 GB, applications ≈ 180 GB/year.

**Say what it means:** read-heavy (cache, replicas), small hot data (fits in RAM), no write sharding needed.

### 3. API and data model
Name 3–5 endpoints and the main tables. Reuse the [[_Job Board|Job Board]] model.
```text
GET  /jobs?q=&location=&seniority=&cursor=   → search (cursor pagination, not OFFSET)
GET  /jobs/:id                                → job page (cacheable)
POST /applications   Idempotency-Key: <uuid>  → apply (must never duplicate)
POST /jobs           (employer)               → post a job
```

### 4. Basic design: make it work
One API server, one Postgres, indexes on the hot queries. Walk one request end to end.
Then "Can we do better?": the right index, full-text search instead of `LIKE` ([[System Design Search]]).

### 5. Scale and break it
Grow one requirement at a time and fix what breaks:

| Pressure | Box you add | Trade-off to say |
|---|---|---|
| 1,000 read QPS, one server | LB + stateless API servers | sessions must leave the server |
| same job read 1,000×/min | CDN + Redis cache-aside | staleness, invalidation |
| read load on the DB | read replicas | replica lag → read-your-writes for the writer |
| slow email/CV parsing in requests | outbox + workers | at-least-once → idempotent workers |
| duplicate applications on retry | idempotency keys | key storage, 24 h expiry |
| scrapers | token-bucket rate limit, 429 | shared counter store |
| a dependency slows down | timeouts, jittered retries, breaker | fail fast vs. retry |

Then ask "Is it resilient?" per box: "What happens when this dies?"[^1] Cover a server, the cache, the primary DB, and a whole zone.

### 6. Wrap up
Restate how the design meets each SLO, name the biggest risk, and say what you'd monitor (golden signals, [[System Design Observability]]) and what you'd build next.

## Gotchas

> [!warning] Designing before asking
> Without numbers, every choice is a guess. Two minutes of questions saves twenty minutes of wrong boxes.

> [!warning] Buzzword boxes
> Every box needs a reason tied to a number or a failure. If you can't say what it costs, don't draw it.

> [!warning] Ignoring failure
> NALSD asks "What happens when this component fails?" for every part.[^1] Interviewers do too.

> [!ai] Added context, not from a source
> Useful phrases: "I'll assume X; tell me if that's wrong." · "This works at today's numbers; at 10× it breaks here, so I'd add…" · "We trade Y for Z, which is fine because our SLO only requires…". They show judgment, which is what the interview measures.

## Check yourself

> [!question]- What are the first two things you do with a design prompt?
> Clarify functional and non-functional requirements, then estimate QPS, storage and the read/write ratio.

> [!question]- Your estimate shows < 1 write per second. What does that rule out?
> Sharding the write path. One primary database handles it; focus on read scaling.

> [!question]- What's the NALSD question to ask about every box?
> "Is it resilient?": what happens when this component fails?

> [!ai] Verified (2026-11-29)
> No runnable code. The estimate line reuses the verified script in [[System Design Requirements and Estimates]]; the endpoints match patterns verified in the idempotency and search notes. The diagram passes the vault's Mermaid check.

## Related

[[_System Design|System Design]] · [[System Design Overview]] · [[System Design Requirements and Estimates]] · [[_Job Board|Job Board]] · [[_Project Architectures|Project Architectures]]

[^1]: [[src 2026-11-29 system-design docs]]: SRE workbook ch. 12 (What Is NALSD?, Design Process, AdWords example)

> [!lesson-nav] System Design · 12 of 13
> [[System Design Search|← Previous]] · [[_System Design|Topic map]] · [[System Design Scenario - Daily Job Alert Emails|Next → Scenario - Daily Job Alert Emails]]
