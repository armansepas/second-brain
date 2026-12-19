---
type: concept
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [Message queues, Async processing, Background jobs, Event-driven architecture, Transactional outbox, Dead-letter queue, At-least-once delivery]
tags: [system-design, queues, events, async, postgresql]
---

# System Design Queues and Events

> [!abstract] In one breath
> A **queue** lets the request do the must-have part now (save the application) and hand slow or flaky work (emails, search indexing, PDF parsing) to **workers** later. Queues deliver **at least once**, so workers must tolerate duplicates. **Events** go one step further: a service announces "this happened" and doesn't care who listens.

## The story

When a candidate clicks **Apply**, the API saves the application, emails the candidate, emails the employer, updates search counts and parses the CV.
Done inline, one slow email provider makes "Apply" take 8 seconds. If it fails, the user sees an error for an application that *was* saved.
Instead: save the row and an event in one transaction, return **201** in milliseconds, and let workers do the rest.

## The picture

```mermaid
sequenceDiagram
  participant C as Candidate
  participant API as API server
  participant DB as Postgres
  participant W as Worker
  participant E as Email provider
  C->>API: POST /applications
  API->>DB: one transaction: INSERT application + INSERT outbox event
  API-->>C: 201 Created (fast)
  W->>DB: claim event (FOR UPDATE SKIP LOCKED)
  W->>E: send "application received"
  alt sent
    W->>DB: mark processed
  else failed
    W->>DB: attempts + 1, retry later (backoff)
  end
```
*The user waits only for the database commit. Everything after is retried by workers, independently.*[^1]

## How it works

### 1. What a queue gives you

| Without a queue | With a queue |
|---|---|
| user waits for the slowest step | user waits for the commit only |
| an email outage fails the request | an email outage delays emails |
| traffic spikes hit every dependency at once | workers drain the backlog at their own pace |

The SQS docs list exactly these uses: "Decoupling live user requests from intensive background work" and "Allocating tasks to multiple worker nodes".[^2]

### 2. At-least-once delivery and the visibility timeout
In SQS, a received message is hidden for the **visibility timeout** (default 30 s). If the worker doesn't delete it in time, it reappears for another worker.[^3]
So a slow or crashed worker means the message runs **again**: "there's no absolute guarantee that a message won't be delivered more than once".[^3]

> [!warning] Design every worker to be idempotent
> Sending the "application received" email twice is annoying; charging twice is a bug. Record what you've processed (by event ID) and skip repeats. See [[System Design Idempotency and Rate Limiting]].

### 3. Poison messages and dead-letter queues
A **poison message** fails every time (bad data, a bug). Retried forever, it blocks or wastes workers.
A **dead-letter queue (DLQ)** catches messages after `maxReceiveCount` failed receives, so you can "isolate unconsumed messages to determine why processing did not succeed".[^4]

### 4. A queue in Postgres you already have
Before adding a broker, a table works. `FOR UPDATE SKIP LOCKED` lets many workers claim different rows without blocking each other: it "can be used to avoid lock contention with multiple consumers accessing a queue-like table".[^5]

**In the job board** (`packages/db/migrations/0008_outbox.sql`)
```sql
CREATE TABLE outbox (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  topic        text  NOT NULL,                     -- 'application.submitted'
  payload      jsonb NOT NULL,
  attempts     int   NOT NULL DEFAULT 0,
  available_at timestamptz NOT NULL DEFAULT now(), -- hide the row until then (backoff)
  processed_at timestamptz                         -- NULL = still to deliver
);
CREATE INDEX outbox_pending_idx ON outbox (available_at) WHERE processed_at IS NULL;
```

**The worker's loop** (`apps/api/src/workers/outbox-worker.sql`, run inside one transaction)
```sql
BEGIN;
SELECT id, topic, payload FROM outbox
WHERE processed_at IS NULL AND available_at <= now()
ORDER BY id LIMIT 10
FOR UPDATE SKIP LOCKED;                       -- other workers skip these rows instead of waiting
-- app code handles each event (send email, update search)...
UPDATE outbox SET processed_at = now() WHERE id = ANY($1);   -- success
-- ...or on failure: count the attempt and hide the row for 2^attempts seconds
UPDATE outbox SET attempts = attempts + 1,
                  available_at = now() + make_interval(secs => 2 ^ (attempts + 1))
WHERE id = $2;
COMMIT;
```
Worker A held row 1; worker B, running at the same time, got row 2 instead of waiting.

### 5. The transactional outbox
The trap: `INSERT application` succeeds, then publishing to the broker fails (or the other way round). Two systems, no shared transaction.
The **outbox pattern** writes the event into the same database, in the same transaction, and a relay publishes it later. Messages are then "sent if and only if the database transaction commits".[^6]
The relay can crash after publishing and publish again, so "a message consumer must be idempotent".[^6]

### 6. Event-driven: four different things
Martin Fowler found people mean four different patterns by "event-driven":[^7]

| Pattern | What the event carries | Job board example |
|---|---|---|
| **Event notification** | "something changed" + an ID | `application.submitted {applicationId}`; the email worker fetches details |
| **Event-carried state transfer** | the changed data itself | `job.updated {full job}`, so search keeps its own copy without calling the API |
| **Event sourcing** | every change is stored; state is rebuilt from the log | an application's status history as an append-only log |
| **CQRS** | separate models for writing and reading | write to Postgres, read job search from a search index |

Event notification "implies a low level of coupling", but the flow "is not explicit in any program text".[^7] Fowler warns about events used as a "passive-aggressive command": if you need someone to act, send a command.[^7]

## Use it when / skip it when

| Queue it when | Keep it in the request when |
|---|---|
| the user doesn't need the result to continue (emails, indexing) | the user needs the answer now (is the form valid? was it saved?) |
| the dependency is slow or flaky | the work is fast and local |
| you need to absorb bursts | a delay would break a rule (an offer must be atomic) |

## Gotchas

> [!warning] Mark processed *after* the side effect
> Publish/send first, then mark processed. A crash in between re-sends (a duplicate); the reverse order can lose the event forever.

> [!warning] Ordering is not free
> With several workers, event 2 can finish before event 1. SQS standard queues are for apps that "can handle messages that might arrive more than once or out of order".[^2] Use per-key ordering (or one worker per key) when order matters.

## Check yourself

> [!question]- Why does the outbox need the event in the same database as the application?
> So both commit in one transaction: either both exist or neither does. A separate broker can't join that transaction.

> [!question]- What does `SKIP LOCKED` change for workers?
> Rows another worker has locked are skipped instead of waited on, so workers claim different jobs in parallel.

> [!question]- A message keeps failing. What stops it from looping forever?
> A max-attempts limit that moves it to a dead-letter queue (or a "failed" state) for a human to inspect.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0)
> Ran on a scratch database: the application + outbox insert committed together; with worker A holding a `FOR UPDATE SKIP LOCKED` lock on row 1 for 3 s, worker B immediately got row 2. The success path set `processed_at`; the failure path set `attempts = 1` and hid the row (`available_at > now()`). `$1`/`$2` are app-supplied parameters.

## Related

[[System Design Idempotency and Rate Limiting]] · [[System Design Reliability Patterns]] · [[System Design Search]] · [[_PostgreSQL|PostgreSQL]] · [[_Node Backend|Node Backend]] · message brokers like SQS, Kafka, RabbitMQ (*no topic yet*)

[^1]: [[src 2026-11-29 system-design docs]]: Outbox pattern (microservices.io); PostgreSQL SELECT (`SKIP LOCKED`)
[^2]: [[src 2026-11-29 system-design docs]]: SQS docs, standard queues (use cases)
[^3]: [[src 2026-11-29 system-design docs]]: SQS docs, visibility timeout
[^4]: [[src 2026-11-29 system-design docs]]: SQS docs, dead-letter queues
[^5]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs, SELECT (The Locking Clause)
[^6]: [[src 2026-11-29 system-design docs]]: Outbox pattern (Solution, Result context)
[^7]: [[src 2026-11-29 system-design docs]]: Fowler, "What do you mean by Event-Driven?" and "CQRS"

> [!lesson-nav] System Design · 7 of 13
> [[System Design Consistency and CAP|← Previous]] · [[_System Design|Topic map]] · [[System Design Idempotency and Rate Limiting|Next → Idempotency and Rate Limiting]]
