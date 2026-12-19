---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# Python HTTPX Clients and Transports

> [!abstract] Test an async feed loader without depending on the upstream site. Put the fake at the transport boundary so URL construction and status handling still run.[^1]

## The pattern

An AsyncClient owns reusable connections. A transport handles sending the prepared request. MockTransport calls a local handler that returns a real response.[^1]

## Run it

First run `uv add httpx` in the project. Save `httpx_clients_and_transports.py` beside `pyproject.toml`. Predict the output, then run `uv run python httpx_clients_and_transports.py`.

```python
import asyncio, httpx
def feed(req: httpx.Request) -> httpx.Response:
    assert req.url.params["page"] == "2"
    return httpx.Response(200, json=[{"id": 7}])
async def main() -> None:
    async with httpx.AsyncClient(base_url="https://example.org",
            transport=httpx.MockTransport(feed), timeout=5) as client:
        response = await client.get("/jobs", params={"page": 2})
        response.raise_for_status()
        print(response.json())
asyncio.run(main())
```

The handler sees a string query value and the body decodes into a list containing job 7. Returning 503 raises HTTPStatusError before data is consumed.[^1]

## Change one thing #level/mid

Raise httpx.ReadTimeout from the handler. Distinguish transport failures from status failures. Retry only eligible operations with a bounded attempt count and a total deadline.

## Where it breaks #level/senior

Reuse a client across a batch and close it at the batch boundary. A pool timeout means waiting for a local connection slot. Measure concurrency and unclosed streaming responses before blaming the remote server.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3 with httpx 0.29.0. The Job Board exercise is original.

## Check yourself

> [!question]- Does this test prove TLS works?
> No sockets are opened. It checks request construction and response handling.

> [!question]- Why avoid creating clients in the page loop?
> It discards the opportunity to reuse pooled connections.

## Related

[[Python Requests and HTTP Status]] · [[_Web Scraping]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — HTTPX clients, async support, transports and timeouts.

> [!lesson-nav] Python · 47 of 54
> [[Python Requests and HTTP Status|← Previous]] · [[_Python|Topic map]] · [[Python Beautiful Soup Selectors|Next → Beautiful Soup Selectors]]
