---
type: scenario
status: draft
sources: ["[[src 2026-11-29 system-design docs]]", "[[src 2026-11-29 system-design scenario docs]]"]
topics: ["[[_System Design|System Design]]"]
uses: ["[[_PostgreSQL|PostgreSQL]]", "[[_Node Backend|Node Backend]]", "Resend (no topic yet)"]
level: mid
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [Job alert emails, Design a notification system, Daily digest emails, Email fan-out scenario]
tags: [scenario, system-design, queues, idempotency, rate-limiting, email]
---

# System Design Scenario - Daily Job Alert Emails

> [!abstract] In one breath
> Every morning, a quarter of a million candidates should get one email with yesterday's matching jobs: never two, never zero, and never faster than the email provider allows. You plan the whole day in **one transaction**, queue it as **fixed batches of 100** in Postgres, and let workers send each batch with a **stable idempotency key**, a **lease**, **paced** requests and **jittered retries**.
> It trains: envelope math, a queue with at-least-once delivery, idempotency keys, rate limits, and dead letters.

## The situation

> [!quote] The ask
> "Candidates on our job board can save a search, like 'Go engineer in Berlin'. Product wants a daily email at 7 a.m. with the new jobs that match.
> We have about 300,000 saved searches. Our email provider is Resend. How would you design it? What happens when a worker crashes halfway, or the provider starts returning errors?"

- **What exists today:** the [[_Job Board|Job Board]] monorepo: a Hono API on Node, one PostgreSQL primary, ~200,000 open jobs with a full-text `search` column ([[System Design Search]]). No queue broker.
- **What "done" means:**
  - every candidate with at least one match gets **exactly one** digest per day, including after crashes and retries;
  - the whole run finishes well before 7 a.m. and never trips the provider's rate limit for long;
  - an email that can never be sent ends up somewhere a human can see it, instead of retrying forever.
- **Constraints:** a small team, so no new infrastructure unless the numbers demand it. Shared provider limits: transactional emails (application receipts) must keep working during the run.

## Questions to ask first

| Question | Why it matters | We assume |
|---|---|---|
| Daily digest, or an email per new job? | Per-job alerts multiply volume by matches per day | Daily digest; "instant alerts" is a follow-up |
| One time zone? | Sending "at 7 a.m. local" turns one run into 24 | One country, one time zone |
| How fresh must matches be? | Decides when we snapshot the jobs | Jobs posted yesterday (00:00–24:00) |
| Which provider limits apply to us? | They set the floor on run time | Resend defaults (below) |
| Is a duplicate email worse than a missing one? | Picks at-most-once vs at-least-once + dedupe | Both are bugs; a duplicate is a support ticket, a missing one is a lost hire |

## The numbers

NALSD says do the arithmetic before the boxes, rounding up so we "don't prematurely hit a limit".[^1]

```text
saved searches        300,000          assumption from the ask
with ≥ 1 match        ~250,000         measured on generated data: 83 % (the "rust" searches match nothing)
provider limit        10 requests/s    Resend default, "per team", across all API keys
one email per call    250,000 / 10     = 25,000 s  ≈ 7 hours   ✗ misses 7 a.m. and starves receipts
batch of 100 per call 2,500 / 10       = 250 s     ≈ 4 minutes ✓
digest rows per day   ~170 MB          measured: 250,000 rows with a frozen 10-job snapshot each
```

Resend's default is "10 requests per second per team", and going over returns **429**.[^2] Its batch endpoint "permits you to send up to 100 emails in a single API call".[^3]
**The batch endpoint is the design.** Without it, no number of workers helps: the limit is per team, not per worker.

> [!tip] The same math on another provider
> Amazon SES limits **messages** per second and per rolling 24 hours, and recommends one `SendEmail` call per recipient.[^4] There, batching doesn't help; you ask for a higher sending rate instead. Read your provider's limits before choosing the shape.

## The options

```mermaid
flowchart TD
  P["300k saved searches,<br/>1 digest each per day"] --> A["A · one cron script<br/>sends in a loop"]
  P --> B["B · broker queue<br/>(SQS, RabbitMQ) + outbox"]
  P --> C["C · provider's marketing<br/>broadcasts"]
  P --> D["D · instant email<br/>per new job"]
  P --> E["E · Postgres queue of<br/>fixed batches + workers"]
  E --> W["✓ chosen"]
```
*Five honest ways to send the digest. Only E is built here; the table says why it wins at these numbers.*

| Option | How it works (1 line) | Good at | Breaks when | Verdict |
|---|---|---|---|---|
| **A · Cron loop** | One script queries matches and sends, user by user | Simplest possible; one file | It crashes at user 140,000: rerun resends to the first 140,000 or needs hand-made bookkeeping; one process, no parallel recovery | ✗ |
| **B · Broker queue + outbox** | Planner publishes one message per batch to SQS; consumers send | Standard queues handle "a nearly unlimited number of API calls per second"[^5]; built-in visibility timeout and DLQ | A new system to run; it's still at-least-once, so we need idempotency anyway; publishing safely from Postgres needs an outbox[^6] | ✗ worth it at 100× |
| **C · Marketing broadcasts** | Push contacts and segments to the provider, send a broadcast | Unsubscribes, list hygiene and sending handled for you | Each candidate's email is different (their own matches), so we'd sync 250k personalized payloads daily anyway | ✗ wrong fit |
| **D · Instant per-job alerts** | On each new job, find matching searches, email each | Freshest possible | ~7,000 new jobs/day × matches per job = several emails per candidate per day; spammy and far more volume | ✗ different product |
| **E · Postgres queue of fixed batches** | Plan the day in one transaction; workers claim batches with `SKIP LOCKED`, send with a stable key | No new infrastructure; plan and queue commit atomically; dedupe is a primary key | Postgres becomes the queue too; at much higher volume a broker is cheaper to scale | ✓ chosen |

**Why E:**
- **The bottleneck is the provider, not the queue.** At 2,500 requests a day, a table with an index is plenty, and "no new infrastructure" was a constraint.
- **Planning is a database job.** Matching searches to jobs is a SQL query, so writing the plan into the same database means it commits all-or-nothing, with no outbox needed.
- **Duplicates are solved by keys, not by the queue.** Every option is at-least-once; E keeps the dedupe in one primary key and one header.

## Thinking it through

1. **We notice** the provider limit is per team, **which means** more workers don't send faster, **so we** send batches of 100 and pace all workers to a shared budget.
2. **We notice** cron can fire twice or someone reruns it, **which means** the planner itself must be idempotent, **so** it claims the day with `INSERT … ON CONFLICT DO NOTHING`[^7] and plans everything in that same transaction.
3. **If** a worker crashes after the provider sent a batch but before we marked it sent, **the batch runs again**: queues are at-least-once.[^8] **So** every send carries an `Idempotency-Key`; Resend then returns the same response "without actually sending the email again".[^9]
4. **If** workers grouped emails into batches on the fly, **a retry could regroup them**, so the same emails would go out under a new key. **So** the planner fixes each email's batch number, and the key is `job-alert/<date>/<batch>`, in Resend's suggested `<event-type>/<entity-id>` shape.[^9]
5. **If** the email body were rendered at send time, **an employer editing a title between two attempts** changes the payload, and Resend answers `409 invalid_idempotent_request`.[^9] **So** the planner freezes each digest's job titles into the row.
6. **We notice** a worker can die holding a batch, **which means** the batch needs a timeout on ownership, **so** a claim is a **lease** (`leased_until`), like an SQS visibility timeout.[^8] The lease must outlast the HTTP timeout, or two live workers send the same batch.
7. **We notice** errors differ: 429 means "slow down", 5xx and timeouts are transient, 400 never succeeds. **So** 429 waits `retry-after` without spending an attempt, transient errors back off with full jitter,[^10] and permanent ones go straight to `dead`, our dead-letter state.[^11]
8. **We notice** Resend keeps keys for 24 hours,[^9] **which means** a batch retried the next day could send twice, **so** anything still pending from a past day expires to `dead`. Yesterday's jobs are stale news anyway.
9. **We notice** every server's cron at exactly 06:00 is a self-made spike, **so** the scheduler adds jitter, as AWS does for "all timers, periodic jobs, and other delayed work".[^10]

## The plan

```mermaid
flowchart TB
  S1["1 · tables<br/>runs, batches, deliveries"] --> S2["2 · planner<br/>one transaction per day"]
  S2 --> S3["3 · claim with a lease<br/>SKIP LOCKED"]
  S3 --> S4["4 · send with a stable key"]
  S4 --> S5["5 · settle: sent, retry, dead"]
  S5 --> S6["6 · pace + run 2 workers"]
```
*Data first, because every later step's safety comes from a primary key or a frozen row.*

**Where the code goes:**

```text
job-board/
├─ packages/db/migrations/
│  └─ 0014_job_alerts.sql            # alerts, digest_runs, alert_batches, alert_deliveries
└─ apps/api/src/workers/alerts/
   ├─ plan-digests.ts                # cron at ~06:00: plans one day, then exits
   └─ send-digests.ts                # long-running workers: claim, send, settle
```

| File | Its job | Why it lives there |
|---|---|---|
| `packages/db/migrations/0014_job_alerts.sql` | The queue tables and their keys | Every app that touches the DB shares migrations from `packages/db` |
| `apps/api/src/workers/alerts/plan-digests.ts` | Match searches to jobs, write the day's batches | Runs once per day; next to the worker that consumes its output |
| `apps/api/src/workers/alerts/send-digests.ts` | Send batches safely | A separate process from the HTTP API, so a slow provider never ties up request handlers |

> [!ai] Queries are raw SQL here
> The monorepo's real queries live in `packages/db` with [[_Drizzle ORM|Drizzle ORM]]. This note uses raw SQL through `pg` so the locking and conflict clauses are visible.

## Build it, step by step

### Step 1: the tables · `packages/db/migrations/0014_job_alerts.sql`

**Why this step:** each safety rule in "Thinking it through" is one key or one column.

**Pattern:** a queue row needs a state, a retry clock and an owner
```sql
status       text,          -- pending | sent | dead
attempts     int,           -- how many times we tried
available_at timestamptz,   -- backoff: invisible until then
leased_until timestamptz    -- who owns it, and for how long
```

**Here** (the queue part; full file below)
```sql
CREATE TABLE digest_runs (digest_date date PRIMARY KEY);   -- claiming a day = the planner's idempotency key

CREATE TABLE alert_batches (                    -- one row per provider request (≤ 100 emails)
  digest_date date NOT NULL REFERENCES digest_runs,
  batch_no    int  NOT NULL,
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'dead')),
  attempts    int  NOT NULL DEFAULT 0,
  available_at timestamptz NOT NULL DEFAULT now(),
  leased_until timestamptz,                     -- a worker owns it until then
  last_error  text,
  PRIMARY KEY (digest_date, batch_no)           -- (date, batch) is also the Idempotency-Key
);

CREATE TABLE alert_deliveries (                 -- one row per email
  digest_date date NOT NULL, alert_id bigint NOT NULL, batch_no int NOT NULL,
  items jsonb NOT NULL,                         -- frozen [{id, title}]: retries send the same body
  PRIMARY KEY (digest_date, alert_id)           -- at most one digest per saved search per day
);
```

**Check:** inserting a second delivery for the same alert and day fails with a unique violation.

> [!example]- Full code: `packages/db/migrations/0014_job_alerts.sql`
> ```sql
> -- jobs: the slice of the job board's table this scenario needs (search column from System Design Search)
> CREATE TABLE jobs (
>   id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
>   title      text NOT NULL,
>   location   text NOT NULL,
>   status     text NOT NULL DEFAULT 'open',
>   posted_at  timestamptz NOT NULL,
>   search     tsvector GENERATED ALWAYS AS (to_tsvector('english', title)) STORED
> );
> CREATE INDEX jobs_search_idx ON jobs USING gin (search);
> CREATE INDEX jobs_posted_idx ON jobs (posted_at) WHERE status = 'open';
>
> -- a candidate's saved search: "email me new Go jobs in Berlin"
> CREATE TABLE job_alerts (
>   id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
>   user_id   bigint  NOT NULL,
>   email     text    NOT NULL,
>   query     text    NOT NULL,            -- what the candidate typed, fed to websearch_to_tsquery
>   location  text,                        -- NULL = anywhere
>   active    boolean NOT NULL DEFAULT true -- false after one-click unsubscribe
> );
>
> -- one row per day: claiming it is the planner's idempotency key
> CREATE TABLE digest_runs (
>   digest_date date PRIMARY KEY,
>   planned_at  timestamptz NOT NULL DEFAULT now()
> );
>
> -- the queue: one row per provider request (up to 100 emails)
> CREATE TABLE alert_batches (
>   digest_date  date NOT NULL REFERENCES digest_runs,
>   batch_no     int  NOT NULL,
>   status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'dead')),
>   attempts     int  NOT NULL DEFAULT 0,
>   available_at timestamptz NOT NULL DEFAULT now(), -- backoff: hidden until then
>   leased_until timestamptz,                        -- a worker owns it until then (visibility timeout)
>   last_error   text,
>   sent_at      timestamptz,
>   PRIMARY KEY (digest_date, batch_no)
> );
> CREATE INDEX alert_batches_ready_idx ON alert_batches (available_at) WHERE status = 'pending';
>
> -- one row per email: its batch and a frozen snapshot of what it will say
> CREATE TABLE alert_deliveries (
>   digest_date date   NOT NULL,
>   alert_id    bigint NOT NULL REFERENCES job_alerts,
>   batch_no    int    NOT NULL,
>   items       jsonb  NOT NULL,             -- [{id, title}] frozen at plan time, so every retry sends the same body
>   PRIMARY KEY (digest_date, alert_id),     -- at most one digest per alert per day
>   FOREIGN KEY (digest_date, batch_no) REFERENCES alert_batches DEFERRABLE INITIALLY DEFERRED
> );
> ```

### Step 2: the planner · `apps/api/src/workers/alerts/plan-digests.ts`

**Why this step:** the plan must be all-or-nothing and safe to run twice.

**Pattern:** claim, then do the work, in one transaction
```sql
BEGIN;
INSERT INTO digest_runs (digest_date) VALUES ($1) ON CONFLICT DO NOTHING RETURNING digest_date;
-- 0 rows → already planned: ROLLBACK and exit
-- 1 row  → insert all deliveries and batches, then COMMIT
```
It's the same claim trick as the idempotency-key table in [[System Design Idempotency and Rate Limiting]].

**Here** (the matching insert)
```sql
INSERT INTO alert_deliveries (digest_date, alert_id, batch_no, items)
SELECT $1::date, a.id,
       ((row_number() OVER (ORDER BY a.id)) - 1) / 100,   -- each email's batch is fixed now
       m.items
FROM job_alerts a
CROSS JOIN LATERAL (                                     -- per alert: its 10 newest matches
  SELECT jsonb_agg(jsonb_build_object('id', j.id, 'title', j.title) ORDER BY j.posted_at DESC) AS items
  FROM (SELECT id, title, posted_at FROM jobs
        WHERE status = 'open'
          AND posted_at >= $1::date - 1 AND posted_at < $1::date        -- yesterday only
          AND search @@ websearch_to_tsquery('english', a.query)
          AND (a.location IS NULL OR jobs.location = a.location)
        ORDER BY posted_at DESC LIMIT 10) j
) m
WHERE a.active AND m.items IS NOT NULL;                  -- no matches → no email
```
Then one more insert creates a batch row per distinct `batch_no`, and the transaction commits.

**Check:** the second run returns `{ planned: false }` and adds nothing. With 300,000 alerts and 200,000 jobs the planner wrote 250,000 deliveries and 2,500 batches in 1.6 s.

> [!example]- Full code: `apps/api/src/workers/alerts/plan-digests.ts`
> ```ts
> import pg from "pg"
>
> export const BATCH_SIZE = 100 // Resend's batch endpoint takes up to 100 emails per call
>
> // Plans one day's digests in ONE transaction: all batches exist, or none do.
> export async function planDigests(db: pg.Pool, digestDate: string) {
>   const client = await db.connect()
>   try {
>     await client.query("BEGIN")
>     // claim the day; a second run (cron fired twice, someone re-ran it) gets 0 rows and stops
>     const claimed = await client.query(
>       "INSERT INTO digest_runs (digest_date) VALUES ($1) ON CONFLICT DO NOTHING RETURNING digest_date",
>       [digestDate],
>     )
>     if (claimed.rowCount === 0) {
>       await client.query("ROLLBACK")
>       return { planned: false as const }
>     }
>     // match each active alert against yesterday's new jobs, keep the 10 newest, freeze titles
>     const deliveries = await client.query(
>       `INSERT INTO alert_deliveries (digest_date, alert_id, batch_no, items)
>        SELECT $1::date, a.id,
>               ((row_number() OVER (ORDER BY a.id)) - 1) / ${BATCH_SIZE},  -- fixed batch number per email
>               m.items
>        FROM job_alerts a
>        CROSS JOIN LATERAL (
>          SELECT jsonb_agg(jsonb_build_object('id', j.id, 'title', j.title) ORDER BY j.posted_at DESC) AS items
>          FROM (SELECT id, title, posted_at FROM jobs
>                WHERE status = 'open'
>                  AND posted_at >= $1::date - 1 AND posted_at < $1::date       -- yesterday's jobs
>                  AND search @@ websearch_to_tsquery('english', a.query)       -- GIN index
>                  AND (a.location IS NULL OR jobs.location = a.location)
>                ORDER BY posted_at DESC LIMIT 10) j
>        ) m
>        WHERE a.active AND m.items IS NOT NULL                                 -- no matches → no email`,
>       [digestDate],
>     )
>     const batches = await client.query(
>       `INSERT INTO alert_batches (digest_date, batch_no)
>        SELECT DISTINCT digest_date, batch_no FROM alert_deliveries WHERE digest_date = $1`,
>       [digestDate],
>     )
>     await client.query("COMMIT")
>     return { planned: true as const, emails: deliveries.rowCount ?? 0, batches: batches.rowCount ?? 0 }
>   } catch (err) {
>     await client.query("ROLLBACK")
>     throw err
>   } finally {
>     client.release()
>   }
> }
>
> // cron entry point: `node src/plan-digests.ts 2026-11-30`
> if (import.meta.main) {
>   const db = new pg.Pool({ connectionString: process.env.DATABASE_URL })
>   const day = process.argv[2] ?? new Date().toISOString().slice(0, 10)
>   console.log(JSON.stringify(await planDigests(db, day)))
>   await db.end()
> }
> ```

### Step 3: claim a batch with a lease · `send-digests.ts`

**Why this step:** several workers must take different batches, and a dead worker's batch must come back.

**Pattern:** `SKIP LOCKED` picks a row nobody else is touching;[^12] the lease is our visibility timeout[^8]
```sql
UPDATE alert_batches b
SET leased_until = now() + make_interval(secs => $1), attempts = attempts + 1
WHERE (b.digest_date, b.batch_no) = (
  SELECT digest_date, batch_no FROM alert_batches
  WHERE status = 'pending' AND available_at <= now()
    AND (leased_until IS NULL OR leased_until < now())   -- free, or its worker died
  ORDER BY digest_date, batch_no
  LIMIT 1 FOR UPDATE SKIP LOCKED)
RETURNING digest_date::text AS day, batch_no, attempts;
```
The claim commits at once, so no transaction stays open during the HTTP call. A worker that dies leaves `leased_until` behind; after it passes, another worker claims the batch.

**Check:** in the test, a worker was killed with `SIGKILL` at 4 s, and another worker sent the batch it was holding.

### Step 4: send with a stable key · `send-digests.ts`

**Why this step:** this is where "never two" is decided.

**Pattern:** the key names the work, not the attempt
```ts
headers: { "idempotency-key": `job-alert/${day}/${batchNo}` }   // same batch → same key on every retry
```

**Here**
```ts
res = await fetch(`${RESEND_URL}/emails/batch`, {
  method: "POST",
  headers: {
    authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    "content-type": "application/json",
    "idempotency-key": `job-alert/${b.day}/${b.batch_no}`,
  },
  body: JSON.stringify(emails),            // built from frozen rows, ordered by alert_id: byte-identical on retry
  signal: AbortSignal.timeout(TIMEOUT_MS), // a hung call must not hold the lease forever
})
```
Each email carries `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`. Gmail and Yahoo require that for senders of more than 5,000 messages a day.[^13]

```mermaid
sequenceDiagram
  participant W1 as Worker 1
  participant DB as Postgres
  participant R as Resend
  participant W2 as Worker 2
  W1->>DB: claim batch 12 (lease 60 s)
  W1->>R: POST /emails/batch, key job-alert/…/12
  R-->>R: sends 100 emails
  Note over W1: crashes before "mark sent"
  W2->>DB: claim batch 12 (lease expired)
  W2->>R: same body, same key
  R-->>W2: 200, same response, nothing re-sent
  W2->>DB: status = sent
```
*The crash window between "provider sent" and "we recorded it" is closed by the provider's key check, not by our database.*[^9]

### Step 5: settle the outcome · `send-digests.ts`

**Why this step:** each error class needs a different reaction, and a poison batch must stop.

| Response | Meaning (Resend) | We do |
|---|---|---|
| 200 | sent, or a replay of the first send | `status = 'sent'` |
| 429 | "Too many requests"[^14] | wait `retry-after`, give the attempt back |
| 500, 503, timeout, reset | transient: "Try the request again later"[^14] | full-jitter backoff, attempt counts |
| 409 `concurrent_idempotent_requests` | the same key is still in flight; "safe to retry this request later"[^9] | backoff, retry |
| 409 `invalid_idempotent_request` | same key, different body: "Retrying this request is useless"[^9] | `dead` (it's our bug) |
| 400 / 401 / 403 / 422 | validation or auth[^14] | `dead` at once |
| any retryable error on attempt 6 | it's not getting better | `dead` |

**Here** (the retry branch)
```sql
UPDATE alert_batches SET leased_until = NULL, last_error = $3,
  available_at = now() + make_interval(secs => $4),  -- hidden until the backoff ends
  attempts = attempts - $5                           -- 1 for a 429: pacing isn't failure
WHERE digest_date = $1 AND batch_no = $2
  AND status = 'pending';                            -- a late, slow worker can never undo 'sent'
```

```mermaid
stateDiagram-v2
  [*] --> pending: planner
  pending --> leased: worker claims
  leased --> sent: 200
  leased --> pending: 429, 5xx, timeout (backoff)
  leased --> pending: lease expires (worker died)
  leased --> dead: 4xx, key mismatch, attempt 6
  pending --> dead: from a past day (expired)
  sent --> [*]
  dead --> [*]
```
*`leased` is `pending` with a future `leased_until`, not a separate status value.*

### Step 6: pace the workers · `send-digests.ts`

**Why this step:** two workers at full speed would hit 429 constantly and starve the API's own receipt emails, which share the team limit.[^2]

**Pattern:** each worker gets `limit ÷ workers`, as a token bucket of size 1
```ts
function pacer(perSec: number) {
  const gapMs = 1000 / perSec
  let next = 0
  return async () => {
    const wait = next - Date.now()
    if (wait > 0) await sleep(wait)              // too early: wait for our slot
    next = Math.max(Date.now(), next) + gapMs    // book the next slot
  }
}
```
In production, give the digest less than the whole budget (say 8 of 10 requests/s) and leave the rest for transactional mail. With several servers, a shared counter replaces the split, as the token-bucket warning in [[System Design Idempotency and Rate Limiting]] explains.

**Check:** with the pace deliberately set 4× too fast, the fake provider returned 314 × 429, and every email was still delivered exactly once.

> [!example]- Full code: `apps/api/src/workers/alerts/send-digests.ts`
> ```ts
> import pg from "pg"
>
> const env = (k: string, d: number) => Number(process.env[k] ?? d)
> const LEASE_SEC = env("LEASE_SEC", 60)           // must exceed the request timeout, or two workers send at once
> const TIMEOUT_MS = env("TIMEOUT_MS", 10_000)
> const MAX_ATTEMPTS = env("MAX_ATTEMPTS", 6)
> const PROVIDER_RPS = env("PROVIDER_RPS", 10)     // Resend default: 10 requests/s per team
> const WORKERS = env("WORKERS", 2)
> const RESEND_URL = process.env.RESEND_URL ?? "https://api.resend.com"
>
> // full jitter: wait a random time in [0, min(cap, base × 2^attempt)]
> const backoffSec = (attempt: number) => Math.random() * Math.min(300, 2 * 2 ** attempt)
> const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
>
> // a token bucket of size 1: at most one request every `gapMs`, no bursts
> function pacer(perSec: number) {
>   const gapMs = 1000 / perSec
>   let next = 0
>   return async () => {
>     const wait = next - Date.now()
>     if (wait > 0) await sleep(wait)
>     next = Math.max(Date.now(), next) + gapMs
>   }
> }
>
> // claim ONE ready batch; SKIP LOCKED lets parallel workers grab different rows without waiting
> const CLAIM = `
>   UPDATE alert_batches b
>   SET leased_until = now() + make_interval(secs => $1), attempts = attempts + 1
>   WHERE (b.digest_date, b.batch_no) = (
>     SELECT digest_date, batch_no FROM alert_batches
>     WHERE status = 'pending' AND available_at <= now()
>       AND (leased_until IS NULL OR leased_until < now())   -- free, or its worker died
>     ORDER BY digest_date, batch_no
>     LIMIT 1 FOR UPDATE SKIP LOCKED)
>   RETURNING digest_date::text AS day, batch_no, attempts`
>
> type Batch = { day: string; batch_no: number; attempts: number }
> type Outcome = { kind: "sent" } | { kind: "retry"; afterSec: number; error: string; free?: boolean } | { kind: "dead"; error: string }
>
> async function send(db: pg.Pool, b: Batch): Promise<Outcome> {
>   const rows = await db.query(
>     `SELECT a.email, d.items FROM alert_deliveries d JOIN job_alerts a ON a.id = d.alert_id
>      WHERE d.digest_date = $1 AND d.batch_no = $2 ORDER BY d.alert_id`, // stable order → identical body on retry
>     [b.day, b.batch_no],
>   )
>   const emails = rows.rows.map((r: { email: string; items: { id: number; title: string }[] }) => ({
>     from: "Job Board <alerts@jobboard.example>",
>     to: [r.email],
>     subject: `${r.items.length} new jobs for you`,
>     text: r.items.map((j) => `- ${j.title} https://jobboard.example/jobs/${j.id}`).join("\n"),
>     headers: {
>       "List-Unsubscribe": "<https://jobboard.example/unsubscribe>",   // RFC 8058 one-click
>       "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
>     },
>   }))
>   let res: Response
>   try {
>     res = await fetch(`${RESEND_URL}/emails/batch`, {
>       method: "POST",
>       headers: {
>         authorization: `Bearer ${process.env.RESEND_API_KEY ?? "re_test"}`,
>         "content-type": "application/json",
>         "idempotency-key": `job-alert/${b.day}/${b.batch_no}`,      // same batch → same key, forever
>       },
>       body: JSON.stringify(emails),
>       signal: AbortSignal.timeout(TIMEOUT_MS),
>     })
>   } catch (err) {
>     // timeout or dropped connection: the provider MAY have sent it; the key makes the retry safe
>     return { kind: "retry", afterSec: backoffSec(b.attempts), error: (err as Error).name }
>   }
>   if (res.ok) return { kind: "sent" }
>   const body = (await res.json().catch(() => ({}))) as { name?: string }
>   const error = `${res.status} ${body.name ?? ""}`.trim()
>   if (res.status === 429) {
>     const after = Number(res.headers.get("retry-after") ?? 1)
>     return { kind: "retry", afterSec: after, error, free: true }    // our pacing, not a failure: don't count it
>   }
>   if (res.status === 409 && body.name === "concurrent_idempotent_requests") return { kind: "retry", afterSec: backoffSec(b.attempts), error }
>   if (res.status >= 500) return { kind: "retry", afterSec: backoffSec(b.attempts), error }
>   return { kind: "dead", error }                                     // 400/401/403/409 mismatch/422: retrying won't help
> }
>
> async function settle(db: pg.Pool, b: Batch, o: Outcome) {
>   if (o.kind === "sent") {
>     await db.query(
>       "UPDATE alert_batches SET status = 'sent', sent_at = now(), leased_until = NULL WHERE digest_date = $1 AND batch_no = $2 AND status = 'pending'",
>       [b.day, b.batch_no])
>   } else if (o.kind === "dead" || (!o.free && b.attempts >= MAX_ATTEMPTS)) {
>     await db.query(
>       "UPDATE alert_batches SET status = 'dead', last_error = $3, leased_until = NULL WHERE digest_date = $1 AND batch_no = $2 AND status = 'pending'",
>       [b.day, b.batch_no, o.error])                                   // the dead-letter state: a human looks at it
>   } else {
>     await db.query(
>       `UPDATE alert_batches SET leased_until = NULL, last_error = $3,
>          available_at = now() + make_interval(secs => $4),
>          attempts = attempts - $5                                     -- 429s give the attempt back
>        WHERE digest_date = $1 AND batch_no = $2 AND status = 'pending'`,  // never undo a 'sent'
>       [b.day, b.batch_no, o.error, o.afterSec, o.free ? 1 : 0])
>   }
> }
>
> export async function runWorker(db: pg.Pool, { exitWhenIdle = false } = {}) {
>   const pace = pacer(PROVIDER_RPS / WORKERS)                         // each worker gets its share of the provider limit
>   // anything still pending from a past day is past Resend's 24 h idempotency window: stop, don't risk duplicates
>   await db.query(`UPDATE alert_batches SET status = 'dead', last_error = 'expired'
>                   WHERE status = 'pending' AND digest_date < current_date`)
>   for (;;) {
>     const claimed = await db.query<Batch>(CLAIM, [LEASE_SEC])
>     const b = claimed.rows[0]
>     if (!b) {
>       const left = await db.query("SELECT 1 FROM alert_batches WHERE status = 'pending' LIMIT 1")
>       if (exitWhenIdle && left.rowCount === 0) return
>       await sleep(500)                                                // nothing ready: poll again soon
>       continue
>     }
>     await pace()
>     await settle(db, b, await send(db, b))
>   }
> }
>
> if (import.meta.main) {
>   const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 })
>   await runWorker(db, { exitWhenIdle: process.env.EXIT_WHEN_IDLE === "1" })
>   await db.end()
> }
> ```

## Bad practices

| ✗ Don't | Why it hurts | ✓ Do instead |
|---|---|---|
| A new random key per attempt (or no key) | Every lost response becomes a duplicate. Our test: **1,600** candidates got 2–3 copies | Key = the work: `job-alert/<date>/<batch>` |
| Render the email at send time | A title edit between attempts changes the body → `409 invalid_idempotent_request`, and the batch dies | Freeze the content when planning |
| Group emails into batches inside the worker | A retry regroups them, so the same emails go out under new keys | Fix `batch_no` in the plan |
| Hold a DB transaction open across the HTTP call | One connection per in-flight send, and locks held for the provider's latency | Commit the claim as a lease, then call |
| Retry 400s and 422s | They never succeed and waste the shared rate budget | Classify: permanent → `dead` |
| Put the planner inside the API process with `setInterval` | Every API replica plans, at once, and a deploy kills a half-done run | One cron entry point, idempotent by `digest_runs` |

> [!warning]- The bad version, for contrast
> ```ts
> for (const batch of chunk(await loadMatches(), 100)) {      // groups recomputed on every run
>   await fetch(`${RESEND_URL}/emails/batch`, {
>     method: "POST",
>     headers: { "idempotency-key": crypto.randomUUID() },    // ✗ new key per attempt: the retry is a new send
>     body: JSON.stringify(batch.map(render)),                 // ✗ rendered now: differs on the next try
>   })
>   // ✗ no record of what was sent: a crash here means "rerun everything" or "skip everyone"
> }
> ```

## Supporting tools used

| Tool | What it does here | Learn it |
|---|---|---|
| PostgreSQL | Matches searches (full-text), holds the queue, enforces dedupe with primary keys | [[_PostgreSQL\|PostgreSQL]] |
| Node `fetch` + `AbortSignal.timeout` | The HTTP call with a hard timeout | [[_Node Backend\|Node Backend]] |
| Resend | The email provider: batch endpoint, idempotency keys, 10 req/s default | *no topic yet* |

## If they push further

> [!question]- "One bad address killed batch 35. What about the other 99 candidates?"
> In the test, a 400 on one address failed the whole batch, so 99 valid emails didn't go out (the fake rejects the whole batch; check how your provider treats one bad entry). Fixes: validate addresses at sign-up, and when a batch dies with a 400, split it into single sends (new keys `job-alert/<date>/<batch>/<alertId>`) so only the bad one stays dead.

> [!question]- "We grow 10×, to 3 million alerts."
> 25,000 batches at 10 requests/s is ~42 minutes: still before 7 a.m. Ask Resend for a higher limit (it "can be increased for trusted senders"[^2]) before adding machines. The delivery table grows to ~1.7 GB/day, so partition it by `digest_date` and drop old days ([[System Design Databases and Sharding]]). At 100×, move batches to a broker (option B).

> [!question]- "Send at 7 a.m. in each candidate's time zone."
> Plan per zone: `digest_runs` gets a `(digest_date, tz)` key and the batch key includes the zone. Cron runs hourly and plans whichever zones are at 06:00.

> [!question]- "How would you know it worked?"
> Golden signals for the run:[^15] batches `pending` (saturation), sent per minute (traffic), `dead` count and 429/5xx rate (errors), and the age of the oldest pending batch (latency). Page if any batch is still pending at 07:00, not on single 5xx errors. See [[System Design Observability]].

> [!question]- "Why not just make the worker exactly-once?"
> You can't across two systems: the provider can send and the response can still be lost. You get *effectively* once by making the receiver dedupe, which is what the key does.[^6]

## Say it in 30 seconds

> [!success] The answer, interview-ready
> The provider allows 10 requests a second per team, so 250k single sends take 7 hours, and batches of 100 take 4 minutes. That makes batching the design.
> A cron planner claims the day and writes every email and its fixed batch number in one Postgres transaction, so reruns are no-ops.
> Workers lease batches with `SKIP LOCKED`, send each with the idempotency key `job-alert/date/batch` and a frozen body, pace themselves under the limit, back off with jitter on 5xx, and move permanent failures to a dead state.
> At 100× volume I'd swap the table for a broker; the keys stay the same.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, Node 24.22.3, TypeScript 7.0.2, pg 8.23.1, @types/pg 8.23.1, @types/node 26.6.11)
> All files pass `tsc --strict` (with `erasableSyntaxOnly`), and Node ran the `.ts` files directly. Resend was **not** called: a local fake implemented its documented behaviour (10 req/s token bucket with 429 + `retry-after`, 24 h key replay, both 409s, 400 for a bad address), plus 5 % random 500s, 5 % "sent but the response was lost" and 5 % answers slower than the 1 s client timeout.
> - **Planner:** 20,000 alerts and 50,000 jobs → 16,667 deliveries in 167 batches in ~130 ms; the second run returned `{ planned: false }`. At 300,000 alerts and 200,000 jobs: 250,000 deliveries, 2,500 batches, 1.6 s, 170 MB table. `EXPLAIN` chose the `posted_at` index (only 7,000 rows in the window), not the GIN index.
> - **Workers (2, one killed with `SIGKILL` at 4 s, one replacement):** 166 batches sent, 1 dead (`400 validation_error`, the poison address), 16,567 recipients each got exactly 1 email, 0 duplicates; 17–21 replays (across three runs) were absorbed by the keys; one run showed a batch taken over from the killed worker's lease. ~27 s for 167 batches.
> - **429 path:** with workers paced at 40 req/s total, the fake returned 314–324 × 429, and still 0 duplicates.
> - **Bad version:** with keys ignored, **1,600** recipients got duplicates (up to 3 copies).
> - Not verified: Resend's real behaviour beyond its docs, the 10× and time-zone follow-ups, and the observability alerts.

## Related

[[_System Design|System Design]] · [[System Design Requirements and Estimates]] · [[System Design Queues and Events]] · [[System Design Idempotency and Rate Limiting]] · [[System Design Reliability Patterns]] · [[System Design Search]] · [[System Design Observability]] · [[System Design Interview Playbook]] · [[_Job Board|Job Board]]

[^1]: [[src 2026-11-29 system-design docs]]: SRE workbook ch. 12 (NALSD, Calculations)
[^2]: [[src 2026-11-29 system-design scenario docs]]: Resend usage limits (10 requests/s per team, 429, `retry-after`, increase on request)
[^3]: [[src 2026-11-29 system-design scenario docs]]: Resend batch (up to 100 emails per call, `Idempotency-Key` header)
[^4]: [[src 2026-11-29 system-design scenario docs]]: SES quotas (sending rate, rolling 24 h quota, one `SendEmail` per recipient)
[^5]: [[src 2026-11-29 system-design docs]]: SQS docs, standard queues
[^6]: [[src 2026-11-29 system-design docs]]: Outbox pattern ("a message consumer must be idempotent")
[^7]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs, INSERT (`ON CONFLICT`)
[^8]: [[src 2026-11-29 system-design docs]]: SQS docs, visibility timeout (at-least-once, message reappears)
[^9]: [[src 2026-11-29 system-design scenario docs]]: Resend idempotency (24 h, same response without re-sending, `<event-type>/<entity-id>`, both 409s)
[^10]: [[src 2026-11-29 system-design docs]]: AWS Builders' Library, "Timeouts, retries, and backoff with jitter" (jitter, periodic jobs)
[^11]: [[src 2026-11-29 system-design docs]]: SQS docs, dead-letter queues (`maxReceiveCount`)
[^12]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs, SELECT (`SKIP LOCKED`)
[^13]: [[src 2026-11-29 system-design scenario docs]]: Resend unsubscribe (RFC 8058, Gmail and Yahoo, 5,000 messages/day)
[^14]: [[src 2026-11-29 system-design scenario docs]]: Resend errors (400 `validation_error`, 429 `rate_limit_exceeded`, 500 `application_error`, 503 `service_unavailable`)
[^15]: [[src 2026-11-29 system-design docs]]: SRE book ch. 6 (Four Golden Signals)

> [!lesson-nav] System Design · 13 of 13
> [[System Design Interview Playbook|← Previous]] · [[_System Design|Topic map]] · [[_Rust|Next → Rust]]
