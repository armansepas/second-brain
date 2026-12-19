---
type: concept
status: draft
sources: ["[[src 2026-12-01 elasticsearch docs]]"]
created: 2026-12-01
updated: 2026-12-01
verified:
review_after: 2027-06-01
generated_by: "claude-sonnet-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [Elasticsearch Intro, What is Elasticsearch, Elasticsearch basics, inverted index, shards and nodes, ES overview]
tags: [elasticsearch, search, overview, lucene]
---

# Elasticsearch Overview

> [!abstract] In one breath
> Elasticsearch is a distributed search engine built on Apache Lucene: you store JSON **documents** in **indices**, each index is split into **shards** spread over the **nodes** of a **cluster**, and every text field gets an **inverted index** (word → documents) so full-text search stays fast. New data becomes searchable after a **refresh**, about a second later, which is why it is "near real-time" and not instant. (as of 2026-12, ES 9.5)

## The story

The job board's search runs on Postgres full-text search ([[System Design Search]]), and it works: "building apis" finds "Build APIs".
Then search becomes the busiest feature. Candidates mistype ("pyhton"), type "postgres" and expect "PostgreSQL" jobs, want counts per seniority next to the results, and ask for "similar jobs".
Ada (backend, owns search) decides to add Elasticsearch **next to** Postgres as a **read model**: Postgres stays the source of truth, a worker copies jobs into Elasticsearch, and the search page reads from there.

## The picture

```mermaid
flowchart LR
  Web["apps/web (Next.js)"] -->|"GET /search/jobs?q="| API["apps/api (Hono)"]
  API -->|"search the alias jobs"| ES[("Elasticsearch<br/>index jobs-v1")]
  API -->|"writes (source of truth)"| PG[("PostgreSQL<br/>jobs table")]
  PG -->|"sync worker copies changes"| ES
```
*The target design for this topic: reads for search go to Elasticsearch, every write still lands in Postgres first. The sync worker is built in [[Elasticsearch Syncing from PostgreSQL]]; the reasoning is in [[System Design Search]].*

```mermaid
flowchart TB
  subgraph cluster["Cluster"]
    subgraph n1["Node 1"]
      P0["Shard 0 (primary)<br/>a Lucene index of segments"]
    end
    subgraph n2["Node 2"]
      R0["Shard 0 (replica)<br/>a copy of the primary"]
    end
  end
  IDX["Index jobs-v1<br/>(documents + mappings + settings)"] --> P0
  P0 -. "copies every write" .-> R0
```
*An index is divided into shards, shards are spread over nodes, and replicas are copies on other nodes. Each shard is "a self-contained Apache Lucene index".*[^3] *Our local cluster has only Node 1, so the replica has nowhere to go (see Gotchas).*

## How it works

### 1. What Elasticsearch is

The docs call it "a data store and vector database that provides near real-time search and analytics for all types of data". It runs as "a cluster of one or more servers, called nodes", you talk to it through REST APIs, and "nearly every aspect of Elasticsearch can be configured and managed programmatically".[^1]
Underneath is Lucene, "the Java libraries on which Elasticsearch is based", which provides the per-segment search.[^4]

### 2. Documents, indices, shards, nodes, cluster

| Word | What it is | In the job board |
|---|---|---|
| **Document** | A JSON object with fields and a unique `_id`; "the original document body" is kept as `_source`[^3] | one job, `_id` = `job_101` |
| **Index** | "The fundamental unit of storage"; you add documents to a specific index and search one or more indices[^3] | `jobs-v1` (reached through the alias `jobs`) |
| **Shard** | A slice of an index; "a self-contained Apache Lucene index"[^3] | `jobs-v1` has 1 primary shard |
| **Primary / replica** | Every document belongs to exactly one primary; replicas are copies that give redundancy and serve reads[^3] | 1 replica (unplaced on a 1-node cluster) |
| **Node** | One running Elasticsearch instance; "if you are running a single node of Elasticsearch, then you have a cluster of one node"[^9] | `sb-es-1` |
| **Cluster** | The connected nodes | `sb-es` |

Two numbers matter early: `number_of_shards` "cannot be changed after you create the index", while `number_of_replicas` "can be changed at any time".[^3] Pick shards with care (see [[Elasticsearch Shards Replicas and Scaling]]).

### 3. The inverted index: why search is fast

**Pattern:** after analysis, "Elasticsearch builds an inverted index from the resulting tokens", made of a **dictionary** ("a sorted list of all unique terms") and a **posting list** per term ("a list of document IDs where the term appears, along with optional metadata like term frequency and position").[^2]

**In the job board:** the real dictionary and postings for the `description` field, read back from the seed jobs (words already lowercased and stemmed, see [[Elasticsearch Text Analysis]]):

| Term | Posting list (job ids) | doc_freq |
|---|---|---|
| `api` | job_101, job_107 | 2 |
| `build` | job_101, job_103, job_104, job_107, job_111, job_112 | 6 |
| `go` | job_101 | 1 |
| `postgresql` | job_101, job_104, job_107, job_111 | 4 |
| `react` | job_102, job_112 | 2 |

A query for `api` reads one list and is done; it never opens the other ten jobs. A `LIKE '%api%'` filter has no such list and must look at every row.

### 4. Near real-time: write now, search a moment later

Indexing puts a document in an in-memory buffer. A **refresh** "writes and opens a new segment", which makes everything since the last refresh searchable. By default Elasticsearch refreshes "every second, but only on indices that have received one search request or more in the last 30 seconds".[^4]

```mermaid
flowchart LR
  W["index request"] --> B["in-memory buffer"]
  B -->|"refresh (about every 1s)"| S["new segment in the filesystem cache<br/>(searchable)"]
  S -->|"flush / commit, later"| D["segment on disk"]
```
*A refresh is cheap because the new segment goes to the filesystem cache first; the expensive write to disk comes later.*[^4]

**In the job board** (real output, on a scratch index `refresh-demo`; documents 1 and 2 were already searchable):
```http
PUT /refresh-demo/_settings
{ "index.refresh_interval": "30s" }   // slow refresh, so the gap is visible

PUT /refresh-demo/_doc/3
{ "title": "third" }

GET /refresh-demo/_search     // match_all: total hits = 2, document 3 is not visible yet
GET /refresh-demo/_doc/3      // "found": true  (get-by-id sees it at once)
POST /refresh-demo/_refresh   // force a refresh
GET /refresh-demo/_search     // total hits = 3
```
`GET /index/_doc/id` returned the new document immediately while `_search` did not (observed on 9.5.7; the near-real-time page only describes search). This is why the search page may lag the database by a second or so.[^4]

> [!tip] Plan for the lag
> This is [[System Design Consistency and CAP|eventual consistency]] on the read side. In [[Elasticsearch Documents and Indexing]] you learn the `refresh` parameter (`wait_for`) for the rare request that must read its own write.

### 5. Relevance: a score, not a yes/no #level/mid

Full-text results are ranked: "the relevance score of each document is represented by a positive floating-point number called the `_score`", computed by default with Okapi BM25 from "term frequency, document frequency, and document length".[^2]

Real output for `match` on `title: "backend engineer"` over the seed jobs: 8 hits, `max_score` 1.9602911, top hit `job_101` ("Senior Backend Engineer (Go)"), second `job_107` at 1.6670909. Scoring is the topic of [[Elasticsearch Query DSL]] and [[Elasticsearch Relevance Tuning]].

### 6. Search approaches: start with full-text

| Approach | One-liner from the docs | Our note |
|---|---|---|
| **Full-text** | "Traditional lexical search with analyzers and relevance tuning" | [[Elasticsearch Query DSL]] |
| **Vector** | "Similarity search using vector embeddings stored in vector fields" | [[Elasticsearch Vector and Hybrid Search]] |
| **Semantic** | "Search based on meaning and intent, not just keywords" | [[Elasticsearch Vector and Hybrid Search]] |
| **Hybrid** | "Combines full-text and vector search in one request" | [[Elasticsearch Vector and Hybrid Search]] |

The docs' advice: "start with full-text search and gradually incorporate more complex or resource-intensive approaches over time".[^6] The job board does exactly that.

### 7. Elasticsearch or Postgres full-text search? #level/mid

| Stay on Postgres FTS when | Add Elasticsearch when |
|---|---|
| keyword search plus filters and simple ranking is enough | you need typo tolerance, synonyms, facets or "more like this"[^pg] |
| the data is small and one database is simpler to run | the index is large or search traffic would crowd the main database[^pg] |
| you do not want a second system to run and keep in sync | you can run a second system and keep it in sync (outbox + worker)[^pg] |

> [!ai] Added context, not from a source
> The cost of adding Elasticsearch is a second system: its own cluster to operate, a sync path that can lag or break, and a second language for queries. Decide with numbers (query load, feature needs), not fashion. The job board crosses the line because candidates ask for features Postgres FTS makes awkward (typos, synonyms, facets, similar jobs), not because of size alone.

### 8. Where it runs, and what it costs #level/mid

| Option | What it is (docs wording) |
|---|---|
| **Local development** | "Elasticsearch and Kibana in Docker for local development and testing" |
| **Elastic Cloud Hosted** | "a dedicated cluster on your choice of cloud provider (AWS, GCP, or Azure)" with control over "nodes, hardware, and versions" |
| **Elastic Cloud Serverless** | "fully managed SaaS", infrastructure abstracted, "usage-based pricing" |
| **Self-managed** | install and operate it "on your own hardware, whether on-premises or in your private cloud" |
| **ECE / ECK** | Elastic Cloud Enterprise, and the Kubernetes operator |

*(from the deployment options page)*[^7]

**Licensing.** "Your Elastic license or subscription determines which features are available". For self-managed Elasticsearch "licenses are controlled at the cluster level", and the default is `xpack.license.self_generated.type: basic`; `trial` unlocks "all the features of a x-pack for 30 days", after which you can "downgrade the cluster to a basic license".[^8] The install pages say the same thing: "This package contains both free and subscription features. Start a 30-day trial to try out all of the features."[^8]

Some features are marked as paid in the docs, for example synthetic `_source` ("This feature requires a subscription") and the `pattern_text` field.[^8b] This topic marks every feature that needs more than the basic license where it appears (hybrid search is in [[Elasticsearch Vector and Hybrid Search]]). The full comparison is on Elastic's subscriptions page.[^8]

## Gotchas

> [!warning] Yellow on a single node is normal, not broken
> Our `jobs-v1` has 1 primary and 1 replica, but a replica is never placed on the same node as its primary. Real output: `GET /_cluster/allocation/explain` for the replica says `can_allocate: no` with decider `same_shard` ("a copy of this shard is already allocated to this node"), and `GET /_cluster/health` returns `"status": "yellow"` with `"unassigned_shards"` > 0. The docs say an unassigned copy "returns a yellow or red cluster health status".[^9b] Setting `number_of_replicas` to 0 on a throwaway index turned its health to `green` in our test. Do not do that in production, where the replica is your redundancy.

> [!warning] Search is behind writes by up to the refresh interval
> A document you just indexed can be missing from the next `_search`, as the output in section 4 shows. Never use search to check "did my write land": use get-by-id, or the `refresh` parameter.[^4]

> [!warning] You cannot change the shard count later
> `index.number_of_shards` "cannot be changed after you create the index". Our real attempt returned `400`: "The setting(s) `[[index.number_of_shards]]` cannot be modified on an index once it is created. You will need to create a new index with the desired setting(s) and reindex your data." That is the reason this topic has [[Elasticsearch Aliases and Reindexing]].

## Check yourself

> [!question]- Why can a search for "api" skip 10 of the 12 jobs?
> The inverted index maps the term `api` to a posting list (`job_101`, `job_107`), so the engine reads that list instead of scanning documents.

> [!question]- You index a job and `_search` doesn't return it, but `GET /jobs/_doc/<id>` does. Is something broken?
> No. Search sees data only after a refresh (default every 1s on indices that are being searched); get-by-id is not delayed. Wait, use `refresh=wait_for`, or accept the lag.

> [!question]- Your single-node cluster is yellow. What do you do?
> Nothing urgent: the replica can't live on the primary's node. Add a node, or set replicas to 0 only on a dev index.

## Related

[[_Elasticsearch|Elasticsearch]] · next: [[Elasticsearch Local Setup]] · [[System Design Search]] · [[System Design Consistency and CAP]] · [[System Design Databases and Sharding]] · [[_Job Board|Job Board]] · [[_SQL|SQL]] · Kibana, OpenSearch (*no topic yet*)

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7)
> Run against a real single-node cluster (`GET /` reports `9.5.7`, Lucene `10.5.2`, cluster `sb-es`, node `sb-es-1`). `GET /_cat/shards/jobs-v1` showed the primary `STARTED` and the replica `UNASSIGNED`; `GET /_cluster/health` returned `yellow` with 2 unassigned shards; `GET /_cluster/allocation/explain` gave `can_allocate: no`, decider `same_shard`. The posting lists in section 3 come from `match` queries with `analyzer: job_text` and `_termvectors` (`doc_freq` 2, 6, 1 for `api`, `build`, `go`). The near-real-time output (2 hits, then 3 after `_refresh`) comes from a throwaway index (run as `a-nrt`, shown as `refresh-demo`) whose `refresh_interval` was set to `30s` after documents 1 and 2 were visible; it was deleted afterwards. The 1-second default timing was seen on `a-jobs-v1`: a document indexed without `refresh` was missing from an immediate `_search` and present about 1.5s later. `_search` on `title: "backend engineer"` gave 8 hits, `max_score` 1.9602911. Setting `number_of_shards` on an existing index returned the 400 quoted above; `number_of_replicas: 0` turned `a-jobs-v1` green. When these checks ran the cluster's `GET /_license` reported `type: trial` (30 days), because another writer started a trial for paid-feature tests; the cluster was set up on the basic license. Not run: Elastic Cloud, Serverless, ECE, ECK, a multi-node cluster.

[^1]: [[src 2026-12-01 elasticsearch docs]]: docs-content `get-started/the-stack.md` (Elasticsearch section)
[^2]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/full-text/how-full-text-works.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/index-basics.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/near-real-time-search.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/search-approaches.md`
[^7]: [[src 2026-12-01 elasticsearch docs]]: docs-content `get-started/deployment-options.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/license.md`; reference `elasticsearch/configuration-reference/license-settings.md`; docs-content `deploy-manage/deploy/self-managed/_snippets/trial.md`
[^8b]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/mapping-source-field.md` and `pattern-text.md`
[^9]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/distributed-architecture/clusters-nodes-shards/node-roles.md`
[^9b]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/distributed-architecture/shard-allocation-relocation-recovery.md`
[^pg]: [[System Design Search]] (the vault's Postgres-vs-engine table, itself from the Elasticsearch "Index basics" page and the PostgreSQL docs)

> [!lesson-nav] Elasticsearch · 1 of 15
> [[_Elasticsearch|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Local Setup|Next → Local Setup]]
