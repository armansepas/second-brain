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

# FastAPI Lifespan and Dependencies

> [!abstract] Open a database pool once per application worker and a fresh session for every request. Make each cleanup happen at the correct boundary.[^1]

## The pattern

Depends asks FastAPI to resolve a callable before invoking its consumer. A dependency may depend on another. A lifespan dependency is initialized at startup and shared until shutdown. A yield dependency can release a resource after its consumer finishes.[^1]

```mermaid
flowchart LR
  A["Settings at startup"] --> B["Shared factory"] --> C["Session per request"] --> D["Close session"]
```
*The factory survives individual calls and is disposed at shutdown.*[^1]

## In the Job Board

In `app/dependencies.py`

```python
Config = Annotated[Settings, Depends(settings, scope="lifespan")]


async def pool(config: Config) -> AsyncIterator[async_sessionmaker[AsyncSession]]:
    engine = create_async_engine(config.database_url.get_secret_value())
    try:
        yield async_sessionmaker(engine, expire_on_commit=False)
    finally:
        await engine.dispose()


Factory = Annotated[async_sessionmaker[AsyncSession], Depends(pool, scope="lifespan")]
```

> [!example]- `app/dependencies.py` · complete file
> ```python
> from collections.abc import AsyncIterator
> from typing import Annotated
>
> from fastapi import Depends, HTTPException
> from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
> from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
>
> from app.config import Role, Settings
>
>
> def settings() -> Settings:
>     return Settings()  # type: ignore[call-arg]
>
>
> Config = Annotated[Settings, Depends(settings, scope="lifespan")]
>
>
> async def pool(config: Config) -> AsyncIterator[async_sessionmaker[AsyncSession]]:
>     engine = create_async_engine(config.database_url.get_secret_value())
>     try:
>         yield async_sessionmaker(engine, expire_on_commit=False)
>     finally:
>         await engine.dispose()
>
>
> Factory = Annotated[async_sessionmaker[AsyncSession], Depends(pool, scope="lifespan")]
>
>
> async def session(factory: Factory) -> AsyncIterator[AsyncSession]:
>     async with factory() as db:
>         yield db
>
>
> DB = Annotated[AsyncSession, Depends(session, scope="function")]
> type Actor = tuple[int, int, Role]
>
>
> async def identify(
>     config: Config,
>     token: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())],
> ) -> Actor:
>     # Local fixtures only. Replace with a verified identity provider for deployment.
>     actor = config.principals.get(token.credentials)
>     if actor is None:
>         raise HTTPException(
>             401, "Unknown token", headers={"WWW-Authenticate": "Bearer"}
>         )
>     return actor
>
>
> User = Annotated[Actor, Depends(identify)]
>
>
> def require(user: Actor, role: Role) -> None:
>     if user[2] != role:
>         raise HTTPException(403, "Role required")
> ```

settings supplies Config. pool consumes Config and yields a factory. session consumes the factory and yields a request-local DB. Function scope closes it before sending the response. The default request scope can keep a yielding dependency until the response finishes.[^1]

## Try a change #level/mid

Use TestClient as a context manager and add a temporary log before and after each yield. Issue two list calls. Expect one factory lifetime and two session lifetimes. Remove raw connection values from logs.

## Design review #level/senior

> [!ai] Application decision
> A streaming generator that touches an already closed function-scoped session has the wrong owner. Either materialize bounded results first or open a resource in the stream with explicit cancellation cleanup. Account for slow clients holding scarce connections.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why avoid a lifespan AsyncSession?
> Overlapping requests would mutate the same transaction and identity map.

> [!question]- Who disposes the engine?
> The pool dependency runs its finally block at shutdown.

## Related

[[SQLAlchemy Engines and Sessions]] · [[Pydantic Settings and Environment]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — advanced lifespan dependencies, dependencies with yield and SQLAlchemy asyncio.

> [!lesson-nav] FastAPI · 11 of 25
> [[FastAPI Routers and Project Layout|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Authentication and Roles|Next → Authentication and Roles]]
