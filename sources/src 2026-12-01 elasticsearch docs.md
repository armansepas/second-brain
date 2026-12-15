---
type: source
status: draft
sources: []
created: 2026-12-01
updated: 2026-12-01
verified:
review_after: 2027-06-01
generated_by: "claude-opus-5-5 · unknown · Claude Code (T3 Code)"
aliases: [Elasticsearch docs, Elastic docs, elasticsearch-js docs]
tags: [elasticsearch, search]
---

# Elasticsearch docs

## Origin

- **What:** the official Elasticsearch reference, Elastic's guides (docs-content), and the Elasticsearch JavaScript client docs, requested by the human from <https://www.elastic.co/elasticsearch> (the product page) via the inbox note "create a link".
- **Fetched:** 2026-12-01, as raw Markdown from the docs' source repositories (the same pages render at <https://www.elastic.co/docs>).

| Source | Where | Version at capture |
|---|---|---|
| Elasticsearch reference (primary) | `elastic/elasticsearch` → `docs/reference/`, `docs/release-notes/` at tag **v9.5.7** (commit `d16690c781`, 2026-11-18); public at `https://www.elastic.co/docs/reference/elasticsearch/…` | Elasticsearch **9.5.7**, released 2026-11-23, the latest. Also maintained then: 9.4.10 and 8.19.26 |
| Elastic guides | `elastic/docs-content` `main` (commit `746fa77893`, 2026-12-01): `get-started/`, `manage-data/data-store/`, `solutions/search/`, `deploy-manage/`, `explore-analyze/query-filter/`; public at `https://www.elastic.co/docs/<path>` | as of 2026-12-01 |
| JavaScript client | `elastic/elasticsearch-js` → `docs/` at tag **v9.5.1** (commit `dce730c5d2`) | `@elastic/elasticsearch` **9.5.1** (npm, 2026-11-27) |

- **Author:** Elastic N.V. and contributors.
- **Raw copy:** `raw/2026-12-01 elasticsearch-docs/` (`es/`, `docs-content/`, `elasticsearch-js/`). Safe to delete: the quotes below hold the key claims.
- **Checked against a real cluster:** every lesson was run on a single-node Elasticsearch 9.5.7 (Lucene 10.5.2, official Docker image, basic license, a 30-day trial for paid features), with `@elastic/elasticsearch` 9.5.1 and TypeScript 7.0.2. Each note's `[!ai] Verified` callout lists what ran.

## Summary

Elasticsearch stores JSON documents in indices, splits each index into shards (each a Lucene index) spread over the nodes of a cluster, and builds an inverted index from analyzed text so full-text search is fast and ranked (BM25). New writes become searchable after a refresh, about a second later.
A mapping fixes each field's type and analyzer; most mapping and analysis changes need a new index plus `_reindex`, so apps talk to an alias. Queries are written in Query DSL (or the piped ES|QL); aggregations compute facets and stats over the same matches.
Vector (kNN), managed semantic (`semantic_text`) and hybrid search (RRF or linear retrievers) sit on top. On the free basic license the RRF and linear retrievers and `semantic_text` inference returned 403 in testing; a trial or paid license unlocks them.

## Key quotes

### Overview and architecture
- "{{es}} is a data store and vector database that provides near real-time search and analytics for all types of data." (docs-content `get-started/the-stack.md`)
- "An inverted index is a data structure that maps each token to the documents that contain it." (`solutions/search/full-text/how-full-text-works.md`)
- "The default [similarity algorithm] {{es}} uses for calculating relevance scores is [Okapi BM25]" … "BM25 calculates relevance scores based on term frequency, document frequency, and document length." (same page)
- "`index.number_of_shards`: The number of primary shards. Cannot be changed after you create the index." · "`index.number_of_replicas`: The number of replica copies per primary shard. Can be changed at any time." (`manage-data/data-store/index-basics.md`)
- "By default, {{es}} periodically refreshes indices every second, but only on indices that have received one search request or more in the last 30 seconds." (`manage-data/data-store/near-real-time-search.md`)
- "One of the key strengths of {{es}} is its flexibility, allowing you to start with full-text search and gradually incorporate more complex or resource-intensive approaches over time." (`solutions/search/search-approaches.md`)

### Local setup and security
- "**DO NOT USE THESE INSTRUCTIONS FOR PRODUCTION DEPLOYMENTS**" · "This setup comes with a one-month trial license that includes all {{es}} features." (`deploy-manage/deploy/self-managed/local-development-installation-quickstart.md`)
- "By default {{es}} will start with security features like authentication and TLS enabled." (elasticsearch-js `docs/reference/connecting.md`)
- "Yellow means that the primary shard is allocated but replicas are not. Green means that all shards are allocated." (elasticsearch-js `docs/reference/api-reference.md`)

### Documents and indexing
- "Wait for the changes made by the request to be made visible by a refresh before replying." · "Never start multiple `refresh=wait_for` requests in a row." (reference `rest-apis/refresh-parameter.md`)
- "The sequence number and the primary term uniquely identify a change." (reference `rest-apis/optimistic-concurrency-control.md`)
- "A bulk request can return a successful HTTP response even when an individual operation fails." (`solutions/search/get-started/quickstarts.md`)
- "The client helpers are experimental, and the API may change in the next minor releases." (elasticsearch-js `client-helpers.md`)

### Mappings
- "In most cases, you can’t change mappings for fields that are already mapped." (`manage-data/data-store/mapping.md`)
- "If new fields are detected, an exception is thrown and the document is rejected." (reference `mapping-reference/dynamic.md`, on `strict`)
- "Avoid using keyword fields for full-text search." (reference `mapping-reference/keyword.md`)
- "If an index (or data stream) contains documents when you add a multi-field, those documents will not have values for the new multi-field." (`manage-data/data-store/mapping/update-mappings-examples.md`)

### Text analysis
- "An *analyzer*  — whether built-in or custom — is a package which contains three lower-level building blocks: *character filters*, *tokenizers*, and *token filters*." (`manage-data/data-store/text-analysis/anatomy-of-an-analyzer.md`)
- "Use search-time synonyms in most use cases for their balance of overall performance and flexibility." (`solutions/search/full-text/search-with-synonyms.md`)
- "This token filter is designed to be used as part of a search analyzer only." (reference `text-analysis/analysis-synonym-graph-tokenfilter.md`)

### Query DSL and relevance
- "Filter clauses are executed in filter context, meaning that scoring is ignored and clauses are considered for caching." (reference `query-dsl/query-dsl-bool-query.md`)
- "Avoid using the `term` query for `text` fields." (reference `query-dsl/query-dsl-term-query.md`)
- "The `cross_field` type can only work in term-centric mode on fields that have the same analyzer." (reference `query-dsl/query-dsl-multi-match-query.md`)
- "`AUTO` should generally be the preferred value for `fuzziness`." (reference `rest-apis/common-options.md`)
- "Decay functions score a document with a function that decays depending on the distance of a numeric field value of the document from a user given origin." (reference `query-dsl/query-dsl-function-score-query.md`)

### Pagination, sorting, highlighting
- "By default, you cannot use `from` and `size` to page through more than 10,000 hits. This limit is a safeguard set by the `index.max_result_window` index setting." · "We no longer recommend using the scroll API for deep pagination." (reference `rest-apis/paginate-search-results.md`)
- "To optimize sorting performance, avoid sorting by `text` fields; instead, use `keyword` or `numerical` fields." (reference `rest-apis/sort-search-results.md`)
- "Highlighters don't reflect the boolean logic of a query when extracting terms to highlight." (reference `rest-apis/highlighting.md`)

### Aggregations
- "Search requests apply post filters only to search hits, not aggregations." (reference `rest-apis/filter-search-results.md`)
- "By default, the `terms` aggregation returns the top ten terms with the most documents." (reference `aggregations/search-aggregations-bucket-terms-aggregation.md`)
- "this aggregation includes the `from` value and excludes the `to` value for each range." (reference `aggregations/search-aggregations-bucket-range-aggregation.md`)

### Node.js client
- "Starting in 9.0.0, this client is configured to not time out any HTTP request by default." (elasticsearch-js `timeout-best-practices.md`)
- "The client offers a first-class support for TypeScript, shipping a complete set of type definitions of Elasticsearch's API surface." (elasticsearch-js `typescript.md`)

### ES|QL
- "ES|QL uses pipes (`|`) to manipulate and transform data in a step-by-step fashion." (reference `query-languages/esql.md`)
- "By default, an ES|QL query returns up to 1,000 rows. You can increase the number of rows up to 10,000 using the `LIMIT` command." (reference `query-languages/esql/limitations.md`)
- "To get relevance-ranked results, you must explicitly request scoring with `METADATA _score` and sort by the score." (`solutions/search/esql-for-search.md`)

### Vector and hybrid search
- "The `semantic_text` field mapping can be added regardless of license state." (reference `mapping-reference/semantic-text.md`)
- "RRF requires no tuning, and the different relevance indicators do not have to be related to each other to achieve high-quality results." (reference `rest-apis/reciprocal-rank-fusion.md`)
- "The filter is applied **during** approximate kNN search to ensure that `k` matching documents are returned." (`solutions/search/vector/knn/filtered-knn-search.md`)
- "We recommend implementing hybrid search with the [reciprocal rank fusion (RRF)] algorithm." (`solutions/search/hybrid-search.md`)

### Aliases, reindexing and syncing
- "During this swap, the `logs` alias has no downtime and never points to both streams at the same time." · "If an alias points to multiple indices or data streams and `is_write_index` isn't set, the alias rejects write requests." (`manage-data/data-store/aliases.md`)
- "Reindex does not copy the settings from the source or its associated template." (elasticsearch-js `api-reference.md`, `client.reindex`)
- "A nice side effect is that there is no need to maintain strict ordering of async indexing operations run as a result of changes to a source database, as long as version numbers from the source database are used." (elasticsearch-js `api-reference.md`, index API, external versioning)
- "`index.gc_deletes` The length of time that a deleted document's version number remains available for further versioned operations. Defaults to `60s`." (reference `index-settings/index-modules.md`)

### Shards and scaling
- "Aim for shard sizes between 10GB and 50GB" · "Each shard runs the search on a single CPU thread." (`deploy-manage/production-guidance/optimize-performance/size-shards.md`)
- "by default at least one replica is required for a `green` cluster health status." (`deploy-manage/production-guidance/availability-and-resilience/resilience-in-small-clusters.md`)
- "**Taking a snapshot is the only reliable and supported way to back up a cluster.**" (`deploy-manage/deploy/self-managed/important-settings-configuration.md`)

## Notes created

All in `notes/Elasticsearch/`: [[_Elasticsearch|Elasticsearch]] (entry note) · [[Elasticsearch Overview]] · [[Elasticsearch Local Setup]] · [[Elasticsearch Documents and Indexing]] · [[Elasticsearch Mappings]] · [[Elasticsearch Text Analysis]] · [[Elasticsearch Query DSL]] · [[Elasticsearch Relevance Tuning]] · [[Elasticsearch Pagination Sorting and Highlighting]] · [[Elasticsearch Aggregations]] · [[Elasticsearch Node.js Client]] · [[Elasticsearch ESQL]] · [[Elasticsearch Vector and Hybrid Search]] · [[Elasticsearch Aliases and Reindexing]] · [[Elasticsearch Syncing from PostgreSQL]] · [[Elasticsearch Shards Replicas and Scaling]]

Updated: [[System Design Search]] (Elasticsearch now links its topic).
