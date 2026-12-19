---
type: howto
status: draft
sources: ["[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 fastapi and pydantic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, sqlalchemy]
---

# SQLAlchemy Transactions and Flush

> [!abstract] The response needs the new job ID. Obtain it before the transaction ends while keeping failure atomic.[^1]

## The pattern

Add registers an object. Flush sends pending SQL to the database. Commit finishes the transaction. A begin block commits on normal exit and rolls back when an error escapes.[^1]

```mermaid
flowchart LR
  A["Pending job"] --> B["Flush for ID"] --> C["Validate result"] --> D["Commit"] --> E["Send response"]
```
*The generated ID is available before durability is established.*[^1]

## In the Job Board

In `app/routes.py`

```python
@router.post("", status_code=201)
async def create(data: CreateJob, user: User, db: DB) -> PublicJob:
    require(user, "editor")
    async with db.begin():
        job = Job(org=user[0], **data.model_dump())
        db.add(job)
        await db.flush()  # obtain the generated key
        result = PublicJob.model_validate(job)
    return result
```

After flush the generated job ID is available to PublicJob. Validation still runs inside the transaction. Leaving the block succeeds before the function returns its result. A later commit failure prevents success from reaching the caller.[^1]

## Try a change #level/mid

Inspect explorer.py. It flushes a job, queries it, updates and deletes it, then rolls back. Verify the row is absent afterward. PostgreSQL sequences can still have gaps. Never assume a rollback reuses an ID.

## Design review #level/senior

> [!ai] Application decision
> A failed flush requires rollback before reusing that session. Catch the failure outside the transaction block. For partial success in imports, isolate individual records with begin_nested savepoints and check what was pending before opening each one.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Can another transaction rely on a flushed row being committed?
> No. The enclosing transaction can still roll back.

> [!question]- Why avoid commit in a helper?
> It would split the caller’s unit of work and prevent a later failure undoing everything.

## Related

[[SQLAlchemy Conflict Handling]] · [[SQLAlchemy What Is New]] · [[FastAPI Local Lab]] · [[_SQLAlchemy]]

[^1]: [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 fastapi and pydantic]] — session basics, flushing and managing transactions.

> [!lesson-nav] SQLAlchemy · 4 of 9
> [[SQLAlchemy Engines and Sessions|← Previous]] · [[_SQLAlchemy|Topic map]] · [[SQLAlchemy Queries and Aggregation|Next → Queries and Aggregation]]
