---
type: howto
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, fastapi]
---

# FastAPI Application Workflow

> [!abstract] A candidate double-clicks Apply. Write the application and its delivery record together, then explain the two HTTP results.[^1]

## The pattern

The route checks the candidate role and the job’s organization. The service attempts a constrained insert and adds an event. The route owns the surrounding transaction.[^1]

```mermaid
flowchart LR
  A["Authorize"] --> B["Look up tenant job"] --> C["Insert application"] --> D["Record event"] --> E["Commit"]
```
*A failure before commit rolls back both writes.*[^1]

## In the Job Board

In `app/routes.py`

```python
@router.post("/{job_id}/applications", status_code=201)
async def apply(job_id: int, user: User, db: DB) -> dict[str, int]:
    require(user, "candidate")
    async with db.begin():
        await owned_job(db, user[0], job_id)
        return {"id": await apply_once(db, job_id, user[1])}
```

The first accepted insert returns an ID. A duplicate raises 409. An exception leaving the block aborts its transaction. The Redis worker is independent of the HTTP request.[^1]

## Try a change #level/mid

Run test_workflow. Two caller threads submit the same candidate and job. Expect statuses 201 and 409 in either order. Verify one application in review counts and one pending event before delivery.

## Design review #level/senior

> [!ai] Application decision
> If a response disappears after commit, an automatic retry can receive 409 even though the original write succeeded. Decide whether callers need an existing-resource lookup or idempotent response replay. Never retry a non-idempotent write indiscriminately.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Which two writes must be atomic?
> The application and the event that describes it.

> [!question]- Can a role check prevent a duplicate?
> No. The unique database key arbitrates concurrent requests.

## Related

[[SQLAlchemy Conflict Handling]] · [[FastAPI Outbox Worker]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI dependencies, SQLAlchemy transactions and PostgreSQL insert conflict handling.

> [!lesson-nav] FastAPI · 17 of 25
> [[FastAPI Patch Semantics|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Review Endpoint|Next → Review Endpoint]]
