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

# FastAPI Outbox Worker

> [!abstract] A process can crash right after committing an application. Preserve the work to do in PostgreSQL so another process can recover it.[^1]

## The pattern

An outbox is a table of pending effects written in the business transaction. A separate consumer claims an event, performs its effect and records completion. The sample writes a Redis marker rather than sending a real notification.[^1]

```mermaid
flowchart LR
  A["Commit pending event"] --> B["Claim row"] --> C["Write Redis marker"] --> D["Commit delivered flag"]
```
*The Redis and PostgreSQL writes have separate failure boundaries.*[^1]

## In the Job Board

In `app/worker.py`

```python
            ) as redis,
            async_sessionmaker(engine).begin() as db,
        ):
            event = await db.scalar(
                select(Event)
                .where(Event.delivered.is_(False))
                .order_by(Event.id)
                .limit(1)
                .with_for_update(skip_locked=True)
            )
            if event is None:
                return None
            # Repeating this write sets the same marker.
```

> [!example]- `app/worker.py` · complete file
> ```python
> import asyncio
>
> from redis.asyncio import Redis
> from sqlalchemy import select
> from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
>
> from app.dependencies import settings
> from app.models import Event
>
>
> async def deliver() -> int | None:
>     config = settings()
>     engine = create_async_engine(config.database_url.get_secret_value())
>     try:
>         async with (
>             Redis.from_url(
>                 config.redis_url.get_secret_value(),
>                 socket_timeout=2,
>                 socket_connect_timeout=2,
>             ) as redis,
>             async_sessionmaker(engine).begin() as db,
>         ):
>             event = await db.scalar(
>                 select(Event)
>                 .where(Event.delivered.is_(False))
>                 .order_by(Event.id)
>                 .limit(1)
>                 .with_for_update(skip_locked=True)
>             )
>             if event is None:
>                 return None
>             # Repeating this write sets the same marker.
>             await redis.set(f"board:seen:{event.application_id}", "1")
>             event.delivered = True
>             return event.application_id
>     finally:
>         await engine.dispose()
>
>
> if __name__ == "__main__":
>     print(asyncio.run(deliver()))
> ```

Run `uv run python -m app.worker` after an application. It processes at most one event and prints its application ID. The next call prints None if no eligible work remains. The key is board:seen: followed by the application ID.[^1]

## Try a change #level/mid

Study the RedisFailure block in test_board.py. A failed SET leaves the row pending. A later invocation writes the marker and commits. Confirm the value with the Redis client. Stopping an HTTP process cannot delete this pending database row.

## Design review #level/senior

> [!ai] Application decision
> If SET succeeds and commit fails the worker can repeat the effect. Writing the same value to the same key converges. Email delivery needs provider deduplication or a durable reconciliation policy. Add backoff, an attempt limit, dead-letter handling and monitoring before running continuously.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why is an in-process background task insufficient for this requirement?
> The application process can exit before executing it. A committed event survives restart.

> [!question]- Is delivery exactly once?
> No. Repeated attempts must be safe and the sample requires someone to run the worker.

## Related

[[SQLAlchemy Row Locks and Workers]] · [[Python Redis Cache Expiry]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI background task caveat, PostgreSQL locking and redis-py SET.

> [!lesson-nav] FastAPI · 21 of 25
> [[FastAPI Integration Tests|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Middleware and CORS|Next → Middleware and CORS]]
