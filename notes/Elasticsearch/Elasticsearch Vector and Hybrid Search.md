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
aliases: [Elasticsearch vector search, Elasticsearch kNN, kNN search, Elasticsearch hybrid search, RRF, Reciprocal rank fusion, Linear retriever, dense_vector, semantic_text, Elasticsearch similar jobs, Elasticsearch embeddings]
tags: [elasticsearch, search, vector, knn, hybrid, rrf, semantic-search]
---

# Elasticsearch Vector and Hybrid Search

> [!abstract] In one breath
> A **vector** is a list of numbers (an *embedding*) that places a document in a space where similar meanings sit close together. Store them in a `dense_vector` field, find the nearest ones with **kNN** search, and fuse that with ordinary keyword search (**hybrid**) using the **RRF** or **linear** retriever. kNN itself runs on the free basic license; **RRF, the linear retriever and `semantic_text` indexing need a paid license** (observed on 9.5.7). (as of 2026-12, ES 9.5)

## The story

Sam is building the job page and wants a **"Similar jobs"** panel under every posting. Keywords don't help: the best neighbour of "Senior Backend Engineer (Go)" is "Backend Developer (Node.js)", and they share almost no words.
Candidates also type things like "people management" and find nothing, because no job says exactly that, though "Engineering Manager, Data Platform" is what they mean.
Ada's plan: give every job an embedding for "similar jobs", and add *meaning-based* search on top of the keyword search from [[Elasticsearch Query DSL]], then blend the two lists.

## The picture

```mermaid
flowchart LR
  Q["query: postgres api<br/>+ query vector"] --> L["standard retriever<br/>BM25 on title and description"]
  Q --> V["knn retriever<br/>nearest embeddings"]
  L -->|"ranked list 1"| F["rrf retriever<br/>score = sum of 1 / (60 + rank)"]
  V -->|"ranked list 2"| F
  F --> R["one fused top 5"]
```
*Hybrid search runs two independent searches and merges only their **ranks**. A document that is near the top of both lists wins.*[^1]

## How it works

### 1. Dense vectors: a document as a point
A `dense_vector` field stores a fixed-length array of floats. Content with similar meaning is mapped to nearby points, which is what makes "find similar" possible.[^2]
In the job board the field is `embedding`, a **toy 4-dimension vector** so the numbers stay readable. Real models produce 384 to 1024+ dimensions; a `dense_vector` can't exceed 4096.[^3]

```json
"embedding": { "type": "dense_vector", "dims": 4, "similarity": "cosine" }
```

`similarity: cosine` ranks by angle; the `_score` is `(1 + cosine(query, vector)) / 2`, so it is always positive and 1.0 means "same direction".[^3] Search results confirm it: a job compared with itself scores `1.0`.

> [!ai] Added context, not from a source
> The vectors in `jobs.bulk.ndjson` were written by hand to make clusters (backend jobs near each other, `job_102` and `job_112` the React cluster). They carry no real meaning; a real pipeline computes them with an embedding model. Where Ada's pipeline does that is the sync worker, see [[Elasticsearch Syncing from PostgreSQL]].

### 2. kNN search: `k`, `num_candidates` and three ways to ask #level/mid
**kNN** (k-nearest neighbours) returns the `k` stored vectors closest to a *query vector*. Approximate kNN (the default; it uses an HNSW graph) trades a little recall for speed.[^4]

| Way to ask | Use it for |
|---|---|
| top-level `knn` option | standalone kNN, or one request that adds scores of a `query` and a `knn` |
| `knn` **query** | inside a `bool` with other queries; also works on `semantic_text` |
| `knn` **retriever** | inside a retriever pipeline (RRF, linear) |

**Pattern:**
```http
POST /jobs/_search
{
  "knn": {
    "field": "embedding",
    "query_vector": [0.9, 0.1, 0.2, 0.1],  // must have the same dims, from the same model as the documents
    "k": 3,                                // how many neighbours to return
    "num_candidates": 10                   // how many to examine PER SHARD before keeping the best k
  }
}
```
`k` and `num_candidates` are **per shard**: Elasticsearch takes `k` from each shard and merges them into the global top `k`; a larger `num_candidates` usually improves accuracy.[^5]

**In the job board** (real output, `k: 3`): `job_101` 1.0, `job_107` 0.9971, `job_110` 0.9914, in that order.

Two errors worth recognising (both reproduced): `k: 10, num_candidates: 5` fails with `[num_candidates] cannot be less than [k]`, and a 2-number query vector fails with `The query vector has a different number of dimensions [2] than the document vectors [4]`.

> [!tip] ES 9.5 made `num_candidates` optional
> The retriever docs say it is "optional ... in earlier versions this parameter is required" and defaults to `Math.min(1.5 * k, 10_000)` (9.5+).[^6] On 9.5.7 a request with only `k: 2` worked.

### 3. Filters: pre-filter inside, never beside #level/mid
"Only open jobs" must be applied **during** the kNN search, so you still get `k` results. A `filter` *inside* the `knn` clause does that; a `filter` placed next to it in a `bool` runs *after* the vector search and can leave you with fewer than `k` hits.[^7]

```http
POST /jobs/_search
{
  "knn": {
    "field": "embedding", "query_vector": [0.2, 0.4, 0.0, 0.5], "k": 3, "num_candidates": 10,
    "filter": { "term": { "status": "open" } }      // pre-filter: inside the knn clause
  }
}
```
Real results for that vector (`job_109` is closed):

| How the filter is applied | Hits returned |
|---|---|
| no filter | `job_109` (closed!), `job_106`, `job_104` |
| inside `knn` (pre-filter) | `job_106`, `job_104`, `job_102` (three open jobs) |
| `bool.filter` beside the `knn` query (post-filter) | `job_106`, `job_104` (**two**: the closed job took a slot, then got removed) |

### 4. "Similar jobs" with the `lookup` builder #level/mid
Instead of sending the vector from the client, tell Elasticsearch to read it from the stored job. This `lookup` query vector builder is the "more like this" pattern, `ga 9.4`.[^8] The looked-up job is its own nearest neighbour, so exclude it.

> [!example]- `apps/api/src/search/similar-jobs.ts`: the Similar jobs panel
> ```ts
> import { client, JOBS_ALIAS } from "./client.js";
>
> export interface JobHit { id: string; title: string; score: number }
>
> // "Similar jobs": use the stored vector of one job as the query vector (lookup builder, ES 9.4+).
> export async function similarJobs(jobId: string, size = 3): Promise<JobHit[]> {
>   const res = await client.search<{ title: string }>({
>     index: JOBS_ALIAS,                  // always the alias, never jobs-v1
>     size,
>     _source: ["title"],
>     knn: {
>       field: "embedding",
>       k: size,
>       num_candidates: 50,               // per shard; must be >= k
>       query_vector_builder: {
>         lookup: { index: JOBS_ALIAS, id: jobId, path: "embedding" },
>       },
>       filter: {
>         bool: {
>           filter: [{ term: { status: "open" } }],    // pre-filter: only open jobs compete
>           must_not: [{ ids: { values: [jobId] } }],  // the job is its own nearest neighbour
>         },
>       },
>     },
>   });
>   return res.hits.hits.map((h) => ({ id: h._id as string, title: h._source?.title ?? "", score: h._score ?? 0 }));
> }
> ```

Real output for `similarJobs("job_101")`: `job_107` Backend Developer (Node.js) 0.9971, `job_110` Go Developer 0.9914, `job_105` Search Engineer (Elasticsearch) 0.9240.

### 5. Managed semantic search: `semantic_text` #level/mid
Computing embeddings yourself means running a model and keeping it consistent. **`semantic_text`** is the managed alternative: you map a field, and Elasticsearch calls an **inference endpoint** (a configured embedding model) at index time and again at query time, chunking long text for you.[^9]

**Pattern:**
```http
PUT /my-index
{ "mappings": { "properties": { "content": { "type": "semantic_text" } } } }  // default inference endpoint

POST /my-index/_search
{ "query": { "match": { "content": "backend services with databases" } } }    // plain match works on semantic_text
```
The docs recommend `semantic_text` as the starting point for most use cases, and say the default endpoint "varies by Elasticsearch version and deployment type" (so a later upgrade can pick a different model for new indices, and results across old and new indices then mix badly).[^9][^10]

**Dense or sparse?** A `dense_vector` (embedding models, like `.multilingual-e5-small`) compares meaning as points in space. A **sparse** vector (ELSER, the Elastic Learned Sparse Encoder) expands text into weighted *terms*, "enhanced keyword search with semantic expansion", and keeps results explainable.[^11]

**In the job board** (real run, ES 9.5.7 self-managed, `semantic_text` on the job description, default endpoint, ELSER ran locally):

| Query | BM25 `match` on description | `semantic_text` `match` |
|---|---|---|
| `people management` | no hits | `job_111` Engineering Manager, `job_106`, `job_109` |
| `machine learning recommendations` | no hits | `job_108` ML Engineer 6.32, `job_103` Data Engineer 5.05 |
| `automated testing` | no hits | `job_109` QA Automation Engineer 6.97 |

On this default setup the mapping reported `inference_id: .elser-2-elasticsearch`, a **sparse** model. Semantic results are not perfect: for "user interface developer" `job_101` (a Go backend job) ranked first, ahead of `job_112` and `job_102` (React). That is why you blend it with keyword search instead of replacing it.

### 6. Hybrid search: fuse two ranked lists #level/senior
BM25 scores (2.8) and cosine scores (0.99) live on different scales, so adding them is arbitrary. Two ways around it:

**Reciprocal rank fusion (RRF)** ignores scores and uses only ranks: `score += 1 / (rank_constant + rank)` for each list a document appears in. It "requires no tuning" and the lists do not have to be related.[^12] `rank_constant` defaults to 60, `rank_window_size` is how many results each child contributes, and at least two child retrievers are required.

```http
POST /jobs/_search
{
  "size": 5,
  "retriever": {
    "rrf": {
      "retrievers": [
        { "standard": { "query": { "multi_match": { "query": "postgres api", "fields": ["title^3", "description"] } } } },
        { "knn": { "field": "embedding", "query_vector": [0.9, 0.1, 0.2, 0.1], "k": 5, "num_candidates": 10 } }
      ],
      "rank_window_size": 20,
      "rank_constant": 60                       // the default; higher = lower-ranked docs matter more
    }
  }
}
```
Real ranks for this query, and the arithmetic (`rank_constant` 60):

| Job | BM25 rank | kNN rank | RRF score = Σ 1 / (60 + rank) | Returned |
|---|---|---|---|---|
| `job_101` | 2 | 1 | 1/62 + 1/61 = 0.03252 | 0.0325 |
| `job_107` | 1 | 2 | 1/61 + 1/62 = 0.03252 | 0.0325 |
| `job_110` | 3 | 3 | 2/63 = 0.03175 | 0.0317 |
| `job_104` | 4 | 5 | 1/64 + 1/65 = 0.03101 | 0.031 |
| `job_105` | none | 4 | 1/64 = 0.01563 | 0.0156 |

**Linear retriever** keeps the scores but **normalizes** them first (`minmax`, `l2_norm` or `none`) and then takes a weighted sum, `Σ weight × normalized score`. Use it when you want to say "vectors matter 3 times more than keywords".[^13] RRF also accepts per-retriever `weight` from 9.2: with weights 1 (BM25) and 3 (kNN) the same query returned `job_101` 0.0653 > `job_107` 0.0648 > `job_110` 0.0635, so the tie broke towards the vector list.[^14]

> [!example]- `apps/api/src/search/hybrid-search.ts`: RRF with a basic-license fallback
> ```ts
> import { errors } from "@elastic/elasticsearch";
> import type { estypes } from "@elastic/elasticsearch";
> import { client, JOBS_ALIAS } from "./client.js";
> import type { JobHit } from "./similar-jobs.js";
>
> const textQuery = (text: string): estypes.QueryDslQueryContainer => ({
>   multi_match: { query: text, fields: ["title^3", "description"] },
> });
>
> // Hybrid search: BM25 + kNN, fused with RRF (needs a paid license).
> // Falls back to "query + knn in one request" (scores are summed) on the basic license.
> export async function hybridSearch(text: string, queryVector: number[], size = 5) {
>   const knn = { field: "embedding", query_vector: queryVector, k: 10, num_candidates: 50 };
>   try {
>     const res = await client.search<{ title: string }>({
>       index: JOBS_ALIAS, size, _source: ["title"],
>       retriever: { rrf: {
>         retrievers: [{ standard: { query: textQuery(text) } }, { knn }],
>         rank_window_size: 20,
>         rank_constant: 60,               // the default
>       } },
>     });
>     return { mode: "rrf" as const, hits: toHits(res.hits.hits) };
>   } catch (e) {
>     // basic license: 403 "current license is non-compliant for [Reciprocal Rank Fusion (RRF)]"
>     if (!(e instanceof errors.ResponseError) || e.statusCode !== 403) throw e;
>     const res = await client.search<{ title: string }>({
>       index: JOBS_ALIAS, size, _source: ["title"],
>       query: textQuery(text),
>       knn,                               // top-level knn: scores of query and knn are added together
>     });
>     return { mode: "summed" as const, hits: toHits(res.hits.hits) };
>   }
> }
>
> function toHits(hits: estypes.SearchHit<{ title: string }>[]): JobHit[] {
>   return hits.map((h) => ({ id: h._id as string, title: h._source?.title ?? "", score: h._score ?? 0 }));
> }
> ```

On the basic license the fallback ran and returned `job_107` 3.8357, `job_101` 3.5917, `job_110` 2.1584: BM25 score plus kNN score, so the larger BM25 scale dominates.

### 7. Which license does each piece need? #level/mid
The docs say `semantic_text` "can be added regardless of license state", but it "typically calls the Inference API, which requires an appropriate license"; without one, "indexing and reindexing ... fail".[^15] The pages on RRF and the linear retriever don't name a tier, so this table is what was **observed** on one self-managed 9.5.7 node (basic license, then a 30-day trial):

| Feature | Basic license | 30-day trial |
|---|---|---|
| `dense_vector` mapping, kNN (option, query, retriever), filters, `lookup` builder | works | works |
| top-level `query` + `knn` in one request (scores summed) | works | works |
| `rrf` retriever | `403 current license is non-compliant for [Reciprocal Rank Fusion (RRF)]` | works |
| `linear` retriever | `403 ... non-compliant for [linear retriever]` | works |
| `semantic_text` mapping created | works | works |
| `semantic_text` indexing and `match` on it | `403 ... non-compliant for [inference]` | works (ELSER bundled) |
| `bbq_disk` vector index type | docs: "requires an Enterprise subscription" on the Elastic Stack | not tested |

For which paid tier unlocks what, see the official subscription page (https://www.elastic.co/subscriptions); the fetched docs don't map each feature to a tier.[^15][^16]

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| the words in the query and the document differ ("people management" vs "Engineering Manager") | exact IDs, codes or filters decide the result (use `term` and filters) |
| "similar items" or recommendations (kNN on stored vectors) | you have no embedding model or budget to embed new documents consistently |
| keyword search misses too much and you want both (hybrid) | the team can't judge result quality: semantic misses look plausible |

## Gotchas

> [!warning] A filter beside `knn` is a post-filter
> `bool: { must: knn, filter: ... }` runs the filter after the vector search and can return fewer than `k` hits (we got 2 instead of 3). Put the `filter` inside the `knn` clause.

> [!warning] One model, one dimension, per field
> Query vectors "must have the same dimension and be created with the same model as the document vectors".[^4] Changing the embedding model means a new index and a reindex, see [[Elasticsearch Aliases and Reindexing]].

> [!warning] RRF doesn't support everything
> The `rrf` retriever "does not currently support" `scroll`, `sort` and `rescore`; using them throws.[^12] It also builds its own point in time, so don't pass one.

> [!warning] `rank_window_size` caps what fusion can see
> Each child contributes at most `rank_window_size` hits (default 10 for the retriever). A document ranked 11th in both lists never reaches the fusion. Raise it, at some cost in speed.[^12]

> [!ai] Added context, not from a source
> The RRF page lists `from` as supported. My reading (not tested) is that paging deep into a fused list needs a `rank_window_size` at least as large as `from + size`; the docs only require it to be `>= size`. For paging in general see [[Elasticsearch Pagination Sorting and Highlighting]].

## Check yourself

> [!question]- Why does RRF throw scores away, and what does it use instead?
> BM25 and vector similarity scores are on different scales, so adding them is arbitrary. RRF scores each document with `1 / (rank_constant + rank)` per list it appears in, so only the position matters.

> [!question]- You add `filter: { term: { status: "open" } }` next to a `knn` query inside a `bool` and get 2 hits instead of 3. Why?
> The filter ran after the kNN step. The nearest vector was a closed job, it took one of the `k` slots, and was then removed. Move the `filter` inside the `knn` clause so it pre-filters.

> [!question]- Production runs on the basic license. Which of "similar jobs", `semantic_text` search and RRF can you ship?
> "Similar jobs" (kNN) and the summed `query` + `knn` request work on basic. `semantic_text` indexing and the `rrf` / `linear` retrievers returned `403` on basic, so they need a paid license (or Elastic Cloud with the right tier).

## Related

[[_Elasticsearch|Elasticsearch]] · [[Elasticsearch Query DSL]] (the keyword half of hybrid) · [[Elasticsearch Relevance Tuning]] · [[Elasticsearch Text Analysis]] · [[Elasticsearch Mappings]] (`dense_vector`) · [[Elasticsearch Aliases and Reindexing]] · [[Elasticsearch Syncing from PostgreSQL]] · [[System Design Search]] (Postgres `pgvector` pointer) · [[_Job Board|Job Board]]

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7, `@elastic/elasticsearch` 9.5.1)
> **Ran** against the single-node cluster on the read-only alias `jobs` (12 seed jobs):
> - kNN: top-level option, `knn` query, `knn` retriever; `lookup` builder with `must_not ids`; `k > num_candidates` and wrong-dimension errors quoted above; omitted `num_candidates` accepted.
> - Pre- vs post-filter: 3 vs 2 hits as tabulated.
> - **Basic license:** `rrf` and `linear` retrievers returned 403 (`Reciprocal Rank Fusion (RRF)`, `linear retriever`); `semantic_text` mapping was created but indexing and searching returned 403 `[inference]`; `query` + `knn` in one request worked.
> - **30-day trial** (started once, then reverted with `POST /_license/start_basic`; a trial can't be started twice): RRF (scores above, checked by hand against the formula), RRF with weights 1:3, linear retriever with `minmax` (weights 1 and 2: `job_107` 2.9463, `job_101` 2.8677, `job_110` 1.9452), RRF with a `filter`, and `semantic_text` on a scratch index `c-jobs-sem` (deleted): default endpoint `.elser-2-elasticsearch`, 12 jobs bulk-indexed with no errors, queries tabulated above.
> - TypeScript: `similar-jobs.ts` and `hybrid-search.ts` type-check (`tsc --noEmit`) and run; `similarJobs("job_101")` and the 403 fallback path ran for real. **The RRF branch of `hybridSearch` was type-checked only**, because the trial was already used up when the TS was written; the identical JSON body ran under the trial.
>
> **Not run:** dense `semantic_text` endpoints (E5, EIS), text-embedding query vector builder (no model deployed; the call returns `404 [x] is not an inference service model`), `bbq_disk`, GPU indexing, multi-shard or multi-node behaviour, relevance quality of real embeddings (the vectors are a 4-number toy).

[^1]: [[src 2026-12-01 elasticsearch docs]]: es reference `rest-apis/reciprocal-rank-fusion.md`, `rest-apis/retrievers/rrf-retriever.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/vector/dense-vector.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: es reference `mapping-reference/dense-vector.md` (`dims`, `similarity`, cosine score formula)
[^4]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/vector/knn.md`, `vector/knn/approximate-knn.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: es reference `query-languages/query-dsl/query-dsl-knn-query.md` (`k`, `num_candidates`)
[^6]: [[src 2026-12-01 elasticsearch docs]]: es reference `rest-apis/retrievers/knn-retriever.md`
[^7]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/vector/knn/filtered-knn-search.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/vector/knn.md` (the `lookup` query vector builder)
[^9]: [[src 2026-12-01 elasticsearch docs]]: es reference `mapping-reference/semantic-text.md`; docs-content `solutions/search/semantic-search/semantic-search-semantic-text.md`
[^10]: [[src 2026-12-01 elasticsearch docs]]: es reference `mapping-reference/semantic-text.md` (warning about mixing embedding models across indices)
[^11]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/vector/sparse-vector.md`
[^12]: [[src 2026-12-01 elasticsearch docs]]: es reference `rest-apis/reciprocal-rank-fusion.md`
[^13]: [[src 2026-12-01 elasticsearch docs]]: es reference `rest-apis/retrievers/linear-retriever.md`
[^14]: [[src 2026-12-01 elasticsearch docs]]: es reference `rest-apis/retrievers/rrf-retriever.md` (`weight`, `ga 9.2`)
[^15]: [[src 2026-12-01 elasticsearch docs]]: es reference `mapping-reference/semantic-text.md` (license warning)
[^16]: [[src 2026-12-01 elasticsearch docs]]: docs-content `solutions/search/vector/knn/optimize-performance-accuracy.md` (`bbq_disk` and Enterprise)

> [!lesson-nav] Elasticsearch · 12 of 15
> [[Elasticsearch ESQL|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Aliases and Reindexing|Next → Aliases and Reindexing]]
