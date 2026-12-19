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
aliases: [Elasticsearch shards, Elasticsearch replicas, Elasticsearch cluster health, yellow cluster, Elasticsearch scaling, Elasticsearch node roles, shard sizing, oversharding, Elasticsearch production checklist, index.number_of_replicas, refresh_interval tuning]
tags: [elasticsearch, search, shards, replicas, scaling, operations, production]
---

# Elasticsearch Shards Replicas and Scaling

> [!abstract] In one breath
> An index is split into **primary shards** (each a self-contained Lucene index, count fixed at creation) and each primary can have **replica** copies on other nodes for safety and read throughput. A replica never lives on the same node as its primary, which is why our one-node cluster is **yellow**. For the job board, one small shard is right; scale by adding nodes and replicas, tune indexing with bulk requests and `refresh_interval`, and treat snapshots as the only real backup. (as of 2026-12, ES 9.5)

## The story

The `jobs-v1` index has 12 documents and the cluster health has been **yellow** since day one. Ada asks whether that's a problem and, more usefully, what would change when the board has 2 million jobs, three app servers and a dashboard that must stay fast during the nightly repair.
She needs the vocabulary to answer: how many shards, how many replicas, how many nodes, and what to switch off while loading data.

## The picture

```mermaid
flowchart TB
  subgraph N1["node 1"]
    P0["jobs-v2 shard 0 (primary)"]
    R1["jobs-v2 shard 1 (replica)"]
  end
  subgraph N2["node 2"]
    P1["jobs-v2 shard 1 (primary)"]
    R2["jobs-v2 shard 2 (replica)"]
  end
  subgraph N3["node 3"]
    P2["jobs-v2 shard 2 (primary)"]
    R0["jobs-v2 shard 0 (replica)"]
  end
  APP["API client"] --> N1
  APP --> N2
  APP --> N3
```
*A 3-primary, 1-replica index on three nodes: every shard has a copy on a different node, so losing any one node loses no data, and every node can answer searches.*[^1]

## How it works

### 1. Primaries and replicas
Each index is a group of **shards**, "a self-contained Lucene index containing a subset of the documents". A document belongs to exactly one primary shard. A **replica** is a copy of a primary: it "protects against hardware failure and increases capacity to serve read requests like searching".[^1]

The two numbers have very different rules:[^1][^2]

| Setting | Default | Can you change it later? |
|---|---|---|
| `index.number_of_shards` | `1` | **No**, only at creation (needs a new index: reindex, or the split API) |
| `index.number_of_replicas` | `1` | **Yes**, any time, without interrupting indexing or search |

Real errors and results: changing the shard count on an existing index fails with `The setting(s) [[index.number_of_shards]] cannot be modified on an index once it is created. You will need to create a new index with the desired setting(s) and reindex your data`. Setting replicas from 0 to 1 was accepted instantly. The **split index** API did turn a 2-shard index into a 4-shard one (we put a write block on the source first). The docs list the split API and reindexing as the two ways to correct shard sizes.[^3] See [[Elasticsearch Aliases and Reindexing]] for the reindex route.

### 2. Why our cluster is yellow
Real output for the job board's index on the one-node cluster:

```http
GET /_cat/shards/jobs-v1?v&h=index,shard,prirep,state,docs,store,unassigned.reason,node
```
```text
index   shard prirep state      docs  store unassigned.reason node
jobs-v1 0     p      STARTED      12 19.4kb                   sb-es-1
jobs-v1 0     r      UNASSIGNED             INDEX_CREATED
```
The primary is fine; the replica has no node to go to. `POST /_cluster/allocation/explain` for that replica says why: the `same_shard` decider answered `NO` with "a copy of this shard is already allocated to this node". A replica on its primary's node would protect nothing.

An unassigned shard copy makes "your cluster ... unhealthy and returns a yellow or red cluster health status".[^4] In the docs' words about one-node clusters: "by default at least one replica is required for a `green` cluster health status. To ensure your cluster can report a `green` status, override the default by setting `index.number_of_replicas` to `0` on every index."[^5]

| Health | Meaning here |
|---|---|
| **green** | every shard copy is assigned (`c-scale` with 2 primaries and 0 replicas: green) |
| **yellow** | primaries are assigned, some replicas aren't (our `jobs-v1`; `c-scale` after raising replicas to 1: 2 unassigned, yellow) |
| **red** | a primary shard is unassigned (data unavailable) |

> [!ai] Added context, not from a source
> The docs I fetched say an unassigned copy gives "a yellow or red" status but don't define the colors; the "red = a primary is missing" row is from general knowledge and I did not provoke a red cluster. Check the cluster health API reference before relying on it.

Two ways to a green dev cluster, both verified: `number_of_replicas: 0`, or `auto_expand_replicas: "0-1"`, which sizes replicas to the number of data nodes (on one node it settled at 0 replicas and the index went green).[^6] Don't run production data with 0 replicas; the docs warn it "may lead to temporary availability loss during node restarts or permanent data loss in case of data corruption".[^6]

### 3. Nodes and roles #level/mid
A node is one running Elasticsearch process; "each node performs one or more roles and also acts as a coordinating node" (the one that receives a request, scatters it to the shards and gathers the results).[^7] Our node has every role, which is the default when `node.roles` isn't set. Real output of `GET /_nodes?filter_path=nodes.*.roles`:

```json
["data","data_cold","data_content","data_frozen","data_hot","data_warm","ingest","master","ml","remote_cluster_client","transform"]
```
Every cluster needs `master` and `data_content` + `data_hot` (or `data`). The master "is responsible for lightweight cluster-wide actions such as creating or deleting an index ... and deciding which shards to allocate to which nodes", so a stable one matters.[^7]

What the docs recommend for sizes of cluster:[^5]

| Cluster | Guidance |
|---|---|
| 1 node | not resilient; "we do not recommend using one-node clusters in production" |
| 2 nodes | still not tolerant to losing either one; needs a third tiebreaker |
| **3 nodes** | all data nodes, each master-eligible, every index with at least one replica; spread client requests across all three |
| more than 3 | specialise nodes; keep master-eligible nodes to three |

The job board's first production setup is therefore **three nodes, `number_of_replicas: 1`**, with the client given several node addresses (see [[Elasticsearch Node.js Client]]).

### 4. How big should a shard be? #level/mid
The docs' guidelines: "Aim for shard sizes between 10GB and 50GB" and "Keep the number of documents on each shard below 200 million". "Too many shards can degrade search performance and make the cluster unstable (oversharding)", and very large shards "can slow down search operations and prolong recovery times".[^3] Each search runs on one thread **per shard**, and every index, shard, segment and field has overhead, so "a small set of large shards uses fewer resources than many small shards".[^3]

**In the job board:** `jobs-v1` is 12 documents in 19.4 kb on **one** primary shard. Even 2 million jobs is a few GB, so one primary is still the right answer; adding shards "for scale" would only add overhead. The docs' advice is to benchmark with production data on production hardware rather than guess.[^3]

> [!ai] Added context, not from a source
> The "a few GB for 2 million jobs" figure is my estimate from the 19.4 kb for 12 tiny documents with a 4-number vector; real descriptions and 384+ dimension vectors are much larger. Measure `GET _cat/shards?v&h=index,prirep,shard,store` on real data.

### 5. Indexing speed: what to turn up and off #level/mid
The docs' recommendations for heavy loads (the nightly repair, a reindex, the first load):[^8]
- **Use bulk requests**, and find the size by doubling (100, 200, 400 docs) until throughput plateaus; stay below "a couple tens of megabytes per request".
- **Use several workers**, and watch for `429 TOO_MANY_REQUESTS` (back off with randomized exponential delay).
- **Raise or disable `refresh_interval`** during a big load (`-1` disables refreshing; restore it afterwards, e.g. `5s`). Without a setting, shards with no search traffic aren't refreshed in the background at all.
- **Set `number_of_replicas: 0` for the initial load**, then raise it, "so it is important that the data lives elsewhere" (Postgres, in our case).
- Auto-generated ids are faster than explicit ones; we keep explicit ids because we update by job id.

```http
PUT /jobs-v2/_settings
{ "index": { "refresh_interval": "-1", "number_of_replicas": 0 } }   // before a bulk load

PUT /jobs-v2/_settings
{ "index": { "refresh_interval": "1s", "number_of_replicas": 1 } }   // after: documents become searchable again
```

Real measurement on this one-node cluster (`apps/api/src/search/bench.ts` style script, 40,000 synthetic jobs):

| Method | Throughput |
|---|---|
| one `index` request per document (2,000 docs) | 865 docs/s |
| bulk helper, 5 MB batches, default settings | 30,936 and 44,444 docs/s (two runs) |
| bulk, `refresh_interval: -1`, replicas 0 | 40,282 and 45,977 docs/s (two runs) |
| bulk, ~100 KB batches / 20 MB batches | 44,248 / 33,870 docs/s |

The lesson is in the first two rows: **bulk is about 35 to 50 times faster than one request per document**. The settings rows are inside run-to-run noise here. That is expected on one node: the replica can't be placed anyway, and nothing was searching, so there was no extra refresh work to remove. Expect a bigger effect with replicas on real nodes and live search traffic, and measure it there.

### 6. Search speed and throughput #level/senior
- **Memory for the filesystem cache.** "Make sure that at least half the available memory goes to the filesystem cache", the number-one performance factor.[^9] Elasticsearch sizes the heap automatically; don't override it without a reason.
- **Replicas add throughput, with a catch.** Fewer shards per node gives each a bigger share of the cache. The formula for replicas, with `max_failures` node failures tolerated: `max(max_failures, ceil(num_nodes / num_primaries) - 1)`. For our 3 nodes, 1 primary and 1 tolerated failure: `max(1, ceil(3/1) - 1) = 2`, so two replicas puts a copy on every node.[^9]
- **`preference`.** With replicas and the default round-robin, two identical requests go to different copies and node caches don't help; a `preference` value that identifies the user or session keeps them on the same copy.[^9]
- **Search fewer fields.** More fields in `multi_match` is slower; `copy_to` into one field at index time is the standard fix.[^9] (See [[Elasticsearch Relevance Tuning]] for the field list.)
- **Identifiers as `keyword`** if you never range-query them; `term` on keyword is often faster than on numbers.[^9]
- **Force-merge only read-only indices.** "Don't force-merge indices to which you're still writing".[^9]
- **Timeouts.** "By default, search requests don't time out"; set `search.default_search_timeout` or a per-request timeout.[^9]

### 7. Backups: snapshots (pointer) #level/mid
This cluster has no snapshot repository (`GET /_snapshot` returned `{}`). The docs' rule: "**Taking a snapshot is the only reliable and supported way to back up a cluster.** You cannot back up an Elasticsearch cluster by making copies of the data directories of its nodes."[^10] Snapshot lifecycle management (SLM) is "the easiest way" to schedule them. Setup is out of scope here; for the job board the cheaper recovery path is also true: Postgres is the source of truth, so the worst case is a reindex from Postgres ([[Elasticsearch Syncing from PostgreSQL]]).

### 8. Production checklist

| Check | Why | Where |
|---|---|---|
| 3+ nodes, `number_of_replicas >= 1` | survive a node loss | section 3 |
| security on, API key per service, HTTPS | see [[Elasticsearch Local Setup]] | |
| app uses the alias, never an index name | zero-downtime schema changes | [[Elasticsearch Aliases and Reindexing]] |
| explicit mapping (`dynamic: strict`) | no accidental fields | [[Elasticsearch Mappings]] |
| shard size 10 to 50 GB, fewer shards beats many | oversharding | section 4 |
| bulk writes with backoff on `429` | load spikes | section 5 |
| outbox lag monitored, nightly repair | drift | [[Elasticsearch Syncing from PostgreSQL]] |
| snapshots scheduled and a restore tested | the only real backup | section 7 |
| heap left at the automatic default, half of RAM for the file cache | search speed | section 6 |
| a license decision for RRF / `semantic_text` | paid features | [[Elasticsearch Vector and Hybrid Search]] |

## Use it when / skip it when

| Do this | Skip it when |
|---|---|
| raise replicas for more read throughput and availability | you only have one node (replicas stay unassigned) |
| add primaries (new index) | data is small: 1 primary until a shard nears tens of GB |
| `refresh_interval: -1` and 0 replicas for a one-off load | the index is serving live searches and writes |

## Gotchas

> [!warning] Yellow on one node is normal, red is not
> A yellow single-node dev cluster is only the unplaceable replica. Alert on red, and on yellow only when you expect replicas to be placed.

> [!warning] Replicas 0 plus a crash means data loss
> That setting is fine for a reloadable index during a load. Put it back to 1 before you accept traffic.

> [!warning] Too many tiny indices and shards
> Every index, shard and segment costs memory. Don't create an index per tenant or per day for 12 jobs' worth of data; extend an existing index.[^3]

> [!warning] Don't back up by copying data directories
> The docs say there are "no supported methods to restore any data from a file system-level backup".[^10]

## Check yourself

> [!question]- Why is a one-node cluster yellow, and how do you get green without adding a node?
> The replica can't be placed on the node that holds its primary. Set `number_of_replicas` to 0 (or `auto_expand_replicas: "0-1"`), accepting that a node failure loses availability and, in the worst case, data.

> [!question]- Which of primaries and replicas can you change after creation?
> Replicas, any time. The primary shard count is fixed at creation; to change it you create a new index (split or reindex) and swap the alias.

> [!question]- You must load 2 million jobs in one go. Which settings help, and what must you restore afterwards?
> Bulk requests with several workers, `refresh_interval` raised or `-1`, and `number_of_replicas: 0` for the load. Afterwards restore the refresh interval and the replica count.

## Related

[[_Elasticsearch|Elasticsearch]] · [[Elasticsearch Overview]] (shards, refresh) · [[Elasticsearch Local Setup]] (cluster health, security) · [[Elasticsearch Documents and Indexing]] (bulk, refresh parameter) · [[Elasticsearch Aliases and Reindexing]] · [[Elasticsearch Syncing from PostgreSQL]] · [[System Design Databases and Sharding]] · [[System Design Scaling and Load Balancing]] · [[_Job Board|Job Board]]

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7 single node, `@elastic/elasticsearch` 9.5.1)
> **Ran:** `_cat/nodes`, `_nodes` roles, `_cluster/health`, `_cat/shards`, `_cluster/allocation/explain` on the read-only `jobs-v1`; on scratch indices `c-scale`/`c-scale-4`: replicas 0 (green), raise to 1 (yellow, 2 unassigned), a rejected `number_of_shards` change, `auto_expand_replicas: "0-1"` (green), `_split` from 2 to 4 shards (target created with 4 primaries; its replicas were unassigned), `GET _snapshot` (empty); and the bulk benchmark above (`c-bench`, 40,000 docs; all deleted afterwards). The benchmark script type-checks and ran as reported.
> **Not run (taught from the docs):** anything with more than one node: replica placement across nodes, node failure and recovery, dedicated master/coordinating roles, shard rebalancing; snapshots and SLM; `preference`, `copy_to`, force-merge, `search.default_search_timeout`; 10 to 50 GB shard sizes (the test data is 19 kb). The benchmark numbers are one machine, a few seconds each, and noisy.

[^1]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/distributed-architecture/clusters-nodes-shards.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: es reference `index-settings/index-modules.md` (`index.number_of_shards`, `index.number_of_replicas`)
[^3]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/production-guidance/optimize-performance/size-shards.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/distributed-architecture/shard-allocation-relocation-recovery.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/production-guidance/availability-and-resilience/resilience-in-small-clusters.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: es reference `index-settings/index-modules.md` (`index.number_of_replicas` warning, `index.auto_expand_replicas`)
[^7]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/distributed-architecture/clusters-nodes-shards/node-roles.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/production-guidance/optimize-performance/indexing-speed.md`; es reference `index-settings/index-modules.md` (`index.refresh_interval`)
[^9]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/production-guidance/optimize-performance/search-speed.md`
[^10]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/deploy/self-managed/important-settings-configuration.md` ("Cluster backups")

> [!lesson-nav] Elasticsearch · 15 of 15
> [[Elasticsearch Syncing from PostgreSQL|← Previous]] · [[_Elasticsearch|Topic map]] · [[_Go|Next → Go]]
