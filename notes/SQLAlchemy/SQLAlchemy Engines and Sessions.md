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

# SQLAlchemy Engines and Sessions

> [!abstract] A request needs a database connection, but opening a new pool per request wastes resources. Separate the reusable factory from mutable work.[^1]

## The pattern

The engine manages a dialect, driver and connection pool. A session factory creates a unit of work. A session checks out a connection when it needs database access and tracks states within a transaction.[^1]

```mermaid
flowchart LR
  A["Engine"] --> B["Session factory"] --> C["Request session"] --> D["Transaction"]
```
*The engine and factory are shared within a worker. Each request gets its own mutable session.*[^1]

## In the Job Board

In `app/dependencies.py`

```python
async def pool(config: Config) -> AsyncIterator[async_sessionmaker[AsyncSession]]:
    engine = create_async_engine(config.database_url.get_secret_value())
    try:
        yield async_sessionmaker(engine, expire_on_commit=False)
    finally:
        await engine.dispose()


Factory = Annotated[async_sessionmaker[AsyncSession], Depends(pool, scope="lifespan")]


async def session(factory: Factory) -> AsyncIterator[AsyncSession]:
    async with factory() as db:
        yield db
```

create_async_engine selects async Psycopg for the postgresql+psycopg URL. The pool dependency yields a reusable factory. Each session dependency opens a new AsyncSession and closes it on exit. Shutdown disposes the engine.[^1]

## Try a change #level/mid

Run `uv run python explorer.py`. After flush, db.get for the same primary key returns the identical tracked object. Open a second session after a commit and compare identities there. Identity is local to the session.

## Design review #level/senior

> [!ai] Application decision
> Never share one AsyncSession among concurrent tasks. Each task can change transaction state and pending objects. A new session per task isolates those changes, but separate commits cannot provide a single atomic unit.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- What does expire_on_commit=False buy here?
> Loaded attributes remain available after commit. They may be stale and unloaded relationships still require a plan.

> [!question]- Does an identity map cache all query results?
> No. It tracks instances by identity. A filtered query still normally issues SQL.

## Related

[[SQLAlchemy Transactions and Flush]] · [[FastAPI Lifespan and Dependencies]] · [[FastAPI Local Lab]] · [[_SQLAlchemy]]

[^1]: [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 fastapi and pydantic]] — ORM session basics, identity map, asyncio and Psycopg connections.

> [!lesson-nav] SQLAlchemy · 3 of 9
> [[SQLAlchemy Alembic Migrations|← Previous]] · [[_SQLAlchemy|Topic map]] · [[SQLAlchemy Transactions and Flush|Next → Transactions and Flush]]
