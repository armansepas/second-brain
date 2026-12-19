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

# LangChain pgvector Retrieval

> [!abstract] A customer must never receive a different organization’s policy. Make tenant membership and embedding compatibility part of the search itself.[^1]

## The pattern

pgvector stores vectors in PostgreSQL. Cosine distance measures directional dissimilarity. Smaller values rank closer. A SQLAlchemy expression can filter, order and limit in the database. The example performs exact search with no approximate vector index.[^1]

## Follow one request

From `app/storage.py` in the local lab[^1]

```python
    vector = await embeddings.aembed_query(question)
    if not any(vector):
        return []
    distance = Chunk.vector.cosine_distance(vector)
    stmt = (
        select(Chunk)
        .where(Chunk.tenant == tenant, Chunk.space == space, distance < 0.82)
        .order_by(distance, Chunk.id)
        .limit(3)
    )
    async with factory() as db:
```

The SQL predicate requires both tenant and space. It keeps distances below 0.82, breaks ties by row ID and takes three candidates. The local fixture separately checks token overlap to discard hash collisions. A zero query vector returns early. The guard runs after LIMIT, so collisions can still displace relevant candidates.

## Try it #level/mid

Inspect rag_chunk in the disposable database. Compare the same question as alice and bob. Then index a different policy as bob. Confirm each reply cites only its own tenant. Run the test for a missing term and distinguish empty retrieval from a database exception.

## Design decision #level/senior

> [!ai] In this application
> The cutoff is an experiment. Measure recall at three and false positives on a labeled set before changing models. A nearest-neighbor result does not establish relevance. Start with an exact baseline. Compare approximate index recall, query time and filtered results on the actual extension version before switching.

## Complete implementation

> [!example]- `app/storage.py` · complete file
> ```python
> import hashlib
> import re
>
> from langchain_core.embeddings import Embeddings
> from langchain_text_splitters import RecursiveCharacterTextSplitter
> from pgvector.sqlalchemy import VECTOR
> from sqlalchemy import UniqueConstraint, select
> from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
> from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
>
> from app.contracts import Evidence, Upload
>
> DIM = 256
> type Factory = async_sessionmaker[AsyncSession]
>
>
> class Base(DeclarativeBase):
>     pass
>
>
> class Chunk(Base):
>     __tablename__ = "rag_chunk"
>     __table_args__ = (
>         UniqueConstraint("tenant", "space", "digest", "position", name="uq_chunk"),
>     )
>     id: Mapped[int] = mapped_column(primary_key=True)
>     tenant: Mapped[str]
>     space: Mapped[str]
>     digest: Mapped[str]
>     position: Mapped[int]
>     title: Mapped[str]
>     body: Mapped[str]
>     vector: Mapped[list[float]] = mapped_column(VECTOR(DIM))
>
>
> def terms(text: str) -> set[str]:
>     return set(re.findall(r"\w+", text.casefold())) - {
>         "a",
>         "is",
>         "how",
>         "the",
>         "do",
>         "i",
>         "to",
>         "what",
>         "and",
>         "of",
>     }
>
>
> class WordBuckets(Embeddings):
>     """A reproducible lexical baseline, not a semantic model."""
>
>     def embed_query(self, text: str) -> list[float]:
>         vector = [0.0] * DIM
>         for word in terms(text):
>             vector[hashlib.sha256(word.encode()).digest()[0]] = 1.0
>         return vector
>
>     def embed_documents(self, texts: list[str]) -> list[list[float]]:
>         return [self.embed_query(t) for t in texts]
>
>
> async def index(
>     factory: Factory, tenant: str, data: Upload, embeddings: Embeddings, space: str
> ) -> int:
>     parts = RecursiveCharacterTextSplitter(chunk_size=480, chunk_overlap=60).split_text(
>         data.text
>     )
>     digest = hashlib.sha256(data.model_dump_json().encode()).hexdigest()
>     vectors = await embeddings.aembed_documents(parts)
>     async with factory.begin() as db:
>         for pos, (body, vector) in enumerate(zip(parts, vectors, strict=True)):
>             db.add(
>                 Chunk(
>                     tenant=tenant,
>                     space=space,
>                     digest=digest,
>                     position=pos,
>                     title=data.title,
>                     body=body,
>                     vector=vector,
>                 )
>             )
>     return len(parts)
>
>
> async def search(
>     factory: Factory, tenant: str, question: str, embeddings: Embeddings, space: str
> ) -> list[Evidence]:
>     vector = await embeddings.aembed_query(question)
>     if not any(vector):
>         return []
>     distance = Chunk.vector.cosine_distance(vector)
>     stmt = (
>         select(Chunk)
>         .where(Chunk.tenant == tenant, Chunk.space == space, distance < 0.82)
>         .order_by(distance, Chunk.id)
>         .limit(3)
>     )
>     async with factory() as db:
>         rows = await db.scalars(stmt)
>         return [
>             Evidence(ref=f"chunk:{row.id}", title=row.title, text=row.body)
>             for row in rows
>             if not isinstance(embeddings, WordBuckets)
>             or terms(question) & terms(row.body)
>         ]
> ```

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Why isolate spaces even at the same dimension?
> Distinct models assign different meanings to coordinates.

> [!question]- Why do IDs appear after distance in the ordering?
> Equal distances need a repeatable tie breaker.

## Related

[[SQLAlchemy Queries and Aggregation]] · [[LangChain Model Providers]] · [[FastAPI RAG Local Lab]] · [[_LangChain]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — pgvector SQLAlchemy adapter, exact search and filtering.

> [!lesson-nav] LangChain · 3 of 7
> [[LangChain Splitting and Embeddings|← Previous]] · [[_LangChain|Topic map]] · [[LangChain Agents and Tool Messages|Next → Agents and Tool Messages]]
