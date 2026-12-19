---
type: concept
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [Full-text search, Inverted index, Search engine design, Postgres full text search]
tags: [system-design, search, postgresql, elasticsearch]
---

# System Design Search

> [!abstract] In one breath
> Keyword search needs an **inverted index**: a map from each word to the documents that contain it, so a query reads a few lists instead of every row. Start with PostgreSQL full-text search (a `tsvector` column + a GIN index); move to a dedicated engine like Elasticsearch when you need fuzzy matching, facets at scale, or search load off the main database.

## The story

Candidates type "building apis" into the job board. The first version runs `WHERE description ILIKE '%building%'`.
It scans all 200,000 jobs on every keystroke, finds **zero** jobs (the text says "Build APIs"), and can't put the best match first.
Search is the job board's busiest feature, so it gets its own design.

## The picture

```mermaid
flowchart LR
  D1["job 5: Build APIs in Go and PostgreSQL"] --> TOK["tokenize + normalize<br/>(lowercase, stem, drop stop words)"]
  D2["job 7: Ship React and TypeScript UIs"] --> TOK
  TOK --> II["inverted index<br/>build → 5<br/>api → 5<br/>go → 5<br/>react → 7"]
  Q["query: building apis"] --> QN["normalize → build & api"]
  QN --> II
  II --> RES["job 5, ranked"]
```
*Documents and queries go through the same normalization, so "building apis" meets "Build APIs" at the stems `build` and `api`.*[^1]

## How it works

### 1. Why `LIKE` isn't search
PostgreSQL's docs list three gaps in `LIKE`/`ILIKE`/regex: no linguistic support (they miss derived words, the `satisfies`/`satisfy` problem), they "provide no ordering (ranking) of search results", and they "tend to be slow because there is no index support".[^1]

### 2. Postgres full-text search
A document becomes a `tsvector`, "a sorted array of normalized lexemes" (a **lexeme** is a normalized word, like the stem `build`). A query becomes a `tsquery`, and `@@` checks a match.[^1]
GIN indexes "are the preferred text search index type. As inverted indexes, they contain an index entry for each word (lexeme)".[^2]

**In the job board** (`packages/db/migrations/0010_jobs_search.sql`)
```sql
ALTER TABLE jobs ADD COLUMN search tsvector
  GENERATED ALWAYS AS (                                  -- kept in sync by Postgres on every write
    setweight(to_tsvector('english', title), 'A') ||     -- title matches rank higher…
    setweight(to_tsvector('english', description), 'B')  -- …than description matches
  ) STORED;
CREATE INDEX jobs_search_idx ON jobs USING GIN (search); -- the inverted index
```

**The query** (`packages/db/src/queries/search-jobs.sql`)
```sql
SELECT id, title, ts_rank(search, q) AS rank
FROM jobs, websearch_to_tsquery('english', $1) q   -- accepts what users type: words, "quotes", -minus
WHERE search @@ q AND status = 'open'
ORDER BY rank DESC, posted_at DESC
LIMIT 20;
```
`websearch_to_tsquery('english', 'building api')` becomes `'build' & 'api'`, which matched all 40,000 "Build APIs…" jobs in the test data, where `ILIKE '%building%'` matched none. The plan used `Bitmap Index Scan on jobs_search_idx`.

### 3. When to move to a search engine
Elasticsearch splits each index into **shards** spread over nodes, and uses **replica** shards for throughput and fault tolerance.[^3] New documents become searchable on a **refresh interval**, "how often new data becomes searchable".[^3] In other words, search is eventually consistent ([[System Design Consistency and CAP]]).

| Stay on Postgres FTS when | Move to a search engine when |
|---|---|
| ~1 GB of jobs (ours, see [[System Design Requirements and Estimates]]) | the index is large or search QPS would crowd the main DB |
| keyword + filters + simple ranking | typo tolerance, synonyms, facets/aggregations, "more like this" |
| one source of truth, no sync to build | you can run and sync a second system |

> [!ai] Added context, not from a source
> Fuzzy and similarity search are possible in Postgres too, with extensions such as `pg_trgm` (trigram similarity) and `pgvector` (embeddings; the job board's `Job.embedding` field for "similar jobs"). These weren't part of the fetched pages, so treat them as pointers.

### 4. Keeping a separate index in sync
A separate engine is a copy, so it needs a sync path. Use the outbox from [[System Design Queues and Events]]:
1. The API saves the job and an outbox event `job.updated` in one transaction.
2. A worker reads the event and upserts the document into the search index (idempotent by job ID).
3. A nightly job reindexes everything to repair drift.

This is Fowler's **event-carried state transfer** if the event carries the full job, or **CQRS** in general: write model in Postgres, read model in the search engine.[^4]

## Gotchas

> [!warning] Stemming won't connect "postgres" and "PostgreSQL"
> In our test, `'postgres'` became the lexeme `postgr` but `'PostgreSQL'` stayed `postgresql`, so a search for "postgres" misses "PostgreSQL" jobs. Fix with a synonym dictionary or by indexing known aliases.

> [!warning] Shard count is fixed at creation in Elasticsearch
> `index.number_of_shards` "Cannot be changed after you create the index", while replicas "can be changed at any time".[^3] Plan the shard count from the data size estimate.

## Check yourself

> [!question]- What is an inverted index?
> A map from each normalized word to the list of documents containing it. A query looks up a few words instead of scanning every document.

> [!question]- Why did `ILIKE '%building%'` return nothing for "Build APIs"?
> `ILIKE` matches characters, not words. There's no stemming, so "building" never matches "Build".

> [!question]- A job edit doesn't show up in search for a few seconds. Bug?
> Not necessarily: a separate search index is eventually consistent (refresh interval, async sync). Decide on a freshness SLO and measure it.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0)
> Ran on 200,000 generated jobs: `ILIKE '%postgres%'` planned a `Seq Scan`; after the GIN index, the `@@` query planned a `Bitmap Index Scan on jobs_search_idx`. `to_tsvector('english', 'Analyse hiring data with pandas')` gave `'analys':1 'data':3 'hire':2 'panda':5`. The `building api` counts (0 vs 40,000) and the `postgr`/`postgresql` lexemes are real output. Elasticsearch wasn't run.

## Related

[[_PostgreSQL|PostgreSQL]] · [[_SQL|SQL]] · [[System Design Databases and Sharding]] · [[System Design Queues and Events]] · [[_Elasticsearch|Elasticsearch]] · OpenSearch (*no topic yet*) · [[_AI SDK|AI SDK]] (embeddings)

[^1]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs 12.1 (Full Text Search: Introduction)
[^2]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs 12.9 (Preferred Index Types for Text Search)
[^3]: [[src 2026-11-29 system-design docs]]: Elasticsearch, "Index basics" (shards, replicas, settings)
[^4]: [[src 2026-11-29 system-design docs]]: Fowler, "What do you mean by Event-Driven?" and "CQRS"

> [!lesson-nav] System Design · 11 of 13
> [[System Design Observability|← Previous]] · [[_System Design|Topic map]] · [[System Design Interview Playbook|Next → Interview Playbook]]
