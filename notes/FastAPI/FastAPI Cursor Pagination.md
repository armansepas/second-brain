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

# FastAPI Cursor Pagination

> [!abstract] A recruiter scrolls through jobs while new rows arrive. Resume after a known key instead of counting through earlier pages.[^1]

## The pattern

Keyset pagination uses the last visible ordering key as a boundary. Use the same filter, ordering and comparison on each request. Here a unique ascending ID is sufficient.[^1]

## In the Job Board

In `app/routes.py`

```python
@router.get("")
async def listing(
    user: User,
    db: DB,
    after: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
) -> list[PublicJob]:
    rows = await db.scalars(
        select(Job)
        .where(Job.org == user[0], Job.id > after)
        .order_by(Job.id)
        .limit(limit)
    )
    return [PublicJob.model_validate(row) for row in rows]
```

Request /jobs?limit=2. With visible IDs 4, 8, 11 the first result contains 4 and 8. Request /jobs?after=8&limit=2 to get 11. Gaps are harmless. An empty list ends this traversal.[^1]

## Try a change #level/mid

Try replacing > with >= on the local branch. The last item repeats. With a one-item page the cursor can stop progressing. Restore the strict boundary.

## Design review #level/senior

> [!ai] Application decision
> An ID order is not a commit-order snapshot. A transaction with a lower allocated ID can commit after the reader passes it. For a stable export use an appropriate snapshot. For score ordering carry both score and a unique tie breaker and match their directions.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why include org in the index before id?
> The query fixes one organization before scanning an ID range.

> [!question]- Can a page of exactly limit rows prove more exist?
> No. Fetch an extra row or allow an empty follow-up.

## Related

[[Python Sorting and Ranking]] · [[_PostgreSQL]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI query constraints and SQLAlchemy SELECT ordering and limiting.

> [!lesson-nav] FastAPI · 15 of 25
> [[FastAPI Create and Response Models|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Patch Semantics|Next → Patch Semantics]]
