---
type: howto
status: draft
sources: ["[[src 2026-12-16 langchain and langgraph]]", "[[src 2026-12-16 pgvector and rag services]]", "[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, fastapi]
---

# FastAPI RAG Quotas and Deadlines

> [!abstract] One question may trigger several model and service calls. Decide when to refuse work and which resource each limit protects.[^1]

## The pattern

The authenticated tenant selects a Redis counter. An atomic script increments it and attaches a 60-second expiry only on the first increment. The twenty-first attempt in that window returns 429. Redis failure returns 503 before the graph runs.[^1]

## Follow one request

From `app/main.py` in the local lab[^1]

```python
    @app.post("/ask")
    async def ask(data: Ask, tenant: Annotated[str, Depends(actor)]) -> Answer:
        # One atomic increment + expiry. Count attempts before spending model calls.
        script = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n"
        try:
            used = await redis.eval(script, 1, f"rag:limit:{tenant}")
        except RedisError as err:
            raise HTTPException(503, "Quota service unavailable") from err
        if used > 20:
            raise HTTPException(429, "Question limit reached")
        try:
            async with asyncio.timeout(30):
                result = await graph.ainvoke({"request": data, "tenant": tenant})
            return result["answer"]
        except TimeoutError as err:
            raise HTTPException(504, "Workflow deadline exceeded") from err
        except (ValidationError, GraphRecursionError) as err:
            raise HTTPException(502, "Invalid agent result") from err
```

The route surrounds graph invocation with a 30-second timeout. Each specialist separately limits graph steps. Deadline expiry maps to 504. An invalid selection or graph recursion error maps to 502. These mappings do not cover every provider exception. See the complete application below.

## Try it #level/mid

Run `uv run pytest -q -k quota`. The fixture uses a fresh tenant. Check that request 20 is admitted and request 21 is rejected. Use a second tenant to see an independent budget. Check the remaining expiry during the run to ensure subsequent calls do not reset it.

## Design decision #level/senior

> [!ai] In this application
> This is a fixed window beginning with the first attempt. Bursts across its boundary remain possible. Charge uploads as well as queries before enabling paid embeddings. Limit concurrent calls, tokens and total provider spend separately. Cancelling the local wait cannot retract work already accepted by a remote provider.

## Complete implementation

> [!example]- `app/main.py` · complete file
> ```python
> import asyncio
> from contextlib import asynccontextmanager
> from typing import Annotated
>
> import httpx
> from fastapi import Depends, FastAPI, HTTPException
> from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
> from langchain_core.embeddings import Embeddings
> from langchain_openai import OpenAIEmbeddings
> from langgraph.errors import GraphRecursionError
> from pydantic import ValidationError
> from redis.asyncio import Redis
> from redis.exceptions import RedisError
> from sqlalchemy.exc import IntegrityError
> from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
>
> from app.contracts import Answer, Ask, Settings, Upload
> from app.storage import DIM, WordBuckets, index
> from app.workflow import workflow
>
>
> def make_app(
>     config: Settings, transport: httpx.AsyncBaseTransport | None = None
> ) -> FastAPI:
>     engine = create_async_engine(config.db.get_secret_value())
>     factory = async_sessionmaker(engine)
>     redis = Redis.from_url(
>         config.redis.get_secret_value(), socket_timeout=2, socket_connect_timeout=2
>     )
>     client = httpx.AsyncClient(
>         base_url=config.status_url, transport=transport, timeout=2
>     )
>     embeddings: Embeddings = (
>         OpenAIEmbeddings(
>             model=config.embedding_model,
>             dimensions=DIM,
>             timeout=12,
>             max_retries=0,
>         )
>         if config.embedding_model
>         else WordBuckets()
>     )
>     space = (
>         f"openai:{config.embedding_model}:{DIM}:v1"
>         if config.embedding_model
>         else "words:256:v1"
>     )
>     graph = workflow(factory, client, embeddings, space, config.chat_model)
>
>     @asynccontextmanager
>     async def lifespan(app: FastAPI):
>         try:
>             yield
>         finally:
>             await client.aclose()
>             await redis.aclose()
>             await engine.dispose()
>
>     app = FastAPI(title="Runbook Assistant", lifespan=lifespan)
>
>     async def actor(
>         auth: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())],
>     ) -> str:
>         tenant = config.tokens.get(auth.credentials)
>         if not tenant:
>             raise HTTPException(
>                 401, "Invalid token", headers={"WWW-Authenticate": "Bearer"}
>             )
>         return tenant
>
>     @app.post("/documents", status_code=201)
>     async def ingest(
>         data: Upload, tenant: Annotated[str, Depends(actor)]
>     ) -> dict[str, int]:
>         try:
>             count = await index(factory, tenant, data, embeddings, space)
>         except IntegrityError as err:
>             if (
>                 getattr(err.orig, "sqlstate", None) == "23505"
>                 and getattr(getattr(err.orig, "diag", None), "constraint_name", None)
>                 == "uq_chunk"
>             ):
>                 raise HTTPException(409, "Already indexed") from err
>             raise
>         return {"chunks": count}
>
>     @app.post("/ask")
>     async def ask(data: Ask, tenant: Annotated[str, Depends(actor)]) -> Answer:
>         # One atomic increment + expiry. Count attempts before spending model calls.
>         script = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n"
>         try:
>             used = await redis.eval(script, 1, f"rag:limit:{tenant}")
>         except RedisError as err:
>             raise HTTPException(503, "Quota service unavailable") from err
>         if used > 20:
>             raise HTTPException(429, "Question limit reached")
>         try:
>             async with asyncio.timeout(30):
>                 result = await graph.ainvoke({"request": data, "tenant": tenant})
>             return result["answer"]
>         except TimeoutError as err:
>             raise HTTPException(504, "Workflow deadline exceeded") from err
>         except (ValidationError, GraphRecursionError) as err:
>             raise HTTPException(502, "Invalid agent result") from err
>
>     return app
>
>
> def create_app() -> FastAPI:
>     return make_app(Settings())  # type: ignore[call-arg]
> ```

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Does every accepted question cost one model call?
> No. A request may involve several tool loops and a writer.

> [!question]- What if expiry were reset on every attempt?
> Sustained traffic could keep the same counter alive indefinitely.

## Related

[[Python Redis Cache Expiry]] · [[Python Async with asyncio]] · [[LangChain Agents and Tool Messages]] · [[FastAPI RAG Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — Redis EVAL, INCR and EXPIRE, asyncio timeout and graph recursion limits.

> [!lesson-nav] FastAPI · 6 of 25
> [[FastAPI RAG Service Calls|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI RAG Evaluation|Next → RAG Evaluation]]
