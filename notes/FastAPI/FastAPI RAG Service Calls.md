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

# FastAPI RAG Service Calls

> [!abstract] The support policy is stored locally. Operational health belongs to a different service that can time out, send invalid JSON or return a failure status.[^1]

## The pattern

An HTTPX AsyncClient owns reusable connections. Set its base URL from server configuration and keep the tool path fixed. Validate both the HTTP status and the response schema before passing a value to an agent. Close the client at application shutdown.[^1]

## Follow one request

From `app/workflow.py` in the local lab[^1]

```python
        @tool
        async def service_status() -> str:
            """Read the public service health and observation time."""
            try:
                response = await client.get("/status")
                response.raise_for_status()
                health = Status.model_validate_json(response.content)
            except httpx.HTTPError, ValidationError:
                return "[]"
            item = Evidence(
                ref="service:status",
                title="Service monitor",
                text=f"{health.state} at {health.checked_at}",
            )
            return json.dumps([item.model_dump()])
```

The monitor is a separate FastAPI process. It reports synthetic health and the current UTC observation time. A timeout, a non-success status or invalid response data yields an empty observation. The join can still return documented guidance with a warning.

## Try it #level/mid

Stop only the process on port 8011. Repeat an Alice question with include_status true. A policy hit should survive with outcome partial. Restart the monitor and repeat. Then omit the flag and verify its access log stays unchanged.

## Design decision #level/senior

> [!ai] In this application
> A valid timestamp string can still be stale. Production should parse an aware timestamp, enforce a freshness budget and distinguish timeout from malformed output in internal metrics. Never infer an outage merely from an unavailable monitor.

## Complete implementation

> [!example]- `status_service.py` · complete file
> ```python
> from datetime import UTC, datetime
>
> from fastapi import FastAPI
>
> from app.contracts import Status
>
> app = FastAPI()
>
>
> @app.get("/status")
> async def status() -> Status:
>     # A separate service with synthetic data for local runs.
>     return Status(state="healthy", checked_at=datetime.now(UTC).isoformat())
> ```

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Does a timeout mean the monitored service is down?
> No. The observer failed to obtain a reliable answer.

> [!question]- Why keep the URL out of agent input?
> The tool only needs a known service and a fixed read operation.

## Related

[[Python HTTPX Clients and Transports]] · [[LangGraph Answer Assembly]] · [[FastAPI RAG Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — HTTPX clients and timeouts, FastAPI lifespan and Pydantic response validation.

> [!lesson-nav] FastAPI · 5 of 25
> [[FastAPI RAG Ingestion and Migrations|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI RAG Quotas and Deadlines|Next → RAG Quotas and Deadlines]]
