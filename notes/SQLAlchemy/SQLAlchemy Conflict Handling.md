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

# SQLAlchemy Conflict Handling

> [!abstract] Two requests submit the same application at once. A preliminary read can say absent twice. Let one database constraint arbitrate.[^1]

## The pattern

Use a named unique constraint for the business key. PostgreSQL ON CONFLICT DO NOTHING targets that constraint. RETURNING supplies an ID for a newly inserted row and no row for the conflicting attempt.[^1]

```mermaid
flowchart LR
  A["Two requests"] --> B["Unique job and person"] --> C["One application"] --> D["One pending event"]
```
*The competing request receives a conflict without a second event.*[^1]

## In the Job Board

In `app/service.py`

```python
async def apply_once(db: AsyncSession, job_id: int, person: int) -> int:
    stmt = (
        insert(Application)
        .values(job_id=job_id, person=person)
        .on_conflict_do_nothing(constraint="uq_job_person")
        .returning(Application.id)
    )
    application_id = await db.scalar(stmt)
    if application_id is None:
        raise HTTPException(409, "Already applied")
    db.add(Event(application_id=application_id))
    return application_id
```

> [!example]- `app/service.py` · complete file
> ```python
> from fastapi import HTTPException
> from sqlalchemy import select
> from sqlalchemy.dialects.postgresql import insert
> from sqlalchemy.ext.asyncio import AsyncSession
>
> from app.models import Application, Event, Job
>
>
> async def owned_job(db: AsyncSession, org: int, job_id: int) -> Job:
>     job = await db.scalar(select(Job).where(Job.id == job_id, Job.org == org))
>     if job is None:
>         raise HTTPException(404, "Job not found")
>     return job
>
>
> async def apply_once(db: AsyncSession, job_id: int, person: int) -> int:
>     stmt = (
>         insert(Application)
>         .values(job_id=job_id, person=person)
>         .on_conflict_do_nothing(constraint="uq_job_person")
>         .returning(Application.id)
>     )
>     application_id = await db.scalar(stmt)
>     if application_id is None:
>         raise HTTPException(409, "Already applied")
>     db.add(Event(application_id=application_id))
>     return application_id
> ```

The handler uses scalar and treats None as a conflict. The winner adds an Event to the same session. A different integrity error remains visible. Run test_workflow and look for one 201 and one 409.[^1]

## Try a change #level/mid

Change the candidate ID and submit again. Both people should be allowed. A unique job_id alone would incorrectly block the second candidate. An application from a different organization must fail the earlier ownership check.

## Design review #level/senior

> [!ai] Application decision
> This contract prevents a duplicate effect. It does not replay a lost success response. A retry needing the original response requires a scoped operation key, a stored request fingerprint and a saved outcome checked transactionally.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why name the conflict target?
> Only the intended duplicate should map to an already-applied response.

> [!question]- What if event insertion fails?
> Both writes roll back because the caller owns one transaction.

## Related

[[FastAPI Application Workflow]] · [[SQLAlchemy Transactions and Flush]] · [[FastAPI Local Lab]] · [[_SQLAlchemy]]

[^1]: [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 fastapi and pydantic]] — PostgreSQL dialect INSERT, ON CONFLICT, RETURNING and session transactions.

> [!lesson-nav] SQLAlchemy · 7 of 9
> [[SQLAlchemy Relationship Loading|← Previous]] · [[_SQLAlchemy|Topic map]] · [[SQLAlchemy Row Locks and Workers|Next → Row Locks and Workers]]
