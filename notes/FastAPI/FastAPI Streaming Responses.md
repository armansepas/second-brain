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

# FastAPI Streaming Responses

> [!abstract] Export records incrementally or push notifications to a browser. Choose a wire format that the receiver can consume as items arrive.[^1]

## The pattern

An async generator yields values one at a time. FastAPI can serialize a typed stream as JSON Lines. EventSourceResponse frames events as text/event-stream, understood by browser EventSource clients.[^1]

## In the Job Board

In `edge.py`

```python
@app.get("/export")
async def export() -> AsyncIterator[dict[str, int]]:
    for job in (4, 8):
        yield {"id": job}


@app.get("/events", response_class=EventSourceResponse)
async def events() -> AsyncIterator[dict[str, int]]:
    yield {"id": 8}
```

Use the complete edge.py in [[FastAPI Middleware and CORS]]. The export prints two JSON lines with IDs 4 and 8. The event stream prints a data field with ID 8. The lab uses finite synthetic data and no private records.[^1]

## Try a change #level/mid

Inspect the Content-Type of each response. For a larger stream test with a real network client, verify when the first item arrives and disconnect midway. Buffered test output alone cannot establish time to first byte.

## Design review #level/senior

> [!ai] Application decision
> After the first bytes a later failure cannot replace the original success status. Define an end marker or resume cursor if incomplete results matter. Release resources on cancellation. Use a WebSocket when clients must also send messages on the same connection.

> [!ai] Verified · 2026-12-16
> The linked [[FastAPI Local Lab]] ran on Python 3.15.3, FastAPI 0.168.1, Pydantic 2.14.4 and SQLAlchemy 2.1.10. The changes proposed above are exercises.

## Check yourself

> [!question]- Can a client parse the entire two-line export as a single JSON object?
> No. Decode complete lines separately.

> [!question]- Why avoid passing the function-scoped session into a generator?
> It may already be closed when the stream consumes the next item.

## Related

[[Python CSV and JSON Lines]] · [[FastAPI Lifespan and Dependencies]] · [[FastAPI Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — FastAPI JSON Lines, server-sent events, WebSockets and dependencies with yield.

> [!lesson-nav] FastAPI · 23 of 25
> [[FastAPI Middleware and CORS|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Deployment and Rollouts|Next → Deployment and Rollouts]]
