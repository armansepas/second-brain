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
lessons: ["[[FastAPI Create and Response Models]]", "[[FastAPI Cursor Pagination]]", "[[FastAPI Patch Semantics]]", "[[FastAPI Review Endpoint]]"]
questions: 12
---

# FastAPI Interview - Job Operations

> [!abstract] Job Operations in the Job Board. Start with [[FastAPI Create and Response Models]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · Which status indicates the sample created a listing?

> [!success]- Answer
> **Short answer** — 201.
>
> **Why** — The operation decorator declares that success status.
>
> **Learn it** — [[FastAPI Create and Response Models#The pattern]]

### Q2 · easy · What does the after parameter represent?

> [!success]- Answer
> **Short answer** — The last visible ordering key.
>
> **Why** — The next page selects strictly greater IDs.
>
> **Learn it** — [[FastAPI Cursor Pagination#The pattern]]

### Q3 · easy · How does the service know whether the description was supplied?

> [!success]- Answer
> **Short answer** — It checks model_fields_set.
>
> **Why** — A default value alone cannot show presence.
>
> **Learn it** — [[FastAPI Patch Semantics#The pattern]]

## Medium

### Q4 · medium · Why does the test use a string to look up a numeric job ID? #level/mid

> [!success]- Answer
> **Short answer** — JSON object keys are strings.
>
> **Why** — The decoded mapping follows the wire format.
>
> **Learn it** — [[FastAPI Review Endpoint#In the Job Board]]

### Q5 · medium · What happens to an existing description after an empty patch? #level/mid

> [!success]- Answer
> **Short answer** — It remains unchanged.
>
> **Why** — The handler only assigns supplied fields.
>
> **Learn it** — [[FastAPI Patch Semantics#In the Job Board]]

### Q6 · medium · What cursor follows visible IDs four and eight? #level/mid

> [!success]- Answer
> **Short answer** — Eight.
>
> **Why** — Gaps do not change the last visible boundary.
>
> **Learn it** — [[FastAPI Cursor Pagination#In the Job Board]]

## Hard

### Q7 · hard · Why assert exact response keys after adding an internal column? #level/senior

> [!success]- Answer
> **Short answer** — An extra private field is a contract leak.
>
> **Why** — A subset assertion could miss it.
>
> **Learn it** — [[FastAPI Create and Response Models#Try a change]]

### Q8 · hard · How do you avoid transferring every applicant for a counts dashboard? #level/senior

> [!success]- Answer
> **Short answer** — Use a grouped query.
>
> **Why** — A parent limit alone cannot bound the number of related records.
>
> **Learn it** — [[FastAPI Review Endpoint#Design review]]

### Q9 · hard · How can a one-item page enter an infinite loop? #level/senior

> [!success]- Answer
> **Short answer** — An inclusive boundary repeats the previous item.
>
> **Why** — The cursor cannot move past it.
>
> **Learn it** — [[FastAPI Cursor Pagination#Try a change]]

## Expert

### Q10 · expert · How would you detect two editors overwriting the same description? #level/senior

> [!success]- Answer
> **Short answer** — Check a version in the scoped update and increment it atomically.
>
> **Why** — Reject a stale precondition.
>
> **Learn it** — [[FastAPI Patch Semantics#Design review]]

### Q11 · expert · Can an ascending ID scan skip a row that commits late? #level/senior

> [!success]- Answer
> **Short answer** — Yes.
>
> **Why** — A lower allocated ID may become visible after the cursor passed it.
>
> **Learn it** — [[FastAPI Cursor Pagination#Design review]]

### Q12 · expert · Why is an unseen job different from a zero count? #level/senior

> [!success]- Answer
> **Short answer** — The endpoint returns a limited tenant window.
>
> **Why** — An older job may be absent regardless of its count.
>
> **Learn it** — [[FastAPI Review Endpoint#In the Job Board]]

## Related

[[_FastAPI Interview]] · [[_FastAPI]]

> [!lesson-nav] FastAPI Interview · 3 of 6
> [[FastAPI Interview - Resources and Access|← Previous]] · [[_FastAPI Interview|Interview map]] · [[FastAPI Interview - Workflows and Recovery|Next → Workflows and Recovery]]
