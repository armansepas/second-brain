---
type: howto
status: draft
sources: ["[[src 2026-12-01 elasticsearch docs]]"]
created: 2026-12-01
updated: 2026-12-01
verified:
review_after: 2027-06-01
generated_by: "claude-sonnet-5-5 · unknown · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [Elasticsearch alias, Elasticsearch reindex, _reindex, _aliases, is_write_index, zero-downtime reindex, Elasticsearch migration, Elasticsearch index template, atomic alias swap, jobs-v2]
tags: [elasticsearch, search, alias, reindex, migration, operations]
---

# Elasticsearch Aliases and Reindexing

> [!abstract] In one breath
> An **alias** is a stable name that points at one or more indices, so the app says `jobs` and never `jobs-v1`. Mappings and analyzers can't be changed in place, so a schema change means: create `jobs-v2` with the new definition, **`_reindex`** the data into it, then flip the alias from v1 to v2 in **one atomic request**. Searches never see a gap, and rollback is flipping it back. (as of 2026-12, ES 9.5)

## The story

The recruiters in Zürich complain: searching "zurich" finds nothing, while "Zürich" works. Ada wants an `asciifolding` filter in the analyzers so accents don't matter.
She tries to change the analyzer on `jobs-v1`, and Elasticsearch refuses. The analyzer decided how every existing document was split into terms, so the only fix is to build the index again.
The search page is the busiest thing the company owns; it can't go down for a re-index. Aliases are how the app keeps running while the index underneath is replaced.

## The picture

```mermaid
flowchart LR
  S1["1. create jobs-v2<br/>new settings + mapping"] --> S2["2. _reindex<br/>jobs-v1 into jobs-v2"]
  S2 --> S3["3. catch-up pass<br/>copy only newer docs"]
  S3 --> S4["4. one _aliases call<br/>jobs: v1 out, v2 in"]
  S4 --> S5["5. keep v1 for rollback,<br/>delete it later"]
```
*The app only ever talks to `jobs`. Steps 1 to 3 happen next to live traffic; step 4 is the only moment that changes what users see.*[^1]

## How it works

### 1. Aliases: a name that can move
An alias "points to one or more indices". Most APIs accept an alias in place of an index name, and aliases let you change which indices your application uses "in real time" and reindex "without downtime".[^1]

**Pattern:**
```http
POST /_aliases
{ "actions": [ { "add": { "index": "jobs-v1", "alias": "jobs" } } ] }   // creates the alias if needed
```

**In the job board:** `jobs-v1` was created with the alias `jobs`, and `apps/api/src/search/client.ts` exports `JOBS_ALIAS = "jobs"`, which every search and write uses. Nothing in the app code contains `v1`.

An alias and an index can't share a name: creating an index called like an existing alias fails with `Invalid index name [c-jobs], already exists as alias`. So the very first index must be `jobs-v1`, never `jobs`.

### 2. Why a mapping change forces a reindex #level/mid
Elasticsearch accepts new fields on an existing index but not changes to existing ones. The docs: "You **cannot** change the field type of an existing field. Instead, create a new index with the desired mapping and reindex your data."[^2] Four attempts on a scratch copy of `jobs-v1` all failed:

| Attempt | Real error |
|---|---|
| change `title`'s analyzer via `_mapping` | `Cannot update parameter [analyzer] from [job_text] to [standard]` |
| `tags` from `keyword` to `text` | `mapper [tags] cannot be changed from type [keyword] to [text]` |
| `embedding` dims 4 to 8 | `Cannot update parameter [dims] from [4] to [8]` |
| change the stemmer filter in `_settings` | `Can't update non dynamic setting(s) ... create a new index with the desired setting(s) and reindex your data` |

Adding a brand new field (`remoteOnly`) was accepted. Shard count is fixed at creation too, see [[Elasticsearch Shards Replicas and Scaling]]. Background on what can and can't change: [[Elasticsearch Mappings]].

### 3. Create the new index, then `_reindex`
The Reindex API "copies documents from a source index, data stream, or alias to a destination".[^3] The crucial detail: reindex "does not copy the settings from the source or its associated template. Mappings, shard counts, and replicas, for example, must be configured ahead of time."[^4]

> [!warning] Reindexing into a name that doesn't exist builds the wrong index
> We reindexed into a missing index to see what happens: it was created with **dynamic mapping**, so `embedding` became a plain `float` array (not a `dense_vector`), `tags` became `text`, and `title` got a default analyzer. No error, just a silently worse index. Always create `jobs-v2` yourself first.

**Pattern:**
```http
PUT /jobs-v2
{ "settings": { /* ...new analysis... */ }, "mappings": { /* ...mapping... */ } }

POST /_reindex?wait_for_completion=false&slices=auto
{
  "source": { "index": "jobs-v1" },
  "dest":   { "index": "jobs-v2", "version_type": "external" },   // keep each doc's _version
  "conflicts": "proceed"                                          // version conflicts are counted, not fatal
}
```
`wait_for_completion=false` returns a task id; the docs say to prefer it for long reindexes because a synchronous request keeps a client waiting and "will time out". `slices=auto` picks a reasonable parallelism (about one slice per shard).[^3]

**In the job board:** the only change in `apps/api/src/search/jobs-v2.json` is an `ascii_fold` filter after `lowercase` in both analyzers. Real run on a scratch copy (13 docs):
```http
GET /_reindex/wTQs8NhlTYaZRhdPPrZwQg:6161      // 9.5+ reindex management API (older: GET _tasks/<id>)
// "completed": true, "created": 13, "updated": 0, "version_conflicts": 0, "failures": []
```
Before: `match description: zurich` found 0 jobs. After the swap it found `job_113` (the "Zürich" job).

### 4. The catch-up pass: external versioning does the diff #level/senior
The job board keeps writing while the reindex runs. A write that lands on v1 *after* its document was copied would be missing from v2. Run `_reindex` again with the same body: with `version_type: external` it "update[s] any documents that have an older version in the destination than they do in the source" and creates the missing ones.[^5]

Real run: one job (`job_101`) was updated on v1 between the passes (external version 2). The second pass reported `total 13, created 0, updated 1, version_conflicts 12`. The 12 conflicts are the *good* outcome: those documents were already identical in version, so nothing was copied. This only works because the writer uses external versions, see [[Elasticsearch Syncing from PostgreSQL]].

> [!ai] Added context, not from a source
> To close the last gap, pause the sync worker, run one final catch-up pass, swap, then resume the worker. Because the worker reads an outbox table, events simply queue while it is paused (in our test, 12 events sat pending until the worker ran), and nothing is lost. Without an outbox you need to dual-write to both indices during the migration.

### 5. The atomic swap
Several alias actions in one request are "a single atomic operation": the alias "has no downtime and never points to both" at the same time.[^1]

```http
POST /_aliases
{
  "actions": [
    { "remove": { "index": "jobs-v1", "alias": "jobs" } },
    { "add":    { "index": "jobs-v2", "alias": "jobs", "is_write_index": true } }  // reads AND writes follow the alias
  ]
}
```
We hammered the alias with searches in a loop while swapping: **398 searches, 0 failed**; 177 were answered by `v1` and 221 by `v2`, with no error in between.

> [!example]- `apps/api/src/search/migrate.ts`: catch-up pass, swap, and the load test
> ```ts
> import { client } from "./client.js";
>
> const ALIAS = "c-jobs", OLD = "c-jobs-v1", NEW = "c-jobs-v2";   // scratch names; production uses jobs / jobs-v1 / jobs-v2
>
> // 1. a write lands on the old index AFTER the first reindex pass
> await client.index({
>   index: ALIAS, id: "job_101", version: 2, version_type: "external", refresh: true,
>   document: { id: "job_101", title: "Senior Backend Engineer (Go) - updated", status: "open" },
> });
>
> // 2. catch-up pass: external versioning copies only docs that are newer in the source
> const pass2 = await client.reindex({
>   source: { index: OLD },
>   dest: { index: NEW, version_type: "external" },
>   conflicts: "proceed",
>   refresh: true,
> });
> console.log({ total: pass2.total, created: pass2.created, updated: pass2.updated, version_conflicts: pass2.version_conflicts });
>
> // 3. search the alias in a loop while swapping
> let ok = 0, failed = 0, stop = false;
> const seen = new Map<string, number>();
> const loop = (async () => {
>   while (!stop) {
>     try {
>       const r = await client.search({ index: ALIAS, size: 1, query: { match_all: {} }, _source: false });
>       ok++;
>       const idx = r.hits.hits[0]?._index ?? "none";
>       seen.set(idx, (seen.get(idx) ?? 0) + 1);
>     } catch { failed++; }
>   }
> })();
> await new Promise((r) => setTimeout(r, 300));
>
> // 4. the atomic swap: one request, both actions
> await client.indices.updateAliases({
>   actions: [
>     { remove: { index: OLD, alias: ALIAS } },
>     { add: { index: NEW, alias: ALIAS, is_write_index: true } },
>   ],
> });
> await new Promise((r) => setTimeout(r, 300));
> stop = true; await loop;
> console.log({ ok, failed, byIndex: Object.fromEntries(seen) });
> ```

### 6. Write index, and aliases that point at two indices #level/mid
An alias may point to several indices (searches then cover all of them). Writes need exactly one target: "If an alias points to multiple indices ... and `is_write_index` isn't set, the alias rejects write requests."[^1]

Real run: with `v1` and `v2` both on one alias and no flag, `PUT /c-jobs-both/_doc/zz` failed with `no write index is defined for alias [c-jobs-both]`, and `_count` returned 26 (13 + 13: every document counted twice). Setting `"is_write_index": true` on `v2` fixed the writes. A one-index alias needs no flag. The point: never leave both indices on the production alias for longer than a single swap.

### 7. Rollback, and removing the old index
Rollback is the swap in reverse; it worked in one call and `c-jobs` pointed at v1 again. Keep v1 for as long as the new index is unproven, then delete it.

> [!warning] `remove` + `remove_index` in one call failed
> The docs list a `remove_index` action. We tried `remove alias` + `add alias` + `remove_index` in one request on throwaway indices and got `404 no such index [c-t1]`; nothing was applied. The version that worked: `add` the alias to the new index and `remove_index` the old one (deleting an index drops its aliases). Only do this once you no longer need the rollback.

### 8. Filtered aliases and index templates #level/mid
An alias can carry a `filter`, "limit[ing] the documents an alias can access". `jobs-open` with `{"term":{"status":"open"}}` returned 11 of the 13 documents on `_count`. Careful: "Filters are only applied when using the Query DSL, and are not applied when retrieving a document by ID", and we confirmed it: `GET /c-jobs-open/_doc/job_109` (a closed job) found it.[^1]

An **index template** applies settings, mappings and aliases to every new index whose name matches `index_patterns`; the highest `priority` wins.[^6] A template for `jobs-v*` means `jobs-v3` is born correct, though we only checked settings: replicas `0` from a `c-jobs-v*` template applied to a fresh `c-jobs-v3`.

> [!warning] Don't put the `jobs` alias in the template
> The docs allow aliases in templates. For this migration that would attach `jobs` to every new `jobs-v*` index the moment it's created, before it has data. Keep the alias in the swap request.

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| any analyzer, field type, `dims` or shard-count change | you're only **adding** a field: update the mapping in place |
| the app must stay up during the change | the index is disposable and a few minutes of downtime is fine: rebuild from Postgres |
| you may need to roll back quickly | disk can't hold two copies of the data for a while |

## Gotchas

> [!warning] Reindex needs `_source`
> "Reindex requires `_source` to be enabled for all documents in the source." Fields you excluded from `_source` can't be recreated.[^4]

> [!warning] A failed reindex leaves a half-filled index
> The docs: when it fails or can't be tracked, "partial data might have been written to the destination index". Delete the destination and retry, or re-run with `conflicts=proceed`.[^7]

> [!warning] Never let the app use the real index name
> Hard-coding `jobs-v1` in one forgotten script means that script keeps writing to the old index after the swap. Make `JOBS_ALIAS` the only name in code.

## Check yourself

> [!question]- Why can't you change a field's analyzer in place, and what do you do instead?
> The analyzer decided how every stored document was turned into terms at index time. Create a new index with the new analyzer, reindex into it, and swap the alias.

> [!question]- What makes the alias swap "zero downtime"?
> Both actions (`remove` from v1, `add` to v2) are applied in one atomic request, so the alias never points at nothing and never at both. In our test 398 searches during the swap all succeeded.

> [!question]- Reindex finished, but users added jobs while it ran. How do you not lose them?
> Run a second `_reindex` with `version_type: external` and `conflicts: proceed`: it copies only documents that are newer in the source (1 updated, 12 conflicts in our test). For the final gap, pause the writer, run one last pass, then swap.

## Related

[[_Elasticsearch|Elasticsearch]] · [[Elasticsearch Mappings]] · [[Elasticsearch Text Analysis]] (why analyzers are baked in) · [[Elasticsearch Documents and Indexing]] (versions) · [[Elasticsearch Syncing from PostgreSQL]] · [[Elasticsearch Shards Replicas and Scaling]] · [[Elasticsearch Vector and Hybrid Search]] · [[SQL Migrations]] (the same idea for Postgres schemas) · [[_Job Board|Job Board]]

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7, `@elastic/elasticsearch` 9.5.1)
> **Ran** on scratch indices `c-jobs-v1`, `c-jobs-v2`, `c-oops`, `c-jobs-v3`, `c-t1`/`c-t2` (all deleted) from the seed data plus one extra "Zürich" job:
> - the four failed in-place changes (errors quoted above), plus an accepted new field;
> - `PUT c-jobs-v2` from the changed JSON, `POST _reindex?wait_for_completion=false&slices=auto` (task result via `GET _reindex/<id>`: `created 13`, no failures; `GET _tasks/<id>` also worked on 9.5.7), the catch-up pass (`updated 1, version_conflicts 12`);
> - the atomic swap under a 398-search loop (0 failures), rollback swap, the two-index alias errors and `_count` of 26, a filtered alias (11 vs 13, GET-by-id ignores the filter), an index template (`priority 300`, replicas `0` applied), the `remove_index` failure and the `add` + `remove_index` success, the alias/index name clash, and dynamic mapping on reindex into a missing index;
> - `migrate.ts` type-checks with `tsc --noEmit` and ran as shown.
>
> **Not run:** reindex from a remote cluster, throttling with `requests_per_second`, `_rethrottle`, a multi-shard reindex with `slices`, a real multi-node cluster. The pause-the-worker procedure is reasoning plus the observed outbox queuing, not a full end-to-end run.

[^1]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/aliases.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/mapping/update-mappings-examples.md` ("Change the mapping of an existing field")
[^3]: [[src 2026-12-01 elasticsearch docs]]: es reference `rest-apis/reindex-indices.md`
[^4]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `api-reference.md` (`client.reindex`, from the Reindex API description)
[^5]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `api-reference.md` (`client.reindex`, `version_type` paragraphs)
[^6]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/templates.md`
[^7]: [[src 2026-12-01 elasticsearch docs]]: es reference `rest-apis/reindex-indices.md` ("Manage asynchronous reindex operations", "Version conflicts")

> [!lesson-nav] Elasticsearch · 13 of 15
> [[Elasticsearch Vector and Hybrid Search|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Syncing from PostgreSQL|Next → Syncing from PostgreSQL]]
