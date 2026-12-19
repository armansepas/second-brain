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

# SQLAlchemy Queries and Aggregation

> [!abstract] The review screen needs counts including vacancies with no applicants. Fetch a projection instead of constructing every child object.[^1]

## The pattern

select describes a statement. execute returns rows. scalars projects the first selected value per row. An outer join preserves a job when the application side is absent. Count a non-null child key to produce zero.[^1]

## In the Job Board

In `explorer.py`

```python
            db.add(row)
            await db.flush()
            assert await db.get(Job, row.id) is row
            counts = (
                select(Job.id, func.count(Application.id))
                .outerjoin(Job.applications)
                .where(Job.org == 99, Job.id == row.id)
                .group_by(Job.id)
            )
            print((await db.execute(counts)).one())
            target = (Job.org == 99, Job.id == row.id)
```

> [!example]- `explorer.py` · complete file
> ```python
> import asyncio
>
> from sqlalchemy import delete, func, select, update
> from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
>
> from app.dependencies import settings
> from app.models import Application, Job
>
>
> async def explore() -> None:
>     engine = create_async_engine(settings().database_url.get_secret_value())
>     try:
>         async with async_sessionmaker(engine)() as db, db.begin():
>             row = Job(org=99, title="Sandbox")
>             db.add(row)
>             await db.flush()
>             assert await db.get(Job, row.id) is row
>             counts = (
>                 select(Job.id, func.count(Application.id))
>                 .outerjoin(Job.applications)
>                 .where(Job.org == 99, Job.id == row.id)
>                 .group_by(Job.id)
>             )
>             print((await db.execute(counts)).one())
>             target = (Job.org == 99, Job.id == row.id)
>             await db.execute(update(Job).where(*target).values(title="Updated"))
>             await db.execute(delete(Job).where(*target))
>             await db.rollback()  # leave no sample data
>     finally:
>         await engine.dispose()
>
>
> if __name__ == "__main__":
>     asyncio.run(explore())
> ```

Run `uv run python explorer.py`. The printed pair has a generated ID and zero. one() enforces exactly one result. An inner join removes this empty job and one() then raises.[^1]

## Try a change #level/mid

Compare count(Application.id) with count(*) for the same outer join. The latter counts the preserved parent row. Remove the ID predicate and adapt one() to consume multiple rows for an organization report.

## Design review #level/senior

> [!ai] Application decision
> Keep the tenant filter in every query, including set-based updates and deletes. Inspect the generated SQL and a real query plan before adding indexes. An index that serves the feed may not make a full report cheap.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why avoid scalars for this projection?
> The first column alone discards the count.

> [!question]- When is a grouped query preferable?
> When callers need aggregate values and will never inspect the child rows.

## Related

[[SQLAlchemy Relationship Loading]] · [[_PostgreSQL]] · [[FastAPI Local Lab]] · [[_SQLAlchemy]]

[^1]: [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 fastapi and pydantic]] — ORM querying guide, SELECT, DML and SQL functions.

> [!lesson-nav] SQLAlchemy · 5 of 9
> [[SQLAlchemy Transactions and Flush|← Previous]] · [[_SQLAlchemy|Topic map]] · [[SQLAlchemy Relationship Loading|Next → Relationship Loading]]
