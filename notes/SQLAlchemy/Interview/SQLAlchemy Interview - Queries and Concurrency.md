---
type: interview
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 sqlalchemy and alembic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, sqlalchemy, interview]
topics: ["[[_SQLAlchemy]]"]
lessons: ["[[SQLAlchemy Queries and Aggregation]]", "[[SQLAlchemy Relationship Loading]]", "[[SQLAlchemy Row Locks and Workers]]", "[[SQLAlchemy Conflict Handling]]"]
questions: 12
---

# SQLAlchemy Interview - Queries and Concurrency

> [!abstract] Queries and Concurrency in the Job Board. Start with [[SQLAlchemy Queries and Aggregation]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What is lost by calling scalars on an ID and count projection?

> [!success]- Answer
> **Short answer** — The count.
>
> **Why** — Scalars exposes the first selected element.
>
> **Learn it** — [[SQLAlchemy Queries and Aggregation#The pattern]]

### Q2 · easy · What does a raising relationship protect against?

> [!success]- Answer
> **Short answer** — Unplanned loading.
>
> **Why** — Access fails visibly when the relationship was not populated.
>
> **Learn it** — [[SQLAlchemy Relationship Loading#The pattern]]

### Q3 · easy · Which clause lets a worker bypass an already claimed row?

> [!success]- Answer
> **Short answer** — SKIP LOCKED.
>
> **Why** — The query can continue looking for an unlocked candidate.
>
> **Learn it** — [[SQLAlchemy Row Locks and Workers#The pattern]]

## Medium

### Q4 · medium · Why does an empty job vanish from an inner join? #level/mid

> [!success]- Answer
> **Short answer** — It has no matching application.
>
> **Why** — An outer join preserves the parent.
>
> **Learn it** — [[SQLAlchemy Queries and Aggregation#In the Job Board]]

### Q5 · medium · How does the service recognize a duplicate insert? #level/mid

> [!success]- Answer
> **Short answer** — No ID is returned.
>
> **Why** — The targeted conflict prevented insertion.
>
> **Learn it** — [[SQLAlchemy Conflict Handling#In the Job Board]]

### Q6 · medium · Why can reading several application counts avoid a query per job? #level/mid

> [!success]- Answer
> **Short answer** — The collections were loaded in a batch.
>
> **Why** — The loop reads populated relationships.
>
> **Learn it** — [[SQLAlchemy Relationship Loading#In the Job Board]]

## Hard

### Q7 · hard · Why might a job with no applicants appear to have one? #level/senior

> [!success]- Answer
> **Short answer** — Counting all joined rows includes the preserved parent.
>
> **Why** — Count non-null child IDs instead.
>
> **Learn it** — [[SQLAlchemy Queries and Aggregation#Try a change]]

### Q8 · hard · Would uniqueness on job ID alone prevent the right duplicates? #level/senior

> [!success]- Answer
> **Short answer** — It is too restrictive.
>
> **Why** — Distinct candidates must be able to apply to the same job.
>
> **Learn it** — [[SQLAlchemy Conflict Handling#Try a change]]

### Q9 · hard · What happens if the Redis call raises while a row is locked? #level/senior

> [!success]- Answer
> **Short answer** — The database transaction rolls back.
>
> **Why** — The event stays eligible for a later attempt.
>
> **Learn it** — [[SQLAlchemy Row Locks and Workers#In the Job Board]]

## Expert

### Q10 · expert · Why might a retry return conflict after a client saw no success? #level/senior

> [!success]- Answer
> **Short answer** — The first commit may have succeeded before the response was lost.
>
> **Why** — Duplicate prevention alone does not replay that response.
>
> **Learn it** — [[SQLAlchemy Conflict Handling#Design review]]

### Q11 · expert · Why can two eager-load queries still be prohibitively expensive? #level/senior

> [!success]- Answer
> **Short answer** — They can transfer every child for the selected parents.
>
> **Why** — Aggregate when callers only need counts.
>
> **Learn it** — [[SQLAlchemy Relationship Loading#Design review]]

### Q12 · expert · What would replace a long-held transaction during slow external I/O? #level/senior

> [!success]- Answer
> **Short answer** — A short claim using an expiring lease and ownership token.
>
> **Why** — Recovery still requires safe repeated effects.
>
> **Learn it** — [[SQLAlchemy Row Locks and Workers#Design review]]

## Related

[[_SQLAlchemy Interview]] · [[_SQLAlchemy]]

> [!lesson-nav] SQLAlchemy Interview · 2 of 2
> [[SQLAlchemy Interview - Mapping and Transactions|← Previous]] · [[_SQLAlchemy Interview|Interview map]] · [[_AI Fundamentals|Next → AI Fundamentals]]
