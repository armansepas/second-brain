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

# FastAPI Deployment and Rollouts

> [!abstract] Move from one development server to a rollout plan. Estimate database demand before increasing process count.[^1]

## The pattern

A worker process runs its own application lifespan. A liveness probe checks that the process answers. A separate readiness policy determines whether it can safely accept traffic. Run migrations once before serving code that depends on them.[^1]

## In the Job Board

```sh
uv run alembic upgrade head
uv run alembic check
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

The lab binds to loopback. /live only returns a Boolean. It cannot establish whether PostgreSQL is reachable. Development reload and multiple workers are separate server modes. The local token fixtures must be replaced before exposing any endpoint.[^1]

## Try a change #level/mid

Budget connections for replicas × workers × (pool size + max overflow), then add migration and worker headroom. For two replicas, three workers and five connections without overflow the API budget is thirty. Compare with the database allowance.

## Design review #level/senior

> [!ai] Application decision
> Instrument request latency, error count, pool waits, oldest pending event and retries. Drain requests on shutdown. Use a compatible schema expansion before new writers and delay removal until old instances disappear. A rollback of code cannot recover dropped data.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why might adding workers make requests slower?
> Each pool competes for the same finite database capacity.

> [!question]- Which failure does /live miss?
> A live process can answer while its database is unreachable.

## Related

[[SQLAlchemy Alembic Migrations]] · [[_System Design]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI deployment concepts and server workers, Uvicorn settings and SQLAlchemy pooling.

> [!lesson-nav] FastAPI · 24 of 25
> [[FastAPI Streaming Responses|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI What Is New|Next → What Is New]]
