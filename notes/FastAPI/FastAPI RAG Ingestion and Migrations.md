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

# FastAPI RAG Ingestion and Migrations

> [!abstract] A caller times out after uploading a policy and retries. Avoid duplicate chunks and prevent half-indexed documents.[^1]

## The pattern

The migration enables the vector extension before creating a table that depends on its type. Chunk rows carry tenant, embedding space, content digest and position. A unique constraint on all four coordinates concurrent writes. A session transaction commits the complete batch or rolls it back.[^1]

## Follow one request

From `app/main.py` in the local lab[^1]

```python
    @app.post("/documents", status_code=201)
    async def ingest(
        data: Upload, tenant: Annotated[str, Depends(actor)]
    ) -> dict[str, int]:
        try:
            count = await index(factory, tenant, data, embeddings, space)
        except IntegrityError as err:
            if (
                getattr(err.orig, "sqlstate", None) == "23505"
                and getattr(getattr(err.orig, "diag", None), "constraint_name", None)
                == "uq_chunk"
            ):
                raise HTTPException(409, "Already indexed") from err
            raise
        return {"chunks": count}
```

The app translates the named uniqueness violation to HTTP 409. Other integrity errors escape. A title change alters the fingerprint. A newer policy is another document in this lab and does not supersede the old one. See the full table and index function in [[LangChain pgvector Retrieval]].

## Try it #level/mid

Submit the same document twice, then submit it from the other tenant. The first call returns 201, the repeat returns 409 and the different tenant can create its own rows. Inspect the unique constraint in the generated revision. A retry can still spend embedding calls before the conflict.

## Design decision #level/senior

> [!ai] In this application
> For large documents create an ingestion job and process it with a worker. Track a logical source ID, immutable revisions and one searchable active revision. Switch active versions atomically after indexing succeeds. Filter inactive revisions on every query. Deletion must cover stored text, vectors, cached results and any retained traces.

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Why is chunk position part of uniqueness?
> A document can produce multiple rows with the same digest.

> [!question]- What prevents a half-written batch?
> All inserts share one transaction and errors escape its context.

## Related

[[SQLAlchemy Alembic Migrations]] · [[SQLAlchemy Transactions and Flush]] · [[LangChain Splitting and Embeddings]] · [[FastAPI RAG Local Lab]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — pgvector extension, ORM transactions, Alembic migration setup and the index function.

> [!lesson-nav] FastAPI · 4 of 25
> [[FastAPI RAG Request Contracts|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI RAG Service Calls|Next → RAG Service Calls]]
