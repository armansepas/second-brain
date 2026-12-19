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

# FastAPI Patch Semantics

> [!abstract] An edit form may send no change or intentionally erase a description. Make those two requests observably different.[^1]

## The pattern

PATCH applies a partial change. A typed model may expose the same default for omitted and null input. Inspect supplied field names before changing the ORM row.[^1]

## In the Job Board

In `app/routes.py`

```python
@router.patch("/{job_id}")
async def edit(job_id: int, data: EditJob, user: User, db: DB) -> PublicJob:
    require(user, "editor")
    async with db.begin():
        job = await owned_job(db, user[0], job_id)
        if "description" in data.model_fields_set:
            job.description = data.description
        return PublicJob.model_validate(job)
```

The test starts with description x. Sending {} keeps x. Sending {"description":null} clears it. An unknown field is rejected by EditJob. The result is built before leaving the transaction context.[^1]

## Try a change #level/mid

Replace the conditional with unconditional assignment and run the workflow test. The preservation assertion fails. Restore the guard. For several fields apply an allowlisted dump with exclude_unset=True.

## Design review #level/senior

> [!ai] Application decision
> Two valid edits of the same description can still overwrite one another. For lost-update protection include a version, update only when both version and tenant match, increment it atomically and surface a stale precondition.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why avoid exclude_none?
> It removes the caller’s explicit request to clear a field.

> [!question]- What does an empty patch do here?
> It returns the current authorized public row without changing that field.

## Related

[[Pydantic Partial Updates and Serialization]] · [[FastAPI Tenant Isolation]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI body updates and Pydantic model_fields_set.

> [!lesson-nav] FastAPI · 16 of 25
> [[FastAPI Cursor Pagination|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Application Workflow|Next → Application Workflow]]
