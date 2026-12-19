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

# FastAPI RAG Evaluation

> [!abstract] A green API test can hide a poor answer. Test orchestration, retrieval and generation separately and keep the expected evidence alongside each question.[^1]

## The pattern

The suite runs FastAPI with HTTPX ASGITransport and explicitly enters application lifespan. PostgreSQL and Redis are real. The status transport is replaced with a controlled response. Random tenant names keep reruns independent. Only use disposable databases because test rows remain committed.[^1]

## Follow one request

From `test_rag.py` in the local lab[^1]

```python
    a, b = await asyncio.gather(
        *(client.post("/ask", json=question, headers=auth(t)) for t in ["a", "b"])
    )
    assert a.json()["outcome"] == "answered", a.text
    assert (
        len(a.json()["citations"]) == 2
        and "fourteen" in a.text
        and "degraded" in a.text
    )
    assert b.json()["outcome"] == "partial" and "fourteen" not in b.text
    other = await client.post("/ask", json={"question": "seahorses"}, headers=auth("a"))
    assert other.json()["outcome"] == "insufficient" and not other.json()["citations"]
```

The same question runs concurrently for two tenants. One answer must include both the policy and degraded status. The other can see only the public observation. The six tests cover duplicate uploads, invalid tenant input, quotas, forged excerpts, monitor failure, invalid writer references and retrieval from a multi-chunk input.

## Try it #level/mid

Run `uv run pytest -q` and then `uv run python demo.py` against both live local services. The test fixture reports degraded and the local monitor reports healthy. This deliberate difference proves which dependency each run exercised. Inspect the complete suite below.

## Design decision #level/senior

> [!ai] In this application
> Build a labeled set with a relevant document ID, answerable flag and required facts for each query. Measure the fraction of answerable questions with the right passage in the first three results, then the fraction of generated claims supported by their cited text. Track incorrect answers to unanswerable questions separately. Include paraphrases, policy exceptions and superseded documents. Block releases on any cross-tenant disclosure.

## Complete implementation

> [!example]- `test_rag.py` · complete file
> ```python
> import asyncio
> from collections.abc import AsyncIterator
> from uuid import uuid4
>
> import httpx
> import pytest
>
> from app.agents import verify
> from app.contracts import Claim, Evidence, Selection, Settings
> from app.main import make_app
>
>
> def auth(token: str) -> dict[str, str]:
>     return {"Authorization": "Bearer " + token}
>
>
> @pytest.fixture
> async def client() -> AsyncIterator[httpx.AsyncClient]:
>     def monitor(req: httpx.Request) -> httpx.Response:
>         assert req.url.path == "/status"
>         return httpx.Response(
>             200, json={"state": "degraded", "checked_at": "2026-12-16T10:00:00Z"}
>         )
>
>     cfg = Settings(
>         tokens={"a": uuid4().hex, "b": uuid4().hex},
>         chat_model=None,
>         embedding_model=None,
>     )  # type: ignore[call-arg]
>     app = make_app(cfg, httpx.MockTransport(monitor))
>     async with (
>         app.router.lifespan_context(app),
>         httpx.AsyncClient(
>             transport=httpx.ASGITransport(app=app), base_url="http://test"
>         ) as c,
>     ):
>         yield c
>
>
> doc = {"title": "Support policy", "text": "Refund requests expire after fourteen days."}
> question = {"question": "What is the refund deadline?", "include_status": True}
>
>
> async def test_flow(client: httpx.AsyncClient) -> None:
>     assert (await client.post("/documents", json=doc)).status_code == 401
>     assert (await client.post("/documents", json=doc, headers=auth("a"))).json() == {
>         "chunks": 1
>     }
>     assert (
>         await client.post("/documents", json=doc, headers=auth("a"))
>     ).status_code == 409
>     assert (
>         await client.post("/ask", json={**question, "tenant": "b"}, headers=auth("a"))
>     ).status_code == 422
>     a, b = await asyncio.gather(
>         *(client.post("/ask", json=question, headers=auth(t)) for t in ["a", "b"])
>     )
>     assert a.json()["outcome"] == "answered", a.text
>     assert (
>         len(a.json()["citations"]) == 2
>         and "fourteen" in a.text
>         and "degraded" in a.text
>     )
>     assert b.json()["outcome"] == "partial" and "fourteen" not in b.text
>     other = await client.post("/ask", json={"question": "seahorses"}, headers=auth("a"))
>     assert other.json()["outcome"] == "insufficient" and not other.json()["citations"]
>
>
> async def test_quota(client: httpx.AsyncClient) -> None:
>     results = [
>         (
>             await client.post("/ask", headers=auth("a"), json={"question": "x"})
>         ).status_code
>         for _ in range(21)
>     ]
>     assert results == [200] * 20 + [429]
>
>
> def test_forgery() -> None:
>     hits = [Evidence(ref="chunk:1", title="Policy", text="fourteen days")]
>     fake = Selection(
>         claims=[
>             Claim(ref="chunk:1", quote="three days"),
>             Claim(ref="chunk:9", quote="fourteen"),
>         ]
>     )
>     assert verify(fake, hits) == []
>
>
> async def test_outage() -> None:
>     def offline(req: httpx.Request) -> httpx.Response:
>         raise httpx.ReadTimeout("simulated outage", request=req)
>
>     cfg = Settings(tokens={"a": uuid4().hex}, chat_model=None, embedding_model=None)  # type: ignore[call-arg]
>     app = make_app(cfg, httpx.MockTransport(offline))
>     async with (
>         app.router.lifespan_context(app),
>         httpx.AsyncClient(
>             transport=httpx.ASGITransport(app=app), base_url="http://test"
>         ) as c,
>     ):
>         await c.post("/documents", json=doc, headers=auth("a"))
>         response = await c.post("/ask", json=question, headers=auth("a"))
>         assert response.json()["outcome"] == "partial" and "fourteen" in response.text
>
>
> def test_citation_fallback() -> None:
>     from app.synthesis import Draft, Sentence, render
>
>     hits = [Evidence(ref="chunk:1", title="Policy", text="fourteen days")]
>     for ref in ["chunk:9", "chunk:1"]:
>         summary, generated = render(
>             hits, Draft(sentences=[Sentence(text="Two weeks", ref=ref)])
>         )
>         assert generated == (ref == "chunk:1")
>         assert summary == (
>             "Two weeks [chunk:1]" if generated else "fourteen days [chunk:1]"
>         )
>
>
> async def test_chunking_and_no_status(client: httpx.AsyncClient) -> None:
>     data = {
>         "title": "Runbook",
>         "text": ("storage capacity escalation. " * 45)
>         + "\n\nRefund requests expire after fourteen days.",
>     }
>     upload = await client.post("/documents", json=data, headers=auth("a"))
>     assert upload.json()["chunks"] > 1
>     answer = await client.post(
>         "/ask", json={"question": "refund requests"}, headers=auth("a")
>     )
>     assert "fourteen" in answer.text and "degraded" not in answer.text
>     assert answer.json()["outcome"] == "answered"
> ```

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Why keep a real vector database in the test?
> It exercises actual filtering, ranking and constraints.

> [!question]- Does the scripted model measure answer quality?
> No. Evaluate a real model separately against reviewed evidence and representative questions.

## Related

[[Python pytest Isolation]] · [[LangChain Evidence and Structured Output]] · [[FastAPI RAG Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — LangGraph testing, HTTPX transports, pytest and verified local runs.

> [!lesson-nav] FastAPI · 7 of 25
> [[FastAPI RAG Quotas and Deadlines|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Local Lab|Next → Local Lab]]
