---
type: howto
status: draft
sources: ["[[src 2026-12-01 elasticsearch docs]]"]
created: 2026-12-01
updated: 2026-12-01
verified:
review_after: 2027-06-01
generated_by: "claude-sonnet-5-5 · unknown · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [Elasticsearch sync, Postgres to Elasticsearch, search index sync, outbox to Elasticsearch, external versioning, version_type external, dual write, search read model, Elasticsearch repair reindex, sync-worker]
tags: [elasticsearch, search, postgresql, sync, outbox, consistency, operations]
---

# Elasticsearch Syncing from PostgreSQL

> [!abstract] In one breath
> Postgres stays the **source of truth**; Elasticsearch is a **read model** you keep up to date. Write a change and an **outbox** row in one Postgres transaction, let a **worker** upsert into Elasticsearch by `_id`, and stamp every write with the row's **version** (`version_type=external`) so a late or replayed event can never overwrite newer data. A nightly **repair** job re-sends everything to heal drift. (as of 2026-12, ES 9.5, PostgreSQL 18)

## The story

Ada's first sync was two lines in the API: save the job to Postgres, then `client.index(...)`. It worked until a deploy killed the process between the two calls. Postgres had the new salary, search kept showing the old one, and nobody noticed for a week.
A second bug was nastier: a retry of an old "job updated" message arrived after a newer one and quietly put the old salary back.
She needs three things: no lost changes, no stale overwrites, and a way to see (and fix) drift.

## The picture

```mermaid
sequenceDiagram
  participant API as API
  participant PG as PostgreSQL
  participant W as sync-worker
  participant ES as Elasticsearch
  API->>PG: BEGIN, UPDATE jobs, INSERT search_outbox (trigger), COMMIT
  loop every second
    W->>PG: SELECT pending events FOR UPDATE SKIP LOCKED
    W->>PG: read the CURRENT job rows
    W->>ES: _bulk index and delete, version_type=external, version=row.version
    ES-->>W: per item: 201 / 200 / 409 stale
    W->>PG: mark events processed, COMMIT
  end
  Note over W,ES: a replay or a late event gets 409 and is ignored
```
*The change and its event commit together or not at all; Elasticsearch only accepts a write whose version is higher than what it holds.*[^1]

## How it works

### 1. Why two writes can't be trusted #level/mid
Writing to Postgres and then to Elasticsearch ("dual write") has no shared transaction, so any crash, timeout or Elasticsearch outage between the two leaves them disagreeing, silently. The transactional outbox from [[System Design Queues and Events]] fixes the first half: the event is stored in the same database, in the same transaction, so it exists **if and only if** the job change committed. The pattern, the CQRS idea and the nightly repair are introduced in [[System Design Search]]; this note is the Elasticsearch side.

| Approach | What goes wrong | Verdict |
|---|---|---|
| Dual write in the request | crash or ES outage between the two calls = silent drift, and ES slowness slows the API | no |
| Poll Postgres by `updated_at > last_run` | misses deletes, and clock or transaction ordering can skip rows | only for the repair job |
| **Outbox + worker** | at-least-once delivery, so the consumer must be idempotent | **yes** |
| Change data capture (reading the Postgres log with a tool) | extra infrastructure | later, if the outbox becomes a bottleneck |

> [!ai] Added context, not from a source
> The approach table and the version-source table in section 3 are my comparisons, not from the Elasticsearch docs. CDC tools exist (Debezium is a common one) but weren't evaluated here.

### 2. Idempotent upserts by `_id`
`index` with an explicit `_id` creates the document or replaces it, so applying the same event twice leaves the same result. The job's id is the `_id`, see [[Elasticsearch Documents and Indexing]]. That is the idempotency the outbox needs from its consumer.

> [!tip] Explicit ids cost a little
> The docs say auto-generated ids make indexing faster because Elasticsearch can skip the "does this id already exist" check.[^2] We need explicit ids to update and delete by job id, so we accept it.

### 3. External versioning: the guard against stale writes #level/senior
By default Elasticsearch counts versions itself. With `version_type=external` you supply the number (a long from 0 up to about 9.2e18), and "the system checks to see if the version number passed to the index request is greater than the version of the currently stored document". If not, you get a version conflict (HTTP 409).[^3] The docs state the benefit: "there is no need to maintain strict ordering of async indexing operations run as a result of changes to a source database, as long as version numbers from the source database are used."[^3]

Real run, one document:

| Request | Result |
|---|---|
| `PUT ...?version=5&version_type=external` | `201 created`, `_version: 5` |
| same with `version=4` | **409** `current version [5] is higher or equal to the one provided [4]` |
| same with `version=5` | **409** (equal is rejected too) |
| `version=6` | `updated`, `_version: 6` |
| `version=6&version_type=external_gte` | `updated` (equal is allowed) |

Use `external` for the sync (equal versions are skipped, which makes replays free). `external_gte` re-applies equal versions, which you rarely want.

**Where does the number come from?** A `version` column on the row, bumped on every change. Three options:

| Source of the version | Problem |
|---|---|
| `updated_at` as epoch milliseconds | two updates in the same millisecond tie; clock changes can go backwards |
| a per-row counter (`version + 1`) | restarts at 1 if a row id is deleted and re-created (by reasoning, not run), and collides with the marker left by a hand-deleted document (see the warning in section 6) |
| **one Postgres sequence for the whole table** | never repeats or goes backwards for a row; a delete also gets a fresh, higher number |

We use the sequence: `NEW.version := nextval('job_version_seq')` in a `BEFORE UPDATE` trigger. The UPDATE holds the row lock, so a single row's versions only increase.

> [!example]- `packages/db/migrations/0020_search_outbox.sql`: version column, outbox table, triggers
> ```sql
> CREATE SEQUENCE job_version_seq;                    -- one counter for the whole table: versions never repeat or go backwards
> -- (jobs and companies already exist; shown here with the new column)
> ALTER TABLE jobs ADD COLUMN version bigint NOT NULL DEFAULT nextval('job_version_seq');  -- becomes the Elasticsearch external version
>
> CREATE TABLE search_outbox (
>   id           bigserial PRIMARY KEY,            -- processing order
>   job_id       text NOT NULL,
>   op           text NOT NULL CHECK (op IN ('upsert', 'delete')),
>   version      bigint NOT NULL,
>   created_at   timestamptz NOT NULL DEFAULT now(),
>   processed_at timestamptz
> );
> CREATE INDEX search_outbox_pending_idx ON search_outbox (id) WHERE processed_at IS NULL;  -- the worker only scans unprocessed rows
>
> CREATE FUNCTION jobs_bump_version() RETURNS trigger LANGUAGE plpgsql AS $$
> BEGIN
>   NEW.version := nextval('job_version_seq');     -- the row is locked by this UPDATE, so a row's versions only go up
>   RETURN NEW;
> END $$;
> CREATE TRIGGER jobs_bump_version BEFORE UPDATE ON jobs FOR EACH ROW EXECUTE FUNCTION jobs_bump_version();
>
> CREATE FUNCTION jobs_to_outbox() RETURNS trigger LANGUAGE plpgsql AS $$
> BEGIN
>   IF TG_OP = 'DELETE' THEN
>     INSERT INTO search_outbox (job_id, op, version) VALUES (OLD.id, 'delete', nextval('job_version_seq'));  -- a delete is a change too: it needs a higher version
>     RETURN OLD;
>   END IF;
>   INSERT INTO search_outbox (job_id, op, version) VALUES (NEW.id, 'upsert', NEW.version);
>   RETURN NEW;
> END $$;
> -- same transaction as the job change: the event exists if and only if the change committed
> CREATE TRIGGER jobs_to_outbox AFTER INSERT OR UPDATE OR DELETE ON jobs FOR EACH ROW EXECUTE FUNCTION jobs_to_outbox();
> ```

A trigger keeps this out of every code path that writes jobs (the API, admin scripts, migrations). The alternative, inserting the outbox row in application code, is simpler to read but is forgotten the first time someone runs a manual `UPDATE`.

### 4. The worker: drain the outbox into `_bulk`
The worker claims a batch with `FOR UPDATE SKIP LOCKED` (so two workers never take the same events), collapses several events for one job into the latest, and then **reads the current row** instead of trusting a payload copied into the event. A late event can never push old data, because it always sends what Postgres says now.

```ts
// apps/api/src/search/sync-worker.ts (core of processBatch)
operations.push({ index: { _index: JOBS_ALIAS, _id: row.id,
                           version: Number(row.version), version_type: "external" } }); // guard against stale writes
operations.push(toSearchDoc(row));                                                      // snake_case row -> jobs-v1 document
```
Then each item of the bulk response is judged on its own: `409` = a newer version is already there (**fine**), `404` on a delete = already gone (**fine**), other 2xx = done, anything else throws and the Postgres transaction rolls back, so the events stay pending and are retried.

> [!example]- `apps/api/src/search/sync-doc.ts` and `sync-worker.ts`
> ```ts
> // apps/api/src/search/sync-doc.ts: turn a Postgres row into the search document (the shape of jobs-v1)
> export interface JobRow {
>   id: string; company_id: string; company_name: string; title: string; description: string;
>   location: string; remote: boolean; seniority: string;
>   salary_min: number | null; salary_max: number | null; currency: string | null;
>   tags: string[]; posted_at: Date; status: string; embedding: number[] | null;
>   version: string; // bigint comes back from node-postgres as a string
> }
>
> // SELECT used by the worker and the repair job, so both build identical documents
> export const JOB_SELECT = `
>   SELECT j.*, c.name AS company_name
>   FROM jobs j JOIN companies c ON c.id = j.company_id`;
>
> export function toSearchDoc(r: JobRow) {
>   return {
>     id: r.id, companyId: r.company_id,
>     companyName: r.company_name,           // denormalized here, so search needs no join
>     title: r.title, description: r.description, location: r.location, remote: r.remote, seniority: r.seniority,
>     salaryMin: r.salary_min ?? undefined, salaryMax: r.salary_max ?? undefined, currency: r.currency ?? undefined,
>     tags: r.tags, postedAt: r.posted_at.toISOString(), status: r.status,
>     embedding: r.embedding ?? undefined,
>   };
> }
> ```
> ```ts
> // apps/api/src/search/sync-worker.ts: drain search_outbox into Elasticsearch
> import pg from "pg";
> import type { estypes } from "@elastic/elasticsearch";
> import { client, JOBS_ALIAS } from "./client.js";
> import { JOB_SELECT, toSearchDoc, type JobRow } from "./sync-doc.js";
>
> interface OutboxEvent { id: string; job_id: string; op: "upsert" | "delete"; version: string }
> export interface BatchResult { events: number; indexed: number; deleted: number; staleSkipped: number }
>
> export async function processBatch(pool: pg.Pool, batchSize = 500): Promise<BatchResult> {
>   const tx = await pool.connect();
>   try {
>     await tx.query("BEGIN");
>     // SKIP LOCKED: two workers never claim the same events
>     const { rows: events } = await tx.query<OutboxEvent>(
>       `SELECT id, job_id, op, version FROM search_outbox
>        WHERE processed_at IS NULL ORDER BY id LIMIT $1 FOR UPDATE SKIP LOCKED`, [batchSize]);
>     const result: BatchResult = { events: events.length, indexed: 0, deleted: 0, staleSkipped: 0 };
>     if (events.length === 0) { await tx.query("COMMIT"); return result; }
>
>     // Several events for one job in a batch collapse into the last one (rows are ordered by id)
>     const latest = new Map<string, OutboxEvent>();
>     for (const e of events) latest.set(e.job_id, e);
>
>     // Read the CURRENT row, not a payload copied into the event: a late event can never push old data
>     const upsertIds = [...latest.values()].filter((e) => e.op === "upsert").map((e) => e.job_id);
>     const { rows } = await tx.query<JobRow>(`${JOB_SELECT} WHERE j.id = ANY($1)`, [upsertIds]);
>     const byId = new Map(rows.map((r) => [r.id, r]));
>
>     const operations: (estypes.BulkOperationContainer | Record<string, unknown>)[] = [];
>     for (const e of latest.values()) {
>       if (e.op === "delete") {
>         operations.push({ delete: { _index: JOBS_ALIAS, _id: e.job_id, version: Number(e.version), version_type: "external" } });
>       } else {
>         const row = byId.get(e.job_id);
>         if (!row) continue; // deleted after this event: a later 'delete' event will follow
>         operations.push({ index: { _index: JOBS_ALIAS, _id: row.id, version: Number(row.version), version_type: "external" } });
>         operations.push(toSearchDoc(row));
>       }
>     }
>
>     if (operations.length > 0) {
>       const res = await client.bulk({ operations: operations as estypes.BulkRequest["operations"] });
>       const bad: unknown[] = [];
>       for (const item of res.items) {
>         const r = item.index ?? item.delete;
>         if (!r) continue;
>         if (r.status === 409) result.staleSkipped++;                       // stale event: a newer one already won
>         else if (r.status === 404 && item.delete) result.deleted++;        // already gone: fine
>         else if (r.status >= 200 && r.status < 300) (item.index ? result.indexed++ : result.deleted++);
>         else bad.push(r);
>       }
>       if (bad.length > 0) throw new Error(`bulk had failures: ${JSON.stringify(bad[0])}`); // ROLLBACK below: events stay pending
>     }
>
>     await tx.query(`UPDATE search_outbox SET processed_at = now() WHERE id = ANY($1)`, [events.map((e) => e.id)]);
>     await tx.query("COMMIT");
>     return result;
>   } catch (err) {
>     await tx.query("ROLLBACK");
>     throw err;
>   } finally {
>     tx.release();
>   }
> }
>
> // Lag = how long the oldest unprocessed event has been waiting
> export async function outboxLag(pool: pg.Pool) {
>   const { rows } = await pool.query<{ pending: string; oldest_seconds: number }>(
>     `SELECT count(*) AS pending,
>             COALESCE(EXTRACT(EPOCH FROM now() - min(created_at)), 0)::float8 AS oldest_seconds
>      FROM search_outbox WHERE processed_at IS NULL`);
>   return { pending: Number(rows[0]!.pending), oldestSeconds: rows[0]!.oldest_seconds };
> }
> ```

Real run against Postgres 18.7 and Elasticsearch 9.5.7 (12 jobs seeded):

| Step | Result |
|---|---|
| 12 inserts before any worker ran | `pending: 12` (the outbox buffers while no worker runs) |
| batch 1 | `events: 12, indexed: 12`, ES count 12 |
| two quick `UPDATE`s to `job_101` | 2 events, **1** indexed (collapsed), ES `_version 14`, `salaryMax 115000` |
| replay of the previous version straight to ES | **409** `version_conflict_engine_exception`, document unchanged |
| mark all 14 events pending again, run the worker | `indexed: 0, staleSkipped: 12`, count still 12 (a full replay is harmless) |
| `DELETE FROM jobs WHERE id='job_110'` | delete event, `deleted: 1`, `exists` false, count 11 |

If the worker crashes after the bulk but before `COMMIT`, the same events are processed again later; every item comes back 409 and nothing changes (reasoned from the full-replay row above; a real crash wasn't simulated). That is at-least-once delivery with an idempotent consumer.

### 5. Deletes need versions too #level/senior
A plain delete (no version) removes the document but leaves nothing to stop a late "upsert" from bringing it back. So deletes also carry an external version, higher than any earlier write. Elasticsearch keeps the version of a deleted document for a while: `index.gc_deletes` is "the length of time that a deleted document's version number remains available for further versioned operations. Defaults to `60s`."[^4]

Observed on 9.5.7: right after deleting `job_110`, replaying its old upsert (version 1) returned **409**. After about 82 seconds the same replay returned `201 created` and the deleted job was back.

> [!warning] A "deleted" document can return after `gc_deletes`
> Replays are safe only for roughly the first minute after a delete. A very late retry can resurrect the job. The nightly repair job (below) removes such ghosts, and keeping outbox events short-lived (process them in seconds, don't replay old ones) shrinks the risk.

For the job board a closed job is **not** deleted: its `status` becomes `closed` and the document stays, filtered out at query time. Real deletes are for rows removed from Postgres.

### 6. The bulk helper: backfills and the nightly repair
The JS client's bulk helper batches, retries and reports; its options include `datasource`, `onDocument`, `onDrop`, `flushBytes` (default 5 MB), `concurrency` (default 5) and `refreshOnCompletion`.[^5] `onDocument` returns the action; for `index` the datasource item itself becomes the document body, so the version can't ride inside the document (the strict mapping would reject a `version` field). The repair job keeps versions in a side `Map`.

A `datasource` must be an array, a stream or an **async** generator; a plain generator function is rejected by the types.

> [!example]- `apps/api/src/search/repair.ts`: re-send everything, remove orphans
> ```ts
> import pg from "pg";
> import { client, JOBS_ALIAS } from "./client.js";
> import { JOB_SELECT, toSearchDoc, type JobRow } from "./sync-doc.js";
>
> export async function repair(pool: pg.Pool) {
>   const versions = new Map<string, number>(); // the helper sends the datasource item as the document, so versions travel on the side
>
>   async function* rows() {
>     let last = "";
>     for (;;) {
>       // keyset pagination: no OFFSET, stable while rows change
>       const { rows } = await pool.query<JobRow>(`${JOB_SELECT} WHERE j.id > $1 ORDER BY j.id LIMIT 500`, [last]);
>       if (rows.length === 0) return;
>       for (const r of rows) { versions.set(r.id, Number(r.version)); yield toSearchDoc(r); }
>       last = rows[rows.length - 1]!.id;
>     }
>   }
>
>   const stats = { conflictsIgnored: 0, dropped: 0 };
>   const res = await client.helpers.bulk({
>     datasource: rows(),
>     onDocument(doc) {
>       return { index: { _index: JOBS_ALIAS, _id: doc.id, version: versions.get(doc.id)!, version_type: "external" } };
>     },
>     onDrop(d) {
>       // 409 = Elasticsearch already has this version or newer: exactly what a healthy index answers
>       if (d.status === 409) stats.conflictsIgnored++; else stats.dropped++;
>     },
>     refreshOnCompletion: true,
>   });
>
>   // Orphans: ids in Elasticsearch that Postgres no longer has (a delete event that was lost)
>   const orphans: string[] = [];
>   for await (const hit of client.helpers.scrollSearch({ index: JOBS_ALIAS, size: 500, _source: false, query: { match_all: {} } })) {
>     const ids = hit.body.hits.hits.map((h) => h._id as string);
>     if (ids.length === 0) continue;
>     const { rows: known } = await pool.query<{ id: string }>(`SELECT id FROM jobs WHERE id = ANY($1)`, [ids]); // re-check right before deleting
>     const knownSet = new Set(known.map((k) => k.id));
>     for (const id of ids) if (!knownSet.has(id)) orphans.push(id);
>   }
>   let deleted = 0;
>   if (orphans.length > 0) {
>     const del = await client.bulk({ operations: orphans.map((id) => ({ delete: { _index: JOBS_ALIAS, _id: id } })), refresh: true });
>     deleted = del.items.filter((i) => i.delete?.status === 200).length;
>   }
>   return { sent: res.total, successful: res.successful, ...stats, orphansDeleted: deleted };
> }
> ```

The repair is the safety net for everything the outbox can't promise (a manual `UPDATE` with the trigger off, a lost event, a bug). We broke the index three ways, then ran it:

| Damage | Repair result |
|---|---|
| healthy index | `sent 11, successful 0, conflictsIgnored 11` (nothing to fix is the normal case) |
| `job_103` deleted straight in ES | re-created at `_version 16` |
| `job_103` changed in Postgres with the outbox trigger disabled | the new title `Data Engineer (Platform)` arrived with it |
| ghost document `job_999` that Postgres doesn't have | `orphansDeleted: 1` |

After the damage the repair run reported `successful 1, conflictsIgnored 10, orphansDeleted 1`.

> [!warning] A document deleted by hand can block the repair
> Deleting a document directly in Elasticsearch (an *internal* delete) leaves a deleted-version marker at the old version + 1. With the first schema (`version = version + 1`) the repair sent exactly that number, got 409 and could not restore `job_103`.
> The table-wide sequence worked on the first try, but only because Postgres's next number (16) happened to be higher than the marker. On a second round the sequence value was **equal** to the marker (17), the repair got 409 again, and `job_103` stayed missing. Writing that one document with `version_type=external_gte` returned `201 created`.
> So: don't delete documents by hand in a synced index; if you must, restore them with `external_gte` (equal versions allowed).

### 7. Measuring lag #level/mid
Two numbers matter. **Outbox lag**: how old the oldest unprocessed event is. **Search lag**: Postgres commit to "visible in search", which adds the worker's polling interval and Elasticsearch's refresh (1 second by default, see [[Elasticsearch Overview]]).

```ts
// apps/api/src/search/sync-worker.ts
const lag = await outboxLag(pool);   // { pending: 2, oldestSeconds: 0.0014 } right after two updates
```
Alert when `oldestSeconds` stays above, say, 60 and the `pending` count keeps growing. The real runs above showed `pending: 12` before the first batch and `pending: 0, oldestSeconds: 0` right after.

> [!ai] Added context, not from a source
> The 60-second threshold and the polling interval of one second are my defaults for this example, not recommendations from the docs. Tune them from how fresh the search page must feel. See [[System Design Observability]] for alerting on queue age.

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| Postgres is the truth and search is a copy | Elasticsearch is the only store for that data (then it needs its own backups) |
| losing an update or resurrecting a deleted job is unacceptable | a few minutes of staleness and a nightly full reindex are enough: skip the worker |
| several writers (API, admin scripts, migrations) change jobs | one batch import is the only writer |

## Gotchas

> [!warning] Don't reuse ids or reset versions
> If a job id is deleted and re-created with a lower version than Elasticsearch remembers, the new row looks stale and is skipped (409). Keep ids unique and the version monotonic (one sequence).

> [!warning] A bulk request can succeed while items fail
> Check every item's `status`, as `processBatch` does. Treating HTTP 200 as success hides partial failures.

> [!warning] Strict mapping rejects unknown columns
> `jobs-v1` has `dynamic: strict`. Adding a column to Postgres and to `toSearchDoc` without updating the mapping makes every upsert fail until the mapping changes (new field: update in place; anything else: [[Elasticsearch Aliases and Reindexing]]).

> [!ai] Added context, not from a source
> I would not use `refresh=wait_for` on the worker's bulk calls: each batch would then wait for a refresh. The worker already tolerates a second of delay, so let documents become searchable on the normal refresh. Use `wait_for` only where a user must see their own write (see [[Elasticsearch Documents and Indexing]]). Not benchmarked here.

## Check yourself

> [!question]- Why does the worker read the job row again instead of using the event's payload?
> Events can arrive late, twice or out of order. The current row is always the latest truth, and its version is the one sent to Elasticsearch, so a late event can't write old data.

> [!question]- An old event is replayed after a newer write. What happens, and is that an error?
> Elasticsearch answers 409 `version conflict` because the supplied version isn't higher than the stored one. The worker counts it as success: a newer version is already there.

> [!question]- Why must deletes carry a version, and what is the catch?
> Without one, a late upsert could bring the job back. With one, Elasticsearch remembers the deleted version for `index.gc_deletes` (60s by default); after that a very old replay can resurrect the document, so the nightly repair removes ghosts.

## Related

[[_Elasticsearch|Elasticsearch]] · [[System Design Search]] (the design) · [[System Design Queues and Events]] (outbox, at-least-once) · [[System Design Idempotency and Rate Limiting]] · [[System Design Consistency and CAP]] (why a copy lags) · [[Elasticsearch Documents and Indexing]] · [[Elasticsearch Aliases and Reindexing]] · [[Elasticsearch Node.js Client]] · [[_SQL|SQL]] · [[_Job Board|Job Board]]

> [!ai] Verified (2026-12-01, Elasticsearch 9.5.7, PostgreSQL 18.7, `@elastic/elasticsearch` 9.5.1, `pg` 8.23)
> **Both sides were run.** A throwaway PostgreSQL 18.7 server (initdb in the scratch folder, port 54329, database `jobboard`) with `companies`, `jobs`, `search_outbox`, the sequence and both triggers; the 12 seed jobs inserted; the TypeScript worker and repair ran against it and against the scratch index `c-jobs-sync-v1` (alias `c-jobs-sync`, deleted afterwards, Postgres stopped and removed).
> - **Elasticsearch:** external versions: 201, 409 (older), 409 (equal), `updated`, `external_gte` equal accepted, delete with an older version rejected (409), delete with a higher version accepted; a stale write against a deleted document: 409 right after the delete and `201 created` after about 82 s.
> - **Worker:** the table above (12 and 14 events, collapse, replay, delete); `tsc --noEmit` passes for `sync-doc.ts`, `sync-worker.ts`, `repair.ts`.
> - **Repair:** healthy run, then the three-way breakage, with the real counts quoted; the per-row-counter failure, and the sequence's equal-version failure on a second round (fixed per document with `external_gte`).
>
> **Not run:** a crash between the bulk call and `COMMIT` (only the equivalent full replay), multiple workers at once (the `SKIP LOCKED` claim is from Postgres behaviour I did not test here), Elasticsearch being down mid-batch, backlog of millions of events, CDC tools, the bulk helper's retry on `429`.

[^1]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `api-reference.md` (index API, "Versioning"); es reference `rest-apis/optimistic-concurrency-control.md`
[^2]: [[src 2026-12-01 elasticsearch docs]]: docs-content `deploy-manage/production-guidance/optimize-performance/indexing-speed.md` ("Use auto-generated ids")
[^3]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `api-reference.md` (`client.index`, "Versioning")
[^4]: [[src 2026-12-01 elasticsearch docs]]: es reference `index-settings/index-modules.md` (`index.gc_deletes`)
[^5]: [[src 2026-12-01 elasticsearch docs]]: elasticsearch-js `reference/client-helpers.md` (bulk helper)

> [!lesson-nav] Elasticsearch · 14 of 15
> [[Elasticsearch Aliases and Reindexing|← Previous]] · [[_Elasticsearch|Topic map]] · [[Elasticsearch Shards Replicas and Scaling|Next → Shards Replicas and Scaling]]
