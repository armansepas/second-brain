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
lessons: ["[[SQLAlchemy Mapping Tables]]", "[[SQLAlchemy Engines and Sessions]]", "[[SQLAlchemy Transactions and Flush]]", "[[SQLAlchemy Alembic Migrations]]", "[[SQLAlchemy What Is New]]"]
questions: 12
---

# SQLAlchemy Interview - Mapping and Transactions

> [!abstract] Mapping and Transactions in the Job Board. Start with [[SQLAlchemy Mapping Tables]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What connects Application to Job at the database layer?

> [!success]- Answer
> **Short answer** — A foreign key referencing job.id.
>
> **Why** — The relationship provides object navigation.
>
> **Learn it** — [[SQLAlchemy Mapping Tables#The pattern]]

### Q2 · easy · What creates a new unit of work for a request?

> [!success]- Answer
> **Short answer** — A session factory.
>
> **Why** — The engine and its pool can be shared.
>
> **Learn it** — [[SQLAlchemy Engines and Sessions#The pattern]]

### Q3 · easy · Which call sends pending inserts without ending the transaction?

> [!success]- Answer
> **Short answer** — Flush.
>
> **Why** — Commit is a separate boundary.
>
> **Learn it** — [[SQLAlchemy Transactions and Flush#The pattern]]

## Medium

### Q4 · medium · How is one application per person per job represented? #level/mid

> [!success]- Answer
> **Short answer** — A compound unique constraint.
>
> **Why** — Its key uses both job ID and person.
>
> **Learn it** — [[SQLAlchemy Mapping Tables#In the Job Board]]

### Q5 · medium · What does autogeneration compare? #level/mid

> [!success]- Answer
> **Short answer** — The inspected live database and target metadata.
>
> **Why** — The generated operations are a reviewable proposal.
>
> **Learn it** — [[SQLAlchemy Alembic Migrations#The pattern]]

### Q6 · medium · Why can get return the same Python object after a flush? #level/mid

> [!success]- Answer
> **Short answer** — The session knows the persistent identity.
>
> **Why** — Its identity map can reuse that instance.
>
> **Learn it** — [[SQLAlchemy Engines and Sessions#Try a change]]

## Hard

### Q7 · hard · What must happen after a failed flush before the session is reused? #level/senior

> [!success]- Answer
> **Short answer** — Roll back the failed transaction.
>
> **Why** — An enclosing transaction context can handle that when the exception escapes.
>
> **Learn it** — [[SQLAlchemy Transactions and Flush#Design review]]

### Q8 · hard · Why inspect a migration that appears to replace a column? #level/senior

> [!success]- Answer
> **Short answer** — The apparent replacement could be a rename.
>
> **Why** — Drop and add can lose existing values.
>
> **Learn it** — [[SQLAlchemy Alembic Migrations#Design review]]

### Q9 · hard · Why can concurrent tasks using one session corrupt a workflow? #level/senior

> [!success]- Answer
> **Short answer** — They share pending objects and transaction state.
>
> **Why** — A commit by one task can affect another.
>
> **Learn it** — [[SQLAlchemy Engines and Sessions#Design review]]

## Expert

### Q10 · expert · What changed for Core statements executed through a 2.1 session? #level/senior

> [!success]- Answer
> **Short answer** — Enabled autoflush now applies to Core executions too.
>
> **Why** — Pending invalid changes can fail earlier.
>
> **Learn it** — [[SQLAlchemy What Is New#What changed]]

### Q11 · expert · How would you change a column while old and new workers overlap? #level/senior

> [!success]- Answer
> **Short answer** — Expand first and migrate consumers gradually.
>
> **Why** — Remove the old representation only after backfill and cutover.
>
> **Learn it** — [[SQLAlchemy Alembic Migrations#Design review]]

### Q12 · expert · What breaks if an application must emit both created and reviewed events? #level/senior

> [!success]- Answer
> **Short answer** — The single-column uniqueness rule blocks a second event.
>
> **Why** — Introduce an appropriate event identity such as application and kind.
>
> **Learn it** — [[SQLAlchemy Mapping Tables#Try a change]]

## Related

[[_SQLAlchemy Interview]] · [[_SQLAlchemy]]

> [!lesson-nav] SQLAlchemy Interview · 1 of 2
> [[_SQLAlchemy Interview|← Previous]] · [[_SQLAlchemy Interview|Interview map]] · [[SQLAlchemy Interview - Queries and Concurrency|Next → Queries and Concurrency]]
