---
type: interview
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 python libraries]]", "[[src 2026-12-16 sqlalchemy and alembic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, fastapi, interview]
topics: ["[[_FastAPI]]"]
lessons: ["[[FastAPI Application Workflow]]", "[[FastAPI Outbox Worker]]", "[[FastAPI Integration Tests]]"]
questions: 12
---

# FastAPI Interview - Workflows and Recovery

> [!abstract] Workflows and Recovery in the Job Board. Start with [[FastAPI Application Workflow]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · Who can submit an application?

> [!success]- Answer
> **Short answer** — A candidate.
>
> **Why** — The route checks the role before looking up the job.
>
> **Learn it** — [[FastAPI Application Workflow#The pattern]]

### Q2 · easy · What stores pending delivery work?

> [!success]- Answer
> **Short answer** — A PostgreSQL event row.
>
> **Why** — It is created alongside the application.
>
> **Learn it** — [[FastAPI Outbox Worker#The pattern]]

### Q3 · easy · What starts the application lifespan during a test?

> [!success]- Answer
> **Short answer** — Entering TestClient as a context manager.
>
> **Why** — Closing the context performs shutdown.
>
> **Learn it** — [[FastAPI Integration Tests#The pattern]]

## Medium

### Q4 · medium · What should two duplicate submissions return? #level/mid

> [!success]- Answer
> **Short answer** — One 201 and one 409.
>
> **Why** — The database constraint permits only one winner.
>
> **Learn it** — [[FastAPI Application Workflow#Try a change]]

### Q5 · medium · What does one worker command process? #level/mid

> [!success]- Answer
> **Short answer** — At most one eligible event.
>
> **Why** — Further pending work requires more invocations.
>
> **Learn it** — [[FastAPI Outbox Worker#In the Job Board]]

### Q6 · medium · Why reserve an isolated database for the worker test? #level/mid

> [!success]- Answer
> **Short answer** — It assumes a single pending event.
>
> **Why** — Competing workers or unrelated data invalidate that assertion.
>
> **Learn it** — [[FastAPI Integration Tests#In the Job Board]]

## Hard

### Q7 · hard · Why must an event insert failure also undo the application? #level/senior

> [!success]- Answer
> **Short answer** — Otherwise a successful application can lose its required delivery work.
>
> **Why** — Both writes share one transaction.
>
> **Learn it** — [[FastAPI Application Workflow#In the Job Board]]

### Q8 · hard · How does the test establish that a failed write can be retried? #level/senior

> [!success]- Answer
> **Short answer** — It observes the pending event after failure.
>
> **Why** — Another worker call writes the expected Redis marker.
>
> **Learn it** — [[FastAPI Outbox Worker#Try a change]]

### Q9 · hard · Can two competing threads guarantee a specific interleaving? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — Introduce synchronization at the contested point to study one precise ordering.
>
> **Learn it** — [[FastAPI Integration Tests#Design review]]

## Expert

### Q10 · expert · Which crash window can repeat an already successful side effect? #level/senior

> [!success]- Answer
> **Short answer** — Redis succeeds before the database completion flag commits.
>
> **Why** — A new worker can see the event as pending.
>
> **Learn it** — [[FastAPI Outbox Worker#Design review]]

### Q11 · expert · How can a client recover a lost response without repeating an effect? #level/senior

> [!success]- Answer
> **Short answer** — Provide a lookup or transactional response replay.
>
> **Why** — A conflict alone cannot reproduce a successful response.
>
> **Learn it** — [[FastAPI Application Workflow#Design review]]

### Q12 · expert · Why would replacing the marker with email change the reliability design? #level/senior

> [!success]- Answer
> **Short answer** — Repeated sends can create duplicate emails.
>
> **Why** — Use provider deduplication or reconciliation.
>
> **Learn it** — [[FastAPI Outbox Worker#Design review]]

## Related

[[_FastAPI Interview]] · [[_FastAPI]]

> [!lesson-nav] FastAPI Interview · 4 of 6
> [[FastAPI Interview - Job Operations|← Previous]] · [[_FastAPI Interview|Interview map]] · [[FastAPI Interview - Transport and Deployment|Next → Transport and Deployment]]
