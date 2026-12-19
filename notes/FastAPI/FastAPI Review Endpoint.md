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

# FastAPI Review Endpoint

> [!abstract] An editor reviews the newest twenty jobs and sees applicant counts. Inspect the cost and the wire representation.[^1]

## The pattern

Bound the parent query, specify descending order and select related rows explicitly. A dictionary keyed by Python integers becomes a JSON object whose keys are strings.[^1]

## In the Job Board

In `app/routes.py`

```python
@router.get("/review/counts")
async def review(user: User, db: DB) -> dict[int, int]:
    require(user, "editor")
    rows = await db.scalars(
        select(Job)
        .where(Job.org == user[0])
        .order_by(Job.id.desc())
        .limit(20)
        .options(selectinload(Job.applications))
    )
    return {job.id: len(job.applications) for job in rows}
```

> [!example]- `app/routes.py` · complete file
> ```python
> from typing import Annotated
>
> from fastapi import APIRouter, Query
> from sqlalchemy import select
> from sqlalchemy.orm import selectinload
>
> from app.dependencies import DB, User, require
> from app.models import Job
> from app.schemas import CreateJob, EditJob, PublicJob
> from app.service import apply_once, owned_job
>
> router = APIRouter(prefix="/jobs", tags=["jobs"])
>
>
> @router.post("", status_code=201)
> async def create(data: CreateJob, user: User, db: DB) -> PublicJob:
>     require(user, "editor")
>     async with db.begin():
>         job = Job(org=user[0], **data.model_dump())
>         db.add(job)
>         await db.flush()  # obtain the generated key
>         result = PublicJob.model_validate(job)
>     return result
>
>
> @router.get("")
> async def listing(
>     user: User,
>     db: DB,
>     after: Annotated[int, Query(ge=0)] = 0,
>     limit: Annotated[int, Query(ge=1, le=50)] = 20,
> ) -> list[PublicJob]:
>     rows = await db.scalars(
>         select(Job)
>         .where(Job.org == user[0], Job.id > after)
>         .order_by(Job.id)
>         .limit(limit)
>     )
>     return [PublicJob.model_validate(row) for row in rows]
>
>
> @router.patch("/{job_id}")
> async def edit(job_id: int, data: EditJob, user: User, db: DB) -> PublicJob:
>     require(user, "editor")
>     async with db.begin():
>         job = await owned_job(db, user[0], job_id)
>         if "description" in data.model_fields_set:
>             job.description = data.description
>         return PublicJob.model_validate(job)
>
>
> @router.post("/{job_id}/applications", status_code=201)
> async def apply(job_id: int, user: User, db: DB) -> dict[str, int]:
>     require(user, "candidate")
>     async with db.begin():
>         await owned_job(db, user[0], job_id)
>         return {"id": await apply_once(db, job_id, user[1])}
>
>
> @router.get("/review/counts")
> async def review(user: User, db: DB) -> dict[int, int]:
>     require(user, "editor")
>     rows = await db.scalars(
>         select(Job)
>         .where(Job.org == user[0])
>         .order_by(Job.id.desc())
>         .limit(20)
>         .options(selectinload(Job.applications))
>     )
>     return {job.id: len(job.applications) for job in rows}
> ```

GET /jobs/review/counts requires an editor. TestClient decodes the response and the assertion indexes by str(jid). Only the newest twenty jobs are in this view. An omitted older ID is different from a visible job with zero applications.[^1]

## Try a change #level/mid

Replace the collection load with the outer join in [[SQLAlchemy Queries and Aggregation]]. Keep the tenant filter, order and limit. Compare empty jobs, several applicants and an organization with no jobs.

## Design review #level/senior

> [!ai] Application decision
> For a public contract prefer a list of objects with explicit job_id and count when order matters. Measure rows transferred as well as statement count. Loading two huge collections can still exhaust memory in two queries.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why use str(jid) in the assertion?
> JSON object keys decode as strings.

> [!question]- Does absent mean no applications?
> No. The job may be outside the limited window or the tenant.

## Related

[[SQLAlchemy Relationship Loading]] · [[FastAPI Cursor Pagination]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI response models, SQLAlchemy loader options and JSON object keys.

> [!lesson-nav] FastAPI · 18 of 25
> [[FastAPI Application Workflow|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Errors and OpenAPI|Next → Errors and OpenAPI]]
