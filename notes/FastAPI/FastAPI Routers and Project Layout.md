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

# FastAPI Routers and Project Layout

> [!abstract] Keep one server entry point while different people maintain validation, persistence and HTTP behavior.[^1]

## The pattern

An APIRouter groups operations. include_router adds its routes to the application. A prefix is applied to the paths in that router. Tags group operations in generated documentation.[^1]

```mermaid
flowchart LR
  A["main"] --> B["routes"] --> C["service"] --> D["models"]
```
*The HTTP layer invokes the workflow and persistence definitions.*[^1]

## In the Job Board

In `app/main.py`

```python
from fastapi import FastAPI

from app.routes import router

app = FastAPI(title="Board", version="1.0")
app.include_router(router)


@app.get("/live")
async def live() -> dict[str, bool]:
    return {"alive": True}
```

In app/routes.py the jobs router has prefix /jobs. The empty POST path becomes /jobs. The separate /live route needs no query. Import direction runs from main to routes to dependencies and service, then to config or models.[^1]

## Try a change #level/mid

Create an empty app/__init__.py. Add a second router for reports and include it in main. Check /openapi.json for the new path. A decorator on an unmounted router alone will not expose the endpoint.

## Design review #level/senior

> [!ai] Application decision
> The sample service raises HTTPException to stay small. When a CLI or worker also calls it, replace those exceptions with domain errors and translate them in the HTTP layer. Keep transaction ownership visible to the caller.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- What does a tag change?
> Documentation grouping. It grants no access.

> [!question]- Why should a model avoid importing main?
> That can close an import cycle before the application is constructed.

## Related

[[Python Modules Packages and Imports]] · [[FastAPI Lifespan and Dependencies]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — bigger applications, router inclusion and path operation configuration.

> [!lesson-nav] FastAPI · 10 of 25
> [[FastAPI Request Parameters|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Lifespan and Dependencies|Next → Lifespan and Dependencies]]
