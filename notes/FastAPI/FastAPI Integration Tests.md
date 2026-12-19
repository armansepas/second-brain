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

# FastAPI Integration Tests

> [!abstract] Prove the API contract with real constraints and a simulated outage. Run only on disposable databases with the documented fixtures.[^1]

## The pattern

TestClient enters application lifespan inside a with block. It runs the ASGI application in process. This suite keeps PostgreSQL and Redis real except for one forced failure at the Redis write.[^1]

## In the Job Board

In `test_board.py`

```python
        def submit(_: int) -> int:
            return c.post(path + "/applications", headers=auth("candidate")).status_code

        with ThreadPoolExecutor(2) as pool:
            assert sorted(pool.map(submit, range(2))) == [201, 409]
        assert c.get("/jobs/review/counts", headers=editor).json()[str(jid)] == 1

    # Run only against an isolated lab with no other producers or workers.
    with (
        patch("app.worker.Redis.set", side_effect=RedisFailure("offline")),
        pytest.raises(RedisFailure),
    ):
        asyncio.run(deliver())
```

> [!example]- `test_board.py` · complete file
> ```python
> import asyncio
> from concurrent.futures import ThreadPoolExecutor
> from unittest.mock import patch
>
> import pytest
> from fastapi.testclient import TestClient
> from redis import Redis
> from redis.exceptions import ConnectionError as RedisFailure
> from sqlalchemy import create_engine, text
>
> from app.dependencies import settings
> from app.main import app
> from app.worker import deliver
>
>
> def auth(token: str) -> dict[str, str]:
>     return {"Authorization": f"Bearer {token}"}
>
>
> def test_boundary() -> None:
>     with TestClient(app) as c:
>         assert c.get("/live").json() == {"alive": True}
>         assert c.get("/jobs").status_code == 401
>         assert c.get("/jobs", headers=auth("unknown")).status_code == 401
>         assert c.get("/jobs?limit=51", headers=auth("editor")).status_code == 422
>         for bad in ({"title": " "}, {"title": "QA", "org": 2}):
>             assert c.post("/jobs", headers=auth("editor"), json=bad).status_code == 422
>         assert (
>             c.post("/jobs", headers=auth("candidate"), json={"title": "QA"}).status_code
>             == 403
>         )
>
>
> def test_workflow() -> None:
>     with TestClient(app) as c:
>         editor = auth("editor")
>         other = auth("other")
>         result = c.post(
>             "/jobs", headers=editor, json={"title": " QA ", "description": "x"}
>         )
>         assert result.status_code == 201
>         jid = result.json()["id"]
>         assert result.json() == {"id": jid, "title": "QA", "description": "x"}
>         path = f"/jobs/{jid}"
>         assert (
>             c.patch(path, headers=other, json={"description": "bad"}).status_code == 404
>         )
>         assert c.patch(path, headers=editor, json={}).json()["description"] == "x"
>         assert (
>             c.patch(path, headers=editor, json={"description": None}).json()[
>                 "description"
>             ]
>             is None
>         )
>         assert (
>             c.get(f"/jobs?after={jid - 1}&limit=1", headers=editor).json()[0]["id"]
>             == jid
>         )
>         assert c.get(f"/jobs?after={jid}", headers=editor).json() == []
>         assert c.get("/jobs", headers=other).json() == []
>
>         def submit(_: int) -> int:
>             return c.post(path + "/applications", headers=auth("candidate")).status_code
>
>         with ThreadPoolExecutor(2) as pool:
>             assert sorted(pool.map(submit, range(2))) == [201, 409]
>         assert c.get("/jobs/review/counts", headers=editor).json()[str(jid)] == 1
>
>     # Run only against an isolated lab with no other producers or workers.
>     with (
>         patch("app.worker.Redis.set", side_effect=RedisFailure("offline")),
>         pytest.raises(RedisFailure),
>     ):
>         asyncio.run(deliver())
>     engine = create_engine(settings().database_url.get_secret_value())
>     with engine.connect() as db:
>         aid = db.execute(
>             text("SELECT application_id FROM event WHERE NOT delivered")
>         ).scalar_one()
>     engine.dispose()
>     assert asyncio.run(deliver()) == aid
>     assert asyncio.run(deliver()) is None
>     with Redis.from_url(settings().redis_url.get_secret_value()) as redis:
>         assert redis.get(f"board:seen:{aid}") == b"1"
> ```

Run `uv run pytest -q` before manual submissions. Two tests cover boundary validation and a complete workflow. test_workflow assumes no unrelated pending events or external workers. It deliberately leaves committed examples in the disposable database.[^1]

## Try a change #level/mid

Change the other token’s organization to 1. The cross-tenant assertion should now fail. Restore the fixtures and start with fresh lab databases after an interrupted run. Never point this suite at shared services.

## Design review #level/senior

> [!ai] Application decision
> Two concurrent callers test the outcome without forcing a particular interleaving. To study a precise race add synchronization at the contested operation and observe locks. A passing in-process test does not exercise proxy headers, TLS or network timeouts.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why enter TestClient as a context manager?
> The app uses startup and shutdown resources.

> [!question]- What proves rollback after the worker failure?
> A separate database connection finds the pending event and a later invocation delivers it.

## Related

[[FastAPI Application Workflow]] · [[Python pytest Isolation]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI testing lifespan, Starlette TestClient via FastAPI, pytest and unittest.mock.

> [!lesson-nav] FastAPI · 20 of 25
> [[FastAPI Errors and OpenAPI|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Outbox Worker|Next → Outbox Worker]]
