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
aliases: [Elasticsearch bulk, Elasticsearch CRUD, Elasticsearch index API, Elasticsearch refresh parameter, Elasticsearch optimistic concurrency, _bulk, _seq_no, if_seq_no, Elasticsearch seeding]
tags: [elasticsearch, search, indexing, bulk, concurrency]
---

# Elasticsearch Documents and Indexing

> [!abstract] In one breath
> A document is a JSON object stored under an `_id` in an index. You **index** it (create or replace), **get** it by id, **update** parts of it, **delete** it, and load many at once with the **`_bulk`** API (NDJSON, one failure never fails the whole request). Writes become searchable after a refresh; `?refresh=wait_for` waits for it, and `if_seq_no` + `if_primary_term` stop two writers from silently overwriting each other. (as of 2026-12, ES 9.5)

## The story

The index `jobs-v1` exists but is empty. Ada has 12 jobs in Postgres and needs them in Elasticsearch, with the job's own id as the document `_id` so that running the load twice does no harm.
A week later, two admins edit the same job at the same moment. One edit must not erase the other. And after a recruiter saves a job, the "your job is live" page should find it in search straight away.
Everything in this note is the vocabulary for those three problems.

## The picture

```mermaid
sequenceDiagram
  participant C as Client (client.ts)
  participant N as Coordinating node
  participant P as Primary shard
  participant R as Replica shard
  C->>N: PUT /jobs-v1/_doc/job_101
  N->>P: route by _id to the primary
  P->>P: validate, index locally
  P->>R: forward to in-sync replicas
  R-->>P: done
  P-->>C: "result": "created", _version, _seq_no, _primary_term
  Note over P,R: searchable only after the next refresh
```
*One write: routed to the primary, copied to the replicas, then acknowledged. Search sees it after a refresh.*[^1]

```mermaid
sequenceDiagram
  participant A as Admin A
  participant B as Admin B
  participant ES as Elasticsearch
  A->>ES: GET job_113 (seq_no 17)
  B->>ES: GET job_113 (seq_no 17)
  A->>ES: update salaryMin, if_seq_no=17
  ES-->>A: updated (now seq_no 18)
  B->>ES: update salaryMin, if_seq_no=17
  ES-->>B: 409 version_conflict_engine_exception
```
*Optimistic concurrency: the second writer is refused because the document moved on. Numbers are from a real run.*[^2]

## How it works

### 1. A document and its metadata

"Elasticsearch serializes data as JSON documents", each with a unique id "which you can specify explicitly or have Elasticsearch auto-generate", plus system fields that start with an underscore.[^3]

Real `GET /jobs-v1/_doc/job_113` (run on a scratch copy named `a-jobs-v1`; the notes show the canonical name):
```json
{ "_index": "jobs-v1", "_id": "job_113",
  "_version": 2, "_seq_no": 13, "_primary_term": 1, "found": true,
  "_source": { "id": "job_113", "title": "DevOps Engineer", "status": "open", "...": "..." } }
```

| Field | Meaning |
|---|---|
| `_id` | the document's unique id inside the index (max 512 bytes)[^4] |
| `_source` | "the original JSON document body that was passed at index time"; stored, not searchable itself[^5] |
| `_version` | starts at 1 and goes up on every change |
| `_seq_no`, `_primary_term` | "The sequence number and the primary term uniquely identify a change"[^2] |

> [!note] Vectors are not in `_source`
> The job's `embedding` is **missing** from the `_source` above. By default, `dense_vector` fields "are not included in `_source`" in `_search`, `_get` and `_mget` responses (since 9.2); ask for them with `"fields": ["embedding"]` or `"_source": { "exclude_vectors": false }`.[^6] We confirmed both returned `[0.9,0.1,0.2,0.1]` for `job_101`.

### 2. Index: create or replace

**Pattern:** `PUT /<index>/_doc/<id>` with the whole document. If the id is new it is created; if it exists, it is **replaced**.

**In the job board** (real output; `PUT` twice with the same body):
```http
PUT /jobs-v1/_doc/job_113
{ "id": "job_113", "companyId": "c_2", "companyName": "Northwind Labs", "title": "DevOps Engineer",
  "description": "Run CI pipelines and Terraform for the hiring platform.",
  "location": "Amsterdam", "remote": false, "seniority": "mid", "salaryMin": 65000, "salaryMax": 80000,
  "currency": "EUR", "tags": ["terraform", "ci"], "postedAt": "2026-11-30T10:00:00Z",
  "status": "open", "embedding": [0.2, 0.1, 0.9, 0.1] }
```
```json
{ "_index": "jobs-v1", "_id": "job_113", "_version": 1, "result": "created",
  "_shards": { "total": 2, "successful": 1, "failed": 0 }, "_seq_no": 12, "_primary_term": 1 }
{ "_index": "jobs-v1", "_id": "job_113", "_version": 2, "result": "updated",
  "_shards": { "total": 2, "successful": 1, "failed": 0 }, "_seq_no": 13, "_primary_term": 1 }
```
(`"successful": 1` of `"total": 2` is the missing replica of the one-node cluster, see [[Elasticsearch Overview]].)

Use the Postgres job id as `_id`: indexing the same job again just replaces it, so a retry or a re-run changes nothing. That is **idempotent**, the property the sync worker in [[Elasticsearch Syncing from PostgreSQL]] depends on. Without an id (`POST /jobs-v1/_doc`) Elasticsearch generates one (we got `CF27MaIBvNLjcFNongTE`), so a retry would create a duplicate.

**Create only** if the id must not exist: `PUT /jobs-v1/_create/job_113` returned `409 version_conflict_engine_exception`: "document already exists (current version [2])".

> [!warning] Replace means replace
> Indexing `job_170` again with only `{ "id": "job_170", "title": "Only title" }` left **just those two fields** (`GET` showed `_version: 2`, `_source` with `id` and `title`). To change one field, use update.

### 3. Get

```http
GET /jobs-v1/_doc/job_113                                    // whole document + metadata
GET /jobs-v1/_doc/job_113?_source_includes=title,status,salaryMin   // only some fields
GET /jobs-v1/_source/job_113?_source_includes=title,status   // just the _source, no metadata
GET /jobs-v1/_mget?_source_includes=title                    // several ids at once, body: {"ids":["job_101","job_nope"]}
```
Real outputs: the filtered `GET` returned `"_source": {"title":"DevOps Engineer","salaryMin":65000,"status":"open"}`; a missing id returned `{"_index":"…","_id":"job_999","found":false}`; `_mget` returned `found: true` for `job_101` and `found: false` for `job_nope`. Get-by-id was not delayed by the refresh interval in our runs (see [[Elasticsearch Overview]]).

### 4. Update: change part of a document

Pattern from the docs: `POST /<index>/_update/<id>` with `doc` (merged into the document), a `script`, or `upsert`.[^7]

**In the job board** (real output):
```http
POST /jobs-v1/_update/job_113
{ "doc": { "status": "closed", "salaryMax": 85000 } }      // _version 3, result "updated"
```
Sending the same body again returned `"result": "noop"` with the **same** `_version` (3) and `_seq_no`: "By default updates that don't change anything detect that they don't change anything".[^7]

| Need | Request | Real result |
|---|---|---|
| change fields | `{"doc": {...}}` | `updated`, `_version` +1 |
| insert if missing | `{"doc": {"status": "open"}, "doc_as_upsert": true}` on missing `job_114` | `created`, `_version` 1[^7] |
| no upsert, id missing | `{"doc": {...}}` on `job_777` | `404 document_missing_exception` |
| script | `{"script": {"source": "ctx._source.tags.add(params.t)", "params": {"t": "devops"}}}` | `updated` |

> [!ai] Added context, not from a source
> `doc_as_upsert` created `job_114` with *only* the `status` field. That is legal here, but a half-empty job is a bug in the sync worker. Index the whole job for creates, use `doc` updates for known-existing jobs.

### 5. Delete

`DELETE /jobs-v1/_doc/job_130` returned `"result": "deleted"`; deleting it again returned `"result": "not_found"` with HTTP `404`. For many documents there is `_delete_by_query` (we removed the two `draft` jobs in the scratch index with `{"query":{"term":{"status":"draft"}}}`, response `"total": 2, "deleted": 2`).

### 6. Bulk: many operations in one request

"To achieve the best possible performance, use the bulk API."[^8] The body is **NDJSON** (newline-delimited JSON): an action line, then (for index/create/update) a source line; `delete` has no source line.

**Pattern:**
```http
POST /jobs-v1/_bulk?refresh=wait_for
{ "index":  { "_id": "job_101" } }
{ "id": "job_101", "title": "Senior Backend Engineer (Go)", "status": "open" }
{ "create": { "_id": "job_102" } }
{ "id": "job_102", "title": "Frontend Developer (React)", "status": "open" }
{ "update": { "_id": "job_103" } }
{ "doc": { "status": "closed" } }
{ "delete": { "_id": "job_104" } }
```
Each line is one line of JSON, and the body must end with a newline. Seeding the 12 jobs this way (`jobs.bulk.ndjson`, 24 lines) returned `"errors": false` and 12 items with `"result": "created"` (HTTP status `201` each); `GET /jobs-v1/_count` then returned 12.

> [!warning] A bulk request can succeed and still contain failures
> "A bulk request can return a successful HTTP response even when an individual operation fails. Confirm that the response contains `"errors": false`."[^8] A real mixed request returned `errors: true` with a status per item:
> ```text
> index   job_120  201  created
> index   job_121  400  document_parsing_exception: failed to parse field [salaryMin] of type [integer] ... 'lots'
> create  job_113  409  version_conflict_engine_exception: document already exists (current version [5])
> delete  job_120  200  deleted
> ```
> The first item was stored even though the second failed. Always read `items[]`.

Other things we hit: a body without a final newline was refused (`400`: "The bulk request must be terminated by a newline [\n]"); a pretty-printed multi-line document was refused (`Malformed action/metadata line [3]`); and an `_index` inside an action line **overrides** the URL: with `_index: "a-override"` a new index was auto-created. Check typos.

### 7. The `refresh` parameter: read your own write

Index, update, delete and bulk accept `refresh`.[^9]

| Value | Effect | Use |
|---|---|---|
| `false` (default) | nothing; visible "at some point after the request returns" | almost always |
| `wait_for` | "Wait for the changes … to be made visible by a refresh before replying" (it waits, it doesn't force one) | the rare "read your own write" |
| `true` (or empty) | refresh the affected shards now | tests; "ONLY after careful thought" |

Real output: a document indexed with the default was **not** found by an immediate `_search` (0 hits) and was found about 1.5 seconds later (1 hit). `PUT …?refresh=wait_for` returned and the very next `_search` found the document. `PUT …?refresh=true` returned `"forced_refresh": true`. A 2-item bulk with `refresh=wait_for` reported `"took": 400` (ms), which is the cost of waiting.

> [!warning] Don't wait on every write
> "Never start multiple `refresh=wait_for` requests in a row. Instead batch them into a single bulk request with `refresh=wait_for`" And `true` "creates less efficient indexes constructs (tiny segments)".[^9] If the interval is `-1`, `wait_for` "will wait indefinitely until some action causes a refresh".

### 8. Two writers: optimistic concurrency #level/mid

Elasticsearch is "distributed… asynchronous and concurrent", so "an older version of a document" must never overwrite a newer one. Every operation gets a sequence number from its primary shard; read `_seq_no` and `_primary_term`, then send them back as `if_seq_no` and `if_primary_term` to "only change the document if no other change was made to it since you retrieved it".[^2]

**Pattern:**
```http
GET  /jobs-v1/_doc/job_113                                  // note _seq_no 17, _primary_term 1
POST /jobs-v1/_update/job_113?if_seq_no=17&if_primary_term=1
{ "doc": { "salaryMin": 66000 } }
```
**Real run** (two writers, both read `_seq_no` 17): writer 1 got `"result": "updated"` with `_seq_no` 18; writer 2 got `409`: "version conflict, required seqNo [17], primary term [1]. current document has seqNo [18] and primary term [1]". The same check works on the index API (also `409`).

On a conflict the loser re-reads, re-applies its change and retries. In the code, `409` is the signal.

### 9. From TypeScript: seed and patch

The load, as a one-off script. Why `apps/api/src/search/seed-jobs.ts`: it uses the same `client.ts` as the API, and runs once per environment.

```ts
const result = await es.helpers.bulk<Job>({
  datasource: jobs,                                           // an array, async generator or stream
  onDocument: (job) => ({ index: { _index: INDEX, _id: job.id } }), // the action line; the helper builds the NDJSON
  onDrop: (drop) => console.error("dropped", drop.document.id),     // failed even after retries
  refreshOnCompletion: true,                                  // one refresh at the end
});
```
> [!example]- `apps/api/src/search/seed-jobs.ts`: load the seed jobs with the bulk helper (type-checked and run)
> ```ts
> import { readFileSync } from "node:fs";
> import { es } from "./client.js";
> import type { Job } from "./types.js";
>
> // One-off script: pnpm --filter api tsx src/search/seed-jobs.ts
> const INDEX = process.env.JOBS_INDEX ?? "jobs-v1"; // the concrete index, not the alias: the alias doesn't exist yet on day one
> const jobs: Job[] = JSON.parse(readFileSync(new URL("./jobs.seed.json", import.meta.url), "utf8"));
>
> const result = await es.helpers.bulk<Job>({
>   datasource: jobs,
>   // `index` with a fixed _id = "create or replace", so re-running the script is safe.
>   onDocument: (job) => ({ index: { _index: INDEX, _id: job.id } }),
>   onDrop: (drop) => console.error("dropped", drop.document.id, drop.error?.reason), // failed after all retries
>   refreshOnCompletion: true, // one refresh at the end, instead of one per request
> });
>
> console.log(result); // { total, failed, retry, successful, time, bytes, aborted }
> await es.close();
> ```

The helper takes `datasource`, `onDocument` ("you must return the operation you want to execute"), `onDrop`, `flushBytes` (default 5 MB), `flushInterval` (default 30 000 ms), `concurrency` (default 5), `retries`, `refreshOnCompletion` and more. The docs mark helpers as "experimental".[^10] Real result for the 12 seed jobs: `total: 12, failed: 0, successful: 12, retry: 0, noop: 0`, `aborted: false`. With one bad document added, `onDrop` printed `dropped: job_181 400 document_parsing_exception` and the result was `total: 2, failed: 1, successful: 1`.

The optimistic update, as a function (`apps/api/src/search/job-docs.ts`):
```ts
try {
  await es.update({ index: INDEX, id, doc: patch, if_seq_no: seen.seqNo, if_primary_term: seen.primaryTerm });
  return "updated";
} catch (err) {
  if (err instanceof errors.ResponseError && err.statusCode === 409) return "conflict"; // someone else won
  throw err;                                                // anything else is a real failure
}
```
Run against the cluster, two callers that both read the document first returned `first : updated` then `second: conflict`. The full error story is in [[Elasticsearch Node.js Client]].

> [!example]- `apps/api/src/search/job-docs.ts`: get a job with its version numbers, patch it only if unchanged
> ```ts
> import { errors } from "@elastic/elasticsearch";
> import { es } from "./client.js";
> import type { Job } from "./types.js";
>
> const INDEX = process.env.JOBS_INDEX ?? "jobs-v1";
>
> // Read a job together with the two numbers that identify this exact version of it.
> export async function getJobDoc(id: string) {
>   const res = await es.get<Job>({ index: INDEX, id });
>   return { job: res._source!, seqNo: res._seq_no!, primaryTerm: res._primary_term! };
> }
>
> // Change part of a job, but only if nobody changed it since we read it.
> export async function patchJobIfUnchanged(
>   id: string,
>   patch: Partial<Job>,
>   seen: { seqNo: number; primaryTerm: number },
> ): Promise<"updated" | "conflict"> {
>   try {
>     await es.update({
>       index: INDEX,
>       id,
>       doc: patch,
>       if_seq_no: seen.seqNo,
>       if_primary_term: seen.primaryTerm,
>     });
>     return "updated";
>   } catch (err) {
>     if (err instanceof errors.ResponseError && err.statusCode === 409) return "conflict"; // somebody else won
>     throw err; // anything else is a real failure
>   }
> }
> ```

## Gotchas

> [!warning] Unknown fields are rejected by `jobs-v1`
> The mapping is `dynamic: strict`. A job with an extra field `salary` was refused with `400 strict_dynamic_mapping_exception`: "mapping set to strict, dynamic introduction of [salary] within [_doc] is not allowed". A wrongly typed value (`"salaryMin": "lots"`) gives `400 document_parsing_exception`. Both are explained in [[Elasticsearch Mappings]].

> [!warning] `PUT` replaces, `_update` merges
> A `PUT` with half a document erases the other half. Use `_update` with `doc` for partial changes.

> [!warning] Do not search to check that a write worked
> The default is `refresh=false`, so a fresh write can be missing from search for about a second. Get by id instead, or use `wait_for` once.

> [!ai] Added context, not from a source
> Concurrency control with `if_seq_no` stops *lost updates*; it does not tell you which edit is "right". For the job board's admin screen the useful behaviour is to show the loser "this job changed, reload", not to retry blindly. For syncing from Postgres, see external versioning in [[Elasticsearch Syncing from PostgreSQL]].

## Check yourself

> [!question]- You `PUT` the same job twice with the same body. What changes?
> `_version` and `_seq_no` go up and `result` is `updated` instead of `created`; the content is identical. Because `_id` is the job id, the operation is idempotent.

> [!question]- A `_bulk` call returns HTTP 200. Is every document stored?
> Not necessarily. Check `errors` and each item's `status`/`error`. Items are independent: some can succeed while others fail.

> [!question]- When is `refresh=wait_for` right, and when is it wrong?
> Right for a single user-facing write that must appear in the next search. Wrong on every write of a bulk load or sync loop: batch into one bulk request, or leave refresh off and let the interval do it.

## Related

[[_Elasticsearch|Elasticsearch]] · previous: [[Elasticsearch Local Setup]] · next: [[Elasticsearch Mappings]] · [[Elasticsearch Syncing from PostgreSQL]] · [[Elasticsearch Node.js Client]] · [[System Design Idempotency and Rate Limiting]] · [[_Node Backend|Node Backend]] · [[_Job Board|Job Board]]

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7, @elastic/elasticsearch 9.5.1)
> All requests were run on a scratch copy of the index (`a-jobs-v1`, created from `jobs-v1.json`), then deleted. Seed: 12 jobs via `POST /a-jobs-v1/_bulk?refresh=wait_for` → `errors:false`, 12 × `created`, `_count` 12. Single-document outputs quoted above are real (`job_113`: `created` `_version 1` `_seq_no 12`, then `updated` `_version 2` `_seq_no 13`; `_create` → 409; update → `_version 3`, repeat → `noop`; `doc_as_upsert` created `job_114`; missing id → `document_missing_exception` 404; script update; concurrency: `if_seq_no=17` worked, stale one gave 409 with the message quoted). Mixed bulk: `errors:true`, statuses 201/400/409/200/201. Refresh: default 0 hits then 1 hit ~1.5s later; `wait_for` found the doc at once; `refresh=true` returned `forced_refresh:true`; bulk with `wait_for` `took: 400`. TypeScript: `seed-jobs.ts` and `job-docs.ts` type-check under `tsc --noEmit` (strict) and ran as described (bulk helper 12/12; bad document dropped; `updated` then `conflict`). **Not run:** external versioning (`version_type=external`, in the Syncing note), index-level `op_type` variants beyond `_create`, `_bulk` with `pipeline`, the helper's `abort()`, streaming a large file. The index, create, get, delete and bulk **API reference pages** were not in the fetched docs (only guides and examples), so statements about those APIs rest on the guides plus the runs above.

[^1]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/distributed-architecture/reading-and-writing-documents.md` (basic write model)
[^2]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/rest-apis/optimistic-concurrency-control.md`
[^3]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/index-basics.md` (Documents)
[^4]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/mapping-id-field.md`
[^5]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/mapping-source-field.md`
[^6]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/mapping-reference/dense-vector.md` (Accessing `dense_vector` fields in search responses)
[^7]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/rest-apis/update-document.md`
[^8]: [[src 2026-12-01 elasticsearch docs]]: docs-content `manage-data/data-store/manage-data-from-the-command-line.md` (Bulk indexing) and `solutions/search/get-started/quickstarts.md`
[^9]: [[src 2026-12-01 elasticsearch docs]]: reference `elasticsearch/rest-apis/refresh-parameter.md`
[^10]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `docs/reference/client-helpers.md`, `bulk_examples.md`

> [!lesson-nav] Elasticsearch · 3 of 15
> [[Elasticsearch Local Setup|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Mappings|Next → Mappings]]
