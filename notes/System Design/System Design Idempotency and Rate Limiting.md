---
type: concept
status: draft
sources: ["[[src 2026-11-29 system-design docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [mid, senior]
aliases: [Idempotency, Idempotency key, Idempotent API, Rate limiting, Token bucket, HTTP 429, Load shedder]
tags: [system-design, idempotency, rate-limiting, api-design, reliability]
---

# System Design Idempotency and Rate Limiting

> [!abstract] In one breath
> **Idempotency** makes a retried request safe: doing it twice has the same effect as once, so clients can retry without creating duplicate applications. **Rate limiting** caps how fast one client may call you, so one script can't starve everyone else. One protects you from your friends' retries, the other from their volume.

## The story

A candidate on a train taps **Submit application**. The request reaches the API and the row is saved, but the response is lost in a tunnel.
The app retries. Without protection, the employer now sees **two** identical applications.
The same week, a scraper hammers `GET /jobs?page=…` 200 times a second and search slows for everyone.

## The picture

```mermaid
sequenceDiagram
  participant App as Candidate app
  participant API as API
  participant DB as Postgres
  App->>API: POST /applications (Idempotency-Key: b8f1…)
  API->>DB: claim key + insert application + save response (1 tx)
  API--xApp: 201 lost on the network
  App->>API: retry, same Idempotency-Key: b8f1…
  API->>DB: claim key → already exists
  DB-->>API: saved response
  API-->>App: 201 (same applicationId, no new row)
```
*The second request finds the key and replays the first answer instead of doing the work again.*[^1]

## How it works

### 1. What "idempotent" means
RFC 9110: a method is idempotent "if the intended effect on the server of multiple identical requests with that method is the same as the effect for a single such request". PUT, DELETE and the safe methods (GET, HEAD…) are idempotent.[^2]
`POST /applications` is not. That's the one that needs a key.

### 2. Idempotency keys
AWS's "preferred approach is to incorporate a unique caller-provided client request identifier into our API contract".[^1] Stripe's version: the client sends an `Idempotency-Key` header, ideally a V4 UUID.[^3]

The rules the sources agree on:
- **Atomic:** recording the key and doing the work "must meet the properties for an atomic, consistent, isolated, and durable (ACID) operation".[^1] Otherwise you can store the key and lose the work, or the reverse.
- **Same answer:** a retry gets a semantically equivalent response, not "already exists".[^1]
- **Same request:** same key with different parameters → a validation error, because the client probably meant something else.[^1] Stripe also compares parameters and errors on a mismatch.[^3]
- **Not forever:** Stripe (API v1) prunes keys after 24 hours.[^3]
- **No personal data in keys:** Stripe says to avoid "email addresses or personal identifiers".[^3]

**In the job board** (`packages/db/migrations/0009_idempotency_keys.sql`)
```sql
CREATE TABLE idempotency_keys (
  user_id      bigint NOT NULL,
  key          text   NOT NULL,                -- the Idempotency-Key header (UUID v4)
  request_hash text   NOT NULL,                -- hash of the body: detects "same key, other request"
  response     jsonb,                          -- what we answered, replayed on retries
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)                   -- keys are scoped per caller
);
```

**The handler's transaction** (`apps/api/src/routes/applications.ts` runs these)
```sql
BEGIN;
INSERT INTO idempotency_keys (user_id, key, request_hash) VALUES ($1, $2, $3)
ON CONFLICT (user_id, key) DO NOTHING
RETURNING 'claimed';                 -- 1 row: first time, do the work; 0 rows: a retry
INSERT INTO applications (...) VALUES (...) RETURNING id;           -- only if claimed
UPDATE idempotency_keys SET response = $4 WHERE user_id = $1 AND key = $2;
COMMIT;
-- on 0 rows: SELECT request_hash, response … → hash differs? 422. Same? replay response.
```
`ON CONFLICT DO NOTHING` turns the unique key into an atomic "first one wins" check.[^4]

> [!ai] Added context, not from a source
> If two copies arrive at the same moment, the second `INSERT … ON CONFLICT` **blocks** until the first transaction ends. If the first commits, the second gets 0 rows and replays the saved response; if the first rolls back, the second claims the key and does the work. Long-running work would hold that lock for a long time, so some APIs instead commit the key first as "in progress" and answer duplicates with **409**. Stripe doesn't save a result for a request that "conflicts with another request that's executing concurrently", and says those can be retried.[^3]

### 3. Rate limiting
A **rate limiter** "is used to control the rate of traffic sent or received". It fits "if your users can afford to change the pace at which they hit your API endpoints without affecting the outcome".[^5]

Stripe runs four limiters; the first "is by far the most important one":[^5]

| Limiter | Rule | Rejects with |
|---|---|---|
| Request rate limiter | each user N requests per second | 429 |
| Concurrent requests limiter | each user at most N requests in flight | 429 |
| Fleet usage load shedder | keep a share of capacity for critical requests | 503 |
| Worker utilization load shedder | shed low-priority traffic when workers back up | 503 |

A **load shedder** "makes its decisions based on the whole state of the system rather than the user".[^5] More in [[System Design Reliability Patterns]].

### 4. The token bucket
Stripe: "every Stripe user has a bucket, and every time they make a request we remove a token from that bucket"; tokens drip back in over time, and an empty bucket rejects.[^5]

```mermaid
flowchart LR
  R["refill: 1 token/s"] --> B["bucket<br/>capacity 10"]
  REQ["request"] --> T{"token left?"}
  B --> T
  T -->|"yes: take 1"| OK["handle it"]
  T -->|"no"| NO["429 + Retry-After"]
```
*Capacity sets the burst you allow; the refill rate sets the sustained rate.*[^5]

**In the job board** (`apps/api/src/middleware/token-bucket.ts`)
```ts
take() {
  const t = this.now()
  const elapsed = (t - this.last) / 1000
  this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.refillPerSec) // drip tokens back
  this.last = t
  if (this.tokens >= 1) { this.tokens -= 1; return { ok: true } }
  // seconds until one whole token exists again → the Retry-After header
  return { ok: false, retryAfterSec: Math.ceil((1 - this.tokens) / this.refillPerSec) }
}
```
A 429 "indicates that the user has sent too many requests in a given amount of time" and "MAY include a Retry-After header".[^6]

> [!example]- `apps/api/src/middleware/token-bucket.ts`: full file
> ```ts
> export class TokenBucket {
>   private tokens: number
>   private last: number
>   private capacity: number
>   private refillPerSec: number
>   private now: () => number
>   constructor(capacity: number, refillPerSec: number, now: () => number = Date.now) {
>     this.capacity = capacity           // max burst size
>     this.refillPerSec = refillPerSec   // sustained rate
>     this.now = now                     // injectable clock, so tests don't sleep
>     this.tokens = capacity             // start full, so a fresh client can burst
>     this.last = now()
>   }
>   take(): { ok: true } | { ok: false; retryAfterSec: number } {
>     const t = this.now()
>     const elapsed = (t - this.last) / 1000
>     this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.refillPerSec)
>     this.last = t
>     if (this.tokens >= 1) {
>       this.tokens -= 1
>       return { ok: true }
>     }
>     return { ok: false, retryAfterSec: Math.ceil((1 - this.tokens) / this.refillPerSec) }
>   }
> }
>
> // One bucket per API key, in memory. With several API servers, move this to a shared store (e.g. Redis).
> const buckets = new Map<string, TokenBucket>()
> export function limit(apiKey: string, now: () => number = Date.now) {
>   let b = buckets.get(apiKey)
>   if (!b) buckets.set(apiKey, (b = new TokenBucket(10, 1, now)))   // burst 10, then 1 req/s
>   return b.take()
> }
> ```

> [!warning] In-memory buckets don't add up across servers
> With 3 API servers behind a round-robin load balancer, a per-server limit of 10 lets a client burst ~30. Stripe keeps its buckets in Redis for this reason.[^5] See [[_Caching|Caching]] for Redis.

### 5. Rolling out a limiter safely
Stripe's advice:[^5]
- Make errors in the limiter **fail open**, so a Redis outage doesn't block every request.
- Return clear errors, and choose 429 vs 503 deliberately.
- **Dark launch** each limiter: log what it *would* block before turning it on.

## Gotchas

> [!warning] Idempotency keys scoped globally
> If keys aren't scoped per user, one user's UUID collision (or a malicious reuse) replays another user's response. Scope by caller, as the AWS article does ("keyed off the customer identifier and their unique client request identifier").[^1]

> [!warning] Generate the key once per user intent
> Create the key when the user clicks Submit and reuse it for every retry of that click. A new key per retry defeats the whole thing.

## Check yourself

> [!question]- Why must the key and the insert share one transaction?
> If they're separate, a crash can leave a key without an application (retries return a response for work never done) or an application without a key (the retry inserts a duplicate).

> [!question]- Same key, different body: what should the API do?
> Reject with a validation error. The client likely reused a key by mistake.

> [!question]- Rate limiter vs load shedder?
> A rate limiter judges one client's rate. A load shedder looks at the whole system's state and drops low-priority work during overload.

> [!ai] Verified (2026-11-29, PostgreSQL 19.0, Node 24.22.3, TypeScript 7.0.2)
> SQL ran with literal values in place of `$n`: the first claim returned `claimed`, the retry returned 0 rows and replayed `{"status": 201, "applicationId": 3}`, and there was exactly 1 application row. Concurrency, tested with two psql sessions: the second claim blocked until the first committed, then got 0 rows and read the saved response; after a rollback the second claim succeeded. The token bucket passes `tsc --strict`; a `node:test` test with a fake clock got 10 OKs, then `{ ok: false, retryAfterSec: 1 }`, then one OK after 1 s.

## Related

[[System Design Queues and Events]] · [[System Design Reliability Patterns]] · [[_Node Backend|Node Backend]] · [[_Hono|Hono]] (middleware) · [[_Caching|Caching]] (Redis)

[^1]: [[src 2026-11-29 system-design docs]]: AWS Builders' Library, "Making retries safe with idempotent APIs" (Malcolm Featonby)
[^2]: [[src 2026-11-29 system-design docs]]: RFC 9110 §9.2.2 (Idempotent Methods)
[^3]: [[src 2026-11-29 system-design docs]]: Stripe docs, "Idempotent requests" (API v1 behaviour)
[^4]: [[src 2026-11-29 system-design docs]]: PostgreSQL docs, INSERT (`ON CONFLICT`)
[^5]: [[src 2026-11-29 system-design docs]]: Stripe blog, "Scaling your API with rate limiters" (Paul Tarjan, 2017)
[^6]: [[src 2026-11-29 system-design docs]]: RFC 6585 §4 (429 Too Many Requests)

> [!lesson-nav] System Design · 8 of 13
> [[System Design Queues and Events|← Previous]] · [[_System Design|Topic map]] · [[System Design Reliability Patterns|Next → Reliability Patterns]]
