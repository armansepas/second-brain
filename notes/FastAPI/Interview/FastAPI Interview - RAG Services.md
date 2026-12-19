---
type: interview
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 langchain and langgraph]]", "[[src 2026-12-16 pgvector and rag services]]", "[[src 2026-12-16 python libraries]]", "[[src 2026-12-16 sqlalchemy and alembic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, fastapi, interview]
topics: ["[[_FastAPI]]"]
lessons: ["[[FastAPI RAG Request Contracts]]", "[[FastAPI RAG Service Calls]]", "[[FastAPI RAG Quotas and Deadlines]]", "[[FastAPI RAG Ingestion and Migrations]]", "[[FastAPI RAG Evaluation]]"]
questions: 12
---

# FastAPI Interview - RAG Services

> [!abstract] RAG Services in the Runbook Assistant. Start with [[FastAPI RAG Request Contracts]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What separates an upload from a query?

> [!success]- Answer
> **Short answer** — They have distinct request models.
>
> **Why** — A document carries title and text while a question can request status.
>
> **Learn it** — [[FastAPI RAG Request Contracts#The pattern]]

### Q2 · easy · Which client reads the monitor asynchronously?

> [!success]- Answer
> **Short answer** — An HTTPX AsyncClient.
>
> **Why** — It reuses connections and closes on shutdown.
>
> **Learn it** — [[FastAPI RAG Service Calls#The pattern]]

### Q3 · easy · What happens to attempt twenty-one during one quota window?

> [!success]- Answer
> **Short answer** — The route returns 429.
>
> **Why** — It rejects the question before running the graph.
>
> **Learn it** — [[FastAPI RAG Quotas and Deadlines#The pattern]]

## Medium

### Q4 · medium · Why can changing a document title create another version? #level/mid

> [!success]- Answer
> **Short answer** — The validated upload contributes to the fingerprint.
>
> **Why** — A changed title produces a new digest.
>
> **Learn it** — [[FastAPI RAG Ingestion and Migrations#Follow one request]]

### Q5 · medium · Why reject a valid JSON field named tenant? #level/mid

> [!success]- Answer
> **Short answer** — It is outside the request contract.
>
> **Why** — The authenticated credential determines access.
>
> **Learn it** — [[FastAPI RAG Request Contracts#Try it]]

### Q6 · medium · Why does the test show degraded while the demo shows healthy? #level/mid

> [!success]- Answer
> **Short answer** — The test injects a controlled transport.
>
> **Why** — The demo calls a separate service with synthetic healthy status.
>
> **Learn it** — [[FastAPI RAG Evaluation#Try it]]

## Hard

### Q7 · hard · Why is a validly shaped health response insufficient to establish freshness? #level/senior

> [!success]- Answer
> **Short answer** — A timestamp can be old.
>
> **Why** — Parse it and compare its age with an explicit budget.
>
> **Learn it** — [[FastAPI RAG Service Calls#Design decision]]

### Q8 · hard · How does quota service failure differ from a graph timeout? #level/senior

> [!success]- Answer
> **Short answer** — Unavailable quotas return 503 before graph work.
>
> **Why** — The route maps its workflow deadline to 504.
>
> **Learn it** — [[FastAPI RAG Quotas and Deadlines#Follow one request]]

### Q9 · hard · Why can a duplicate upload still incur provider costs? #level/senior

> [!success]- Answer
> **Short answer** — Embedding runs before the unique constraint is tested.
>
> **Why** — The rollback only affects database writes.
>
> **Learn it** — [[FastAPI RAG Ingestion and Migrations#Try it]]

## Expert

### Q10 · expert · Why can twenty admitted questions exceed a model spending budget? #level/senior

> [!success]- Answer
> **Short answer** — An agent may invoke several tools and models.
>
> **Why** — Account for concurrency, tokens and uploads separately.
>
> **Learn it** — [[FastAPI RAG Quotas and Deadlines#Design decision]]

### Q11 · expert · What separates a retrieval regression from a writing regression? #level/senior

> [!success]- Answer
> **Short answer** — Check labeled passage recall before claim support.
>
> **Why** — An answer cannot reliably recover evidence omitted by retrieval.
>
> **Learn it** — [[FastAPI RAG Evaluation#Design decision]]

### Q12 · expert · How can a replacement policy go live without exposing a partially indexed revision? #level/senior

> [!success]- Answer
> **Short answer** — Index an immutable candidate and atomically switch the active revision.
>
> **Why** — Restrict queries to the active revision.
>
> **Learn it** — [[FastAPI RAG Ingestion and Migrations#Design decision]]

## Related

[[_FastAPI Interview]] · [[_FastAPI]]

> [!lesson-nav] FastAPI Interview · 6 of 6
> [[FastAPI Interview - Transport and Deployment|← Previous]] · [[_FastAPI Interview|Interview map]] · [[_LangChain|Next → LangChain]]
