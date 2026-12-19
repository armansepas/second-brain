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
tags: [enriched, langchain]
---

# LangChain Splitting and Embeddings

> [!abstract] A handbook can be larger than the model context. Split it into passages small enough to retrieve but large enough to preserve meaning.[^1]

## The pattern

RecursiveCharacterTextSplitter tries successive separators. With the default length function, size is measured in characters. Overlap is a target for repeated context near boundaries. An embedding maps text to numerical coordinates so a query can be compared with stored passages.[^1]

## Follow one request

From `app/storage.py` in the local lab[^1]

```python
async def index(
    factory: Factory, tenant: str, data: Upload, embeddings: Embeddings, space: str
) -> int:
    parts = RecursiveCharacterTextSplitter(chunk_size=480, chunk_overlap=60).split_text(
        data.text
    )
    digest = hashlib.sha256(data.model_dump_json().encode()).hexdigest()
    vectors = await embeddings.aembed_documents(parts)
    async with factory.begin() as db:
        for pos, (body, vector) in enumerate(zip(parts, vectors, strict=True)):
            db.add(
```

The lab uses 480 characters, a target overlap of 60 and a 256-coordinate vector. It fingerprints the validated upload, embeds the pieces in one call and pairs them with their positions. zip with strict=True fails on mismatched counts. An exception inside factory.begin rolls back the batch.

## Try it #level/mid

Run `uv run pytest -q -k chunking`. The important refund sentence appears after many paragraphs about storage. Change the separator placement. Inspect the number of chunks and whether the answer still contains fourteen. Repeat with a negation split across the boundary.

## Design decision #level/senior

> [!ai] In this application
> Small passages can separate a rule from an exception. Large ones can bury the answer in unrelated text. Compare candidate sizes on real questions. Version the splitter policy in the space key before changing it or an old fingerprint can collide with new chunk positions.

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Does 480 mean model tokens?
> No. This splitter counts characters.

> [!question]- Why embed before opening the transaction?
> A slow provider should not consume a database connection while generating vectors.

## Related

[[LangChain pgvector Retrieval]] · [[Python Iterators and Generators]] · [[FastAPI RAG Local Lab]] · [[_LangChain]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — recursive splitter, OpenAIEmbeddings and session transactions.

> [!lesson-nav] LangChain · 2 of 7
> [[LangChain Retrieval and Generation|← Previous]] · [[_LangChain|Topic map]] · [[LangChain pgvector Retrieval|Next → pgvector Retrieval]]
