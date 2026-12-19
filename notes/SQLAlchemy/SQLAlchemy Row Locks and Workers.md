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

# SQLAlchemy Row Locks and Workers

> [!abstract] Two workers should take different pending events. Claim one row while another transaction can keep scanning.[^1]

## The pattern

SELECT FOR UPDATE locks chosen rows until transaction end. SKIP LOCKED bypasses already locked candidates. Ordering by event ID makes the preference explicit. Limit one caps the claim.[^1]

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

The transaction remains open across the Redis write in this small lab. If Redis raises, the delivered flag remains false. Starting another worker later can retry. A return of None means no eligible unlocked event at that moment.[^1]

## Try a change #level/mid

Create two applications in the local lab and start two worker commands. Check the resulting Redis keys and delivered flags. Repeat with only one pending event and observe an idle worker.

## Design review #level/senior

> [!ai] Application decision
> Skipping locked rows gives an incomplete view, suitable for work distribution. It is a poor basis for reporting. At higher load use a short claim transaction with a lease, expiry and owner token. Allow recovery after crashes and deduplicate the external effect.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Does no result prove the queue is drained?
> Another worker may hold the remaining eligible row.

> [!question]- What resource stays occupied during Redis I/O?
> A database transaction, connection and row lock.

## Related

[[FastAPI Outbox Worker]] · [[_PostgreSQL]] · [[FastAPI Local Lab]] · [[_SQLAlchemy]]

[^1]: [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 fastapi and pydantic]] — SQLAlchemy with_for_update and PostgreSQL SELECT locking clause.

> [!lesson-nav] SQLAlchemy · 8 of 9
> [[SQLAlchemy Conflict Handling|← Previous]] · [[_SQLAlchemy|Topic map]] · [[SQLAlchemy What Is New|Next → What Is New]]
