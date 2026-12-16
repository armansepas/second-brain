---
type: source
status: draft
sources: []
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, fastapi]
---

# pgvector and rag services

## Origin

Fetched 2026-12-16 in `raw/2026-12-16-rag/`. pgvector contributors, [Python adapter 0.5.1](https://github.com/pgvector/pgvector-python/tree/v0.5.1) and [server extension 0.8.1](https://github.com/pgvector/pgvector/tree/v0.8.1) as installed in the local pg17 image. PostgreSQL 17.8 and Redis 8.12.0 measured inside the disposable services. Redis documentation is rolling.

## Summary

The SQLAlchemy column stores a fixed number of coordinates. The application filters tenant and embedding space in SQL before selecting results. Redis counts attempts while HTTPX calls the status service.

## Evidence

- [pgvector 0.8.1](https://github.com/pgvector/pgvector/blob/v0.8.1/README.md) — “By default, pgvector performs exact nearest neighbor search”. The Python adapter lists `cosine_distance` and `VECTOR` in its SQLAlchemy examples.
- [Server changelog](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md) — 1.0.0 on 2026-12-08 “Enabled iterative index scans by default for HNSW”. The image here predates that default. The lab uses no approximate index.
- Redis command references from Redis contributors — [INCR](https://redis.io/docs/latest/commands/incr/), [EXPIRE](https://redis.io/docs/latest/commands/expire/), [EVAL](https://redis.io/docs/latest/commands/eval/). Client 8.2.1 and HTTPX 0.29.0 from [[src 2026-12-16 python libraries]].
- See [[src 2026-12-16 fastapi and pydantic]] and [[src 2026-12-16 sqlalchemy and alembic]] for the matching HTTP, session and migration sources.

## Notes

[[FastAPI RAG Local Lab]] · [[LangChain pgvector Retrieval]] · [[FastAPI RAG Quotas and Deadlines]]. The 256 dimensions, three hits, distance threshold and quota are exercise settings.
