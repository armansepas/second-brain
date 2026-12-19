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

# SQLAlchemy Relationship Loading

> [!abstract] An editor opens twenty jobs. Loading applications separately for every row can add twenty queries to the original one.[^1]

## The pattern

A lazy load can emit SQL on attribute access. The sample relationship uses lazy="raise" so missing load plans fail visibly. selectinload fetches collections using parent keys in a separate batched query.[^1]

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

Review loads the newest twenty tenant jobs and explicitly populates their collections. Reading len then needs no hidden async round trip. With a small nonempty parent batch expect a parent SELECT and a child SELECT.[^1]

## Try a change #level/mid

Remove the loader option temporarily. Accessing applications now raises. Restore it, enable engine echo only with synthetic data and compare the SQL with the aggregate in explorer.py.

## Design review #level/senior

> [!ai] Application decision
> joinedload can fit a small scalar relation. Joining collections repeats parent columns and ORM results require unique() for joined collection loading. For counts the grouped query avoids transferring children entirely. Bounding parents alone does not bound child volume.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why is implicit I/O surprising in async code?
> Ordinary attribute access has no visible await point.

> [!question]- Does selectinload always mean exactly two statements?
> Empty results and batching large parent sets change the count.

## Related

[[SQLAlchemy Queries and Aggregation]] · [[FastAPI Review Endpoint]] · [[FastAPI Local Lab]] · [[_SQLAlchemy]]

[^1]: [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 fastapi and pydantic]] — asyncio preventing implicit I/O, relationship loading guide.

> [!lesson-nav] SQLAlchemy · 6 of 9
> [[SQLAlchemy Queries and Aggregation|← Previous]] · [[_SQLAlchemy|Topic map]] · [[SQLAlchemy Conflict Handling|Next → Conflict Handling]]
