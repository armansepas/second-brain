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

# FastAPI Tenant Isolation

> [!abstract] Organization two guesses an identifier belonging to organization one. Deny the edit without exposing that the job exists elsewhere.[^1]

## The pattern

Use the authenticated organization in the data access predicate. A tenant is an organization sharing infrastructure while retaining a separate data boundary. The lookup must match both the resource and tenant.[^1]

## In the Job Board

In `app/service.py`

```python
async def owned_job(db: AsyncSession, org: int, job_id: int) -> Job:
    job = await db.scalar(select(Job).where(Job.id == job_id, Job.org == org))
    if job is None:
        raise HTTPException(404, "Job not found")
    return job
```

The other token is an editor too. Its role check passes, yet the tenant predicate returns no job and the handler raises 404. The list query applies the same filter. CreateJob rejects an org supplied by the client.[^1]

## Try a change #level/mid

Run test_workflow and inspect its cross-tenant PATCH and listing assertions. Add a test using a valid non-existent ID. Both lookups should produce the same public response.

## Design review #level/senior

> [!ai] Application decision
> Authorization must cover list, detail, counts, exports and cache keys. For a larger codebase centralize scoped access, consider database row policies as defense in depth and test with two active tenants. A foreign key alone only checks referenced existence.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why use another editor for the negative test?
> A candidate would be rejected earlier by role and would never exercise tenant filtering.

> [!question]- Where does org come from on creation?
> From the authenticated identity. Input fields cannot override it.

## Related

[[FastAPI Authentication and Roles]] · [[SQLAlchemy Mapping Tables]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI dependencies, error handling and SQLAlchemy filtering.

> [!lesson-nav] FastAPI · 13 of 25
> [[FastAPI Authentication and Roles|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Create and Response Models|Next → Create and Response Models]]
