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
aliases: [Timeouts, Retries, Exponential backoff, Jitter, Circuit breaker, Load shedding, Cascading failures, Graceful degradation, Deadline propagation]
tags: [system-design, reliability, resilience, retries]
---

# System Design Reliability Patterns

> [!abstract] In one breath
> Remote calls fail and, worse, hang. Put a **timeout** on every call, **retry** only transient errors a few times with **jittered backoff**, stop calling a dependency that keeps failing (**circuit breaker**), and **shed load** before you fall over. Without these, one slow dependency turns into a full outage, a **cascading failure**.

## The story

The job board's API calls a CV-parsing service when a candidate uploads a CV. Picture the day that service slows from 200 ms to 30 s (a teaching scenario).
API requests wait, connections pile up, the API's worker pool fills, and now **job search** fails too, though it never touches the CV parser.
Every API server retries 3 times, so the parser gets 3× the traffic exactly while it's struggling. It never recovers until someone restarts everything.

## The picture

```mermaid
flowchart LR
  S["Dependency slows down"] --> W["Callers wait<br/>(no timeout)"]
  W --> R["Threads, connections,<br/>memory run out"]
  R --> F["Callers fail too"]
  F --> X["Retries multiply load"]
  X --> S
```
*A cascading failure is a loop: "a failure that grows over time as a result of positive feedback". Each pattern below cuts one arrow.*[^1]

## How it works

### 1. Timeouts on every remote call
"Timeouts are the maximum amount of time that a client waits for a request to complete." Amazon's practice: "set a timeout on any remote call, and generally on any call across processes even on the same box", both a connection and a request timeout.[^2]

**How long?** Pick an acceptable false-timeout rate (say 0.1 %) and use the dependency's matching latency percentile (p99.9).[^2]

**Deadline propagation:** set one absolute deadline at the edge and pass the remainder down. If the frontend allows 30 s and spent 7 s, the next call gets 23 s.[^1]

### 2. Retries: selfish medicine
"Retries are 'selfish.'" They spend the server's time to raise one client's chance of success. Fine for rare, random faults; harmful when the failure *is* overload.[^2]

The multiplication trap: a five-deep call stack with three tries at each layer means "the load on the database will increase 243x" (3⁵). Amazon's rule: "retry at a single point in the stack".[^2]

The SRE book adds limits:[^1][^3]
- "Limit retries per request." Google uses a per-request budget of up to three attempts.
- A per-client **retry budget**: only retry while retries are under 10 % of requests.
- "Always use randomized exponential backoff when scheduling retries."
- Never retry non-transient errors (a 400 stays a 400).

### 3. Backoff and jitter
**Exponential backoff** waits longer after each failure; **capped** means it stops growing at a maximum. If every client backs off by the same amounts, they retry in synchronized waves. **Jitter** "adds some amount of randomness to the backoff to spread the retries around in time".[^2]

Marc Brooker's simulations compared variants: "Full Jitter" and "Decorrelated Jitter" both cut work sharply, and "'Equal Jitter' is the loser".[^4]

**Pattern:** full jitter
```ts
// wait a random time in [0, min(cap, base × 2^attempt)]
const delay = Math.floor(Math.random() * Math.min(capMs, baseMs * 2 ** attempt))
```

**In the job board** (`packages/http/src/with-retry.ts`, wraps every call to the CV parser)
```ts
for (let attempt = 0; ; attempt++) {
  try {
    return await call(AbortSignal.timeout(timeoutMs))       // each try gets its own timeout
  } catch (err) {
    const transient = err instanceof RetryableError || (err as Error).name === "TimeoutError"
    if (!transient || attempt + 1 >= attempts) throw err    // a 400, or out of attempts: give up
    await sleep(fullJitterDelay(attempt))                   // spread retries out in time
  }
}
```

> [!example]- `packages/http/src/with-retry.ts`: full file
> ```ts
> // Capped exponential backoff with full jitter: wait a random time in [0, min(cap, base * 2^attempt)].
> export function fullJitterDelay(attempt: number, baseMs = 100, capMs = 2_000, rand = Math.random) {
>   return Math.floor(rand() * Math.min(capMs, baseMs * 2 ** attempt))
> }
>
> export class RetryableError extends Error {}   // throw this for transient faults (503, 429, resets)
>
> export async function withRetry<T>(
>   call: (signal: AbortSignal) => Promise<T>,
>   { attempts = 3, timeoutMs = 500, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)) } = {},
> ): Promise<T> {
>   for (let attempt = 0; ; attempt++) {
>     try {
>       return await call(AbortSignal.timeout(timeoutMs))
>     } catch (err) {
>       const transient = err instanceof RetryableError || (err as Error).name === "TimeoutError"
>       if (!transient || attempt + 1 >= attempts) throw err
>       await sleep(fullJitterDelay(attempt))
>     }
>   }
> }
>
> // usage:
> // await withRetry((signal) => fetch(`${CV_PARSER}/parse`, { method: "POST", body, signal })
> //   .then((r) => { if (r.status >= 500 || r.status === 429) throw new RetryableError(String(r.status)); return r.json() }))
> ```

> [!warning] Only retry what's safe to repeat
> A timeout doesn't mean the work didn't happen.[^2] Retry a `POST` only with an idempotency key. See [[System Design Idempotency and Rate Limiting]].

### 4. Circuit breakers
"You wrap a protected function call in a circuit breaker object, which monitors for failures. Once the failures reach a certain threshold, the circuit breaker trips", and further calls fail immediately "without the protected call being made at all".[^5]
After a cool-down it goes **half open**: "ready to make a real call as trial to see if the problem is fixed".[^5]

```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> Open: failures ≥ threshold
  Open --> HalfOpen: cool-down elapsed
  HalfOpen --> Closed: trial call succeeds
  HalfOpen --> Open: trial call fails
```
*Closed passes calls through; open fails fast; half-open lets one trial through.*[^5]

**In the job board** (`packages/http/src/circuit-breaker.ts`, one breaker per dependency)
```ts
async call<T>(fn: () => Promise<T>): Promise<T> {
  if (this.state === "open") {
    if (this.now() - this.openedAt < this.resetAfterMs) throw new CircuitOpenError("circuit open") // fail fast
    this.state = "half-open"                         // cool-down over: allow one trial
  }
  try {
    const result = await fn()
    this.failures = 0; this.state = "closed"         // healthy again
    return result
  } catch (err) {
    this.failures++
    if (this.state === "half-open" || this.failures >= this.failureThreshold) {
      this.state = "open"; this.openedAt = this.now() // trip (or re-trip)
    }
    throw err
  }
}
```
When the CV-parser breaker is open, the upload still succeeds; the CV is queued for parsing later ([[System Design Queues and Events]]).

> [!warning] Breakers have a cost too
> AWS notes circuit breakers "introduce modal behavior into systems that can be difficult to test, and can introduce significant addition time to recovery". They prefer limiting retries locally with a token bucket.[^2]

### 5. Load shedding and graceful degradation
**Load shedding** rejects some work early so the rest succeeds. One effective approach: return **503** "to any incoming request when there are more than a given number of client requests in flight".[^1]
AWS frames it as **goodput** vs throughput: goodput is the part of the traffic "handled without errors and with low enough latency".[^6]

**Graceful degradation** does less work per request: search a cache instead of the full index, hide "similar jobs".[^1]

**In the job board:** under overload, keep `POST /applications` (critical), shed "similar jobs" and analytics first. Stripe does the same by reserving capacity for critical requests.[^7]

> [!tip] Exercise the degraded path
> "The code path you never use is the code path that (often) doesn't work." Run a few servers near overload, or test with the dependency switched off, on purpose.[^1]

## Gotchas

> [!warning] Retrying at every layer
> Browser retries, API retries, DB driver retries: 3 × 3 × 3 = 27× load during an outage. Choose one layer (usually the one closest to the caller that knows if the operation is idempotent).[^2]

> [!warning] No jitter on scheduled jobs
> A nightly "close expired jobs" cron on 20 servers at 00:00 is a self-made spike. AWS adds jitter "to all timers, periodic jobs, and other delayed work".[^2]

## Check yourself

> [!question]- Why is a slow dependency worse than a dead one?
> A dead one fails fast. A slow one ties up the caller's threads and connections until they run out, and the caller fails too (a cascade).

> [!question]- What does jitter fix that backoff alone doesn't?
> Synchronized retries. With identical backoff, clients retry in waves; random waits spread them evenly.

> [!question]- What happens in the half-open state?
> One trial call is allowed. Success closes the circuit; failure opens it again for another cool-down.

> [!ai] Verified (2026-11-29, Node 24.22.3, TypeScript 7.0.2)
> `withRetry` and `CircuitBreaker` pass `tsc --strict`. `node:test` tests: transient errors retried then succeeded (3 calls, 2 sleeps); a non-retryable error made 1 call; a hung call was cut by `AbortSignal.timeout` and rejected with `TimeoutError` after 2 tries; the breaker tripped after 3 failures, failed fast without calling the dependency, closed after a successful half-open trial and re-opened after a failed one. The article shows its formulas as images, which the text capture lost, so the exact `random(0, min(cap, base × 2^attempt))` form here is our reading of "Full Jitter", not a quote.

## Related

[[System Design Observability]] · [[System Design Idempotency and Rate Limiting]] · [[System Design Queues and Events]] · [[System Design Scaling and Load Balancing]] · [[_Node Backend|Node Backend]]

[^1]: [[src 2026-11-29 system-design docs]]: SRE book ch. 22 (Addressing Cascading Failures: causes, load shedding, retries, deadlines)
[^2]: [[src 2026-11-29 system-design docs]]: AWS Builders' Library, "Timeouts, retries, and backoff with jitter"
[^3]: [[src 2026-11-29 system-design docs]]: SRE book ch. 21 (Handling Overload: retry budgets)
[^4]: [[src 2026-11-29 system-design docs]]: Brooker, "Exponential Backoff And Jitter" (AWS Architecture Blog, 2015)
[^5]: [[src 2026-11-29 system-design docs]]: Fowler, "CircuitBreaker" (2014)
[^6]: [[src 2026-11-29 system-design docs]]: AWS Builders' Library, "Using load shedding to avoid overload"
[^7]: [[src 2026-11-29 system-design docs]]: Stripe blog, "Scaling your API with rate limiters" (fleet usage load shedder)

> [!lesson-nav] System Design · 9 of 13
> [[System Design Idempotency and Rate Limiting|← Previous]] · [[_System Design|Topic map]] · [[System Design Observability|Next → Observability]]
