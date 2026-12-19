---
type: map
status: draft
sources: ["[[src 2026-12-01 elasticsearch docs]]"]
created: 2026-12-01
updated: 2026-12-01
verified:
review_after: 2027-06-01
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
aliases: [Elasticsearch, Elasticsearch map, ES]
tags: [elasticsearch, search]
---

# Elasticsearch

> [!abstract] What this topic is
> Elasticsearch from first document to production: indices, shards and the inverted index, mappings and analyzers, Query DSL and relevance, facets, ES|QL, vector and hybrid search, zero-downtime reindexing, and keeping it in sync with Postgres (Elasticsearch 9.5.7, `@elastic/elasticsearch` 9.5.1, as of 2026-12).
> By the end you can design an index for a real search page, write and tune the queries behind it, call it from a typed Node API, and run it next to Postgres without losing writes.

## The running example

**The job board's search moves to Elasticsearch.** [[System Design Search]] gave the [[_Job Board|Job Board]] Postgres full-text search. Now candidates want typo tolerance, "postgres" finding "PostgreSQL", facet counts and "similar jobs", so Ada adds Elasticsearch as a **read model next to Postgres**: the index `jobs-v1` behind the alias `jobs`, one document per job, code in `apps/api/src/search/`.
Every note uses the same 12 seed jobs, so scores and counts line up from note to note. All of it was run on a real Elasticsearch 9.5.7 node.

## The journey

```mermaid
flowchart LR
  subgraph basics["Foundations"]
    A["Elasticsearch Overview"] --> B["Elasticsearch Local Setup"] --> C["Elasticsearch Documents and Indexing"]
    C --> D["Elasticsearch Mappings"] --> E["Elasticsearch Text Analysis"]
  end
  subgraph search["Searching"]
    F["Elasticsearch Query DSL"] --> G["Elasticsearch Relevance Tuning"] --> H["Elasticsearch Pagination Sorting and Highlighting"]
    H --> I["Elasticsearch Aggregations"] --> J["Elasticsearch Node.js Client"] --> K["Elasticsearch ESQL"]
  end
  subgraph prod["Beyond keywords and into production"]
    L["Elasticsearch Vector and Hybrid Search"] --> M["Elasticsearch Aliases and Reindexing"]
    M --> N["Elasticsearch Syncing from PostgreSQL"] --> O["Elasticsearch Shards Replicas and Scaling"]
  end
  E --> F
  K --> L
  class A,B,C,D,E,F,G,H,I,J,K,L,M,N,O internal-link
```
*Click a box to open that note. The foundations come first: every query later depends on how the mapping and analyzers turned text into terms.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[Elasticsearch Overview]] | documents, indices, shards, nodes, the inverted index, near real-time refresh, when to pick it over Postgres FTS, licensing | the target design: Postgres writes, Elasticsearch reads |
| 2 | [[Elasticsearch Local Setup]] | start-local, Docker, archive; security on by default; Console and curl; health colors; API keys | a local cluster and `client.ts` |
| 3 | [[Elasticsearch Documents and Indexing]] | index/create/get/update/delete, `_bulk`, the `refresh` parameter, optimistic concurrency, the bulk helper | the 12 seed jobs loaded |
| 4 | [[Elasticsearch Mappings]] | dynamic vs explicit, `dynamic: strict`, `text` vs `keyword`, multi-fields, what can't change | the `jobs-v1` mapping, field by field |
| 5 | [[Elasticsearch Text Analysis]] | analyzers, tokenizers, filters, `_analyze`, stemming, search-time synonyms | "postgres" finds "PostgreSQL" |
| 6 | [[Elasticsearch Query DSL]] | query vs filter context, `match`, `multi_match`, `bool`, term-level queries, BM25 and `_explain` | the search box query |
| 7 | [[Elasticsearch Relevance Tuning]] | field boosts, fuzziness, `minimum_should_match`, `function_score` recency, `_rank_eval` | typo tolerance and fresher jobs first |
| 8 | [[Elasticsearch Pagination Sorting and Highlighting]] | `from`/`size` and the 10,000 limit, `search_after` + PIT, sorting, `track_total_hits`, highlighting | pages, "load more" and bold matches |
| 9 | [[Elasticsearch Aggregations]] | buckets and metrics, `terms`, `range`, `date_histogram`, percentiles, `post_filter` | facets that don't erase each other |
| 10 | [[Elasticsearch Node.js Client]] | the typed client, a query builder, a Hono route, errors and timeouts | `GET /search/jobs` |
| 11 | [[Elasticsearch ESQL]] | piped queries, `STATS … BY`, `MATCH`, when ES\|QL beats Query DSL | admin salary stats |
| 12 | [[Elasticsearch Vector and Hybrid Search]] | `dense_vector` + kNN, filtered kNN, `semantic_text`, RRF and linear retrievers, which license needs what | "similar jobs" and meaning-based search |
| 13 | [[Elasticsearch Aliases and Reindexing]] | aliases, why mapping changes force a reindex, `_reindex`, the atomic swap, rollback, templates | `jobs-v1` → `jobs-v2` with zero downtime |
| 14 | [[Elasticsearch Syncing from PostgreSQL]] | outbox + worker, idempotent upserts, external versioning, deletes, nightly repair, lag | a sync worker that can't go backwards |
| 15 | [[Elasticsearch Shards Replicas and Scaling]] | primaries vs replicas, yellow health, node roles, shard sizing, indexing and search speed, snapshots | a production checklist |

## Practice

*Coming next: a scenario and a capstone haven't been written yet.*

| Kind | Note | Trains |
|---|---|---|
| Scenario | *(coming next)* | |
| Capstone | *(coming next)* | the whole topic, in one project |

## Nerd corner

Nerd notes go deep into internals. They're written **only when the human asks** (the `nerd` skill).

| Note | The question it answers |
|---|---|
| — | none yet |

**Worth a nerd note someday** (plain text, not written): how Lucene segments, merges and the translog work · how BM25 is computed term by term · how HNSW graphs and int8/BBQ quantization trade recall for speed · how a search fans out to shards and merges (query then fetch).

## Licenses at a glance

Most of this topic runs on the free **basic** license. In testing on 9.5.7, the RRF and linear retrievers and `semantic_text` inference returned `403` on basic and worked on a trial; see [[Elasticsearch Vector and Hybrid Search]] for the details and Elastic's subscriptions page for the official tiers.

## Related topics

- [[_System Design|System Design]]: [[System Design Search]] (why a search engine, Postgres FTS first) · [[System Design Queues and Events]] (the outbox the sync worker reads) · [[System Design Consistency and CAP]]
- [[_SQL|SQL]] and Postgres are the source of truth · [[_Node Backend|Node Backend]] and [[_TypeScript|TypeScript]] for the API code · [[_Zod|Zod]] validates the search route's query string
- No topic yet: Kibana, OpenSearch, Hono, the `pg` driver, Docker

## Not covered yet

Data streams, ILM and time-series data (logs and metrics use cases) · ingest pipelines and processors · search templates and query rules · `semantic_text` with a dense model (E5) and reranking with a cross-encoder · learning to rank · cross-cluster search and replication · snapshots in practice · Elastic Cloud and Serverless specifics · security beyond API keys (roles, document- and field-level security) · OpenSearch differences · the Search UI library.

Source: [[src 2026-12-01 elasticsearch docs]]

> [!lesson-nav] Elasticsearch
> [[Caching Capstone - Jobs API Cache Layer|← Previous]] · [[index|All topics]] · [[Elasticsearch Overview|Next → Overview]]
