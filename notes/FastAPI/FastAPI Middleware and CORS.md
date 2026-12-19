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

# FastAPI Middleware and CORS

> [!abstract] A browser frontend needs a request identifier on responses. Allow the intended origin and expose that header without weakening the API’s role checks.[^1]

## The pattern

Middleware wraps the next handler. Code before call_next sees the request and code after it can modify the returned response. Cross-origin resource sharing governs which browser origins may read responses.[^1]

## In the Job Board

In `edge.py`

```python
origin = "http://localhost:5173"
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin],
    allow_methods=["GET"],
    allow_headers=["Authorization"],
    expose_headers=["X-Request-ID"],
)


@app.middleware("http")
async def trace(request: Request, call_next: RequestResponseEndpoint) -> Response:
    response = await call_next(request)
    response.headers["X-Request-ID"] = uuid4().hex
```

> [!example]- `edge.py` · complete file
> ```python
> from collections.abc import AsyncIterator
> from uuid import uuid4
>
> from fastapi import FastAPI, Request, Response
> from fastapi.middleware.cors import CORSMiddleware
> from fastapi.sse import EventSourceResponse
> from fastapi.testclient import TestClient
> from starlette.middleware.base import RequestResponseEndpoint
>
> app = FastAPI()
> origin = "http://localhost:5173"
> app.add_middleware(
>     CORSMiddleware,
>     allow_origins=[origin],
>     allow_methods=["GET"],
>     allow_headers=["Authorization"],
>     expose_headers=["X-Request-ID"],
> )
>
>
> @app.middleware("http")
> async def trace(request: Request, call_next: RequestResponseEndpoint) -> Response:
>     response = await call_next(request)
>     response.headers["X-Request-ID"] = uuid4().hex
>     return response
>
>
> @app.get("/export")
> async def export() -> AsyncIterator[dict[str, int]]:
>     for job in (4, 8):
>         yield {"id": job}
>
>
> @app.get("/events", response_class=EventSourceResponse)
> async def events() -> AsyncIterator[dict[str, int]]:
>     yield {"id": 8}
>
>
> if __name__ == "__main__":
>     with TestClient(app) as c:
>         preflight = c.options(
>             "/export",
>             headers={
>                 "Origin": origin,
>                 "Access-Control-Request-Method": "GET",
>                 "Access-Control-Request-Headers": "Authorization",
>             },
>         )
>         assert preflight.status_code == 200
>         result = c.get("/export", headers={"Origin": origin})
>         assert result.headers["access-control-allow-origin"] == origin
>         assert result.headers["x-request-id"]
>         print(result.text.splitlines())
>         print(c.get("/events").text.strip())
> ```

Run `uv run python edge.py`. A simulated preflight OPTIONS asks whether an origin can send GET with Authorization. The real GET returns the allowed origin and a generated identifier. expose_headers lets browser JavaScript read it.[^1]

## Try a change #level/mid

Change the request Origin to http://localhost:5174 without changing the allowlist. Inspect the preflight status and the actual response headers. Scheme, host and port determine an origin. A different port is a different origin.

## Design review #level/senior

> [!ai] Application decision
> CORS does not authenticate non-browser clients. Keep the application authorization checks. Return the correlation ID on error paths too if needed and record it in server logs. A timer around call_next alone may miss streaming body time.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Why list Authorization separately from X-Request-ID?
> One is a permitted incoming header. The other is exposed to a browser reading the response.

> [!question]- Does this fixture test a real browser?
> No. It asserts the server side of the exchange with TestClient.

## Related

[[FastAPI Streaming Responses]] · [[_Web Platform]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI middleware and CORS, Starlette middleware via FastAPI.

> [!lesson-nav] FastAPI · 22 of 25
> [[FastAPI Outbox Worker|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Streaming Responses|Next → Streaming Responses]]
