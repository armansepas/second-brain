---
type: concept
status: draft
sources: ["[[src 2026-11-30 programming-fundamentals docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [concurrency, parallelism, race condition, threads, worker threads, GIL, free threading, async]
tags: [programming-fundamentals, concurrency, runtime, node, go, python]
---

# Programming Fundamentals Concurrency and Parallelism

> [!abstract] In one breath
> **Concurrency** is structuring a program as several tasks in progress at once, so waiting on one doesn't block the others. **Parallelism** is actually running several computations at the same instant on several CPU cores. "Concurrency is about dealing with lots of things at once. Parallelism is about doing lots of things at once."
> I/O-bound work (network, disk) needs concurrency, and one thread is enough. CPU-bound work needs parallelism: threads, workers or processes. Either way, shared mutable state invites **race conditions**.

## The story

The nightly import has two slow parts.
- **Fetching five partner feeds.** Each takes about 200 ms, mostly waiting on the network. One after another, that's a full second.
- **Hashing every posting for dedupe.** Pure CPU work, 1.6 s on one core of a 24-core machine.

Someone also "sped up" a counter with `Promise.all`, and the imported-jobs total started coming out wrong.

## The picture

```mermaid
flowchart LR
  subgraph conc["Concurrency: one thread, waits overlap"]
    direction TB
    C1["start fetch A"] --> C2["start fetch B"] --> C3["…all waiting on the network…"] --> C4["handle A"] --> C5["handle B"]
  end
  subgraph par["Parallelism: several cores at once"]
    direction TB
    P1["core 1: hash jobs 0–49,999"]
    P2["core 2: hash jobs 50,000–99,999"]
    P3["core 3: …"]
  end
```
*Concurrency overlaps waiting, so it helps I/O. Parallelism overlaps computing, so it helps CPU work. Go can do both; JavaScript's main thread can only do the first.*[^1][^2]

## How it works

### 1. The definitions
"In programming, concurrency is the composition of independently executing processes, while parallelism is the simultaneous execution of (possibly related) computations."[^1] (Andrew Gerrand, summarising Rob Pike's talk *Concurrency is not parallelism*.)
A concurrent program *can* run in parallel when cores are available, but it's correct and useful even on one core.

### 2. JavaScript: concurrency on one thread
A JS agent "is a thread, which means the interpreter can only process one statement at a time". Async results come back as **jobs** on a queue, and "each job is processed completely before any other job is processed" (run-to-completion).[^2] The details are in [[JavaScript Event Loop]].

**In the feed fetch** (`src/concurrency.ts`):
```ts
const fetchFeed = async (name: string) => { await sleep(200); return `${name}: 50 jobs` } // stand-in for fetch()

for (const f of feeds) await fetchFeed(f)        // sequential: 1002 ms, the waits add up
await Promise.all(feeds.map(fetchFeed))          // concurrent: 200 ms, the waits overlap
```
No extra threads were needed: while one request waits, the event loop runs the others.

### 3. Race conditions without threads
A **race condition** is when the result depends on how tasks interleave. Run-to-completion means one synchronous block can't be interrupted, but **every `await` is a point where other jobs run**.

```mermaid
sequenceDiagram
  participant A as recordImport(50)
  participant S as importedCount
  participant B as recordImport(30)
  A->>S: read → 0
  Note over A: await sleep(10)
  B->>S: read → 0
  Note over B: await sleep(10)
  A->>S: write 0 + 50 = 50
  B->>S: write 0 + 30 = 30 ✗
```
*Both tasks read before either writes, so one update is lost. This is real output: `count: 30 (expected 80)`.*

```ts
async function recordImport(n: number) {
  const current = importedCount      // 1. read
  await sleep(10)                    // 2. yield: the other task runs here
  importedCount = current + n        // 3. write a stale value
}
// Fix: do the slow part first, then read-modify-write with no await in between
async function recordImportSafe(n: number) { await sleep(10); importedCount += n } // → 80
```
In a database the same lost update needs transactions or atomic `UPDATE … SET n = n + 50`. See [[SQL Transactions and Isolation]].

### 4. Parallelism in Node: worker threads
"Workers (threads) are useful for performing CPU-intensive JavaScript operations. They do not help much with I/O-intensive work."[^3] Each worker is its own agent, with its own stack, heap and job queue.[^2] Workers talk by messages, and can share memory only by "transferring `ArrayBuffer` instances or sharing `SharedArrayBuffer` instances".[^3]

**In the dedupe hashing** (`src/parallel.ts`):
```ts
const parts = 4, size = N / parts
await Promise.all(Array.from({ length: parts }, (_, p) => new Promise<number>((resolve, reject) => {
  const w = new Worker(new URL(import.meta.url), { workerData: { from: p * size, to: (p + 1) * size } })
  w.once("message", resolve)     // the worker posts its partial result back
  w.once("error", reject)
})))
// 1 thread: 1611 ms   4 workers: 541 ms  (about 3×, not 4×: startup and coordination cost)
```

### 5. Go: goroutines on all cores
Go was "designed for concurrency".[^1] "Goroutines are multiplexed onto multiple OS threads so if one should block, such as while waiting for I/O, others continue to run", so concurrent Go code is also parallel when cores are free.[^6] The details are in [[Go Goroutines and Channels]] and [[Go Sync and Context]].

### 6. Python: the GIL, and free threading
In the standard CPython build, the **GIL** (global interpreter lock) ensures "only one thread executes Python bytecode at a time". Threads still help I/O, because "the GIL is always released when doing I/O", but not pure-Python CPU work.[^4]
Since 3.13 there's an optional **free-threaded** build with no GIL. In 3.14 it's "officially supported but still optional".[^5]
```python
import sys; sys._is_gil_enabled()   # True on the standard 3.14.10 build used here
```
For CPU work on the standard build, `ProcessPoolExecutor` uses processes to "side-step the Global Interpreter Lock", but only picklable objects can cross. New in 3.14, `InterpreterPoolExecutor` runs each worker in its own interpreter, and "each interpreter has its own Global Interpreter Lock".[^7] See [[_Python|Python]].

## Comparison

| Workload | JavaScript (Node) | Go | Python (standard build) |
|---|---|---|---|
| many network calls | `async`/`await` + `Promise.all` | goroutines | `asyncio`, or threads |
| CPU-heavy | `worker_threads` | goroutines (parallel by default) | `ProcessPoolExecutor`, `InterpreterPoolExecutor` (3.14+), or the free-threaded build |
| shared memory | only via `SharedArrayBuffer` | yes, guard with `sync.Mutex` or channels | yes, guard with locks |

## Gotchas

> [!warning] `async` doesn't make CPU work faster
> Wrapping a 2-second loop in an `async` function still blocks the only thread for 2 seconds. Nothing else runs, not even other requests. Move it to a worker.

> [!warning] Immutable data is the cheapest lock
> "Immutable objects are inherently thread-safe because their state cannot be modified after creation."[^4] Pass copies or frozen values between tasks instead of sharing a mutable counter.

> [!ai] Added context, not from a source
> Don't fire unbounded `Promise.all` over 50,000 URLs. You'll exhaust sockets or get rate-limited. Use a concurrency limit (say 10 in flight), the same back-pressure idea as in [[Node Backend Streams]] and [[_Web Scraping|Web Scraping]].

## Check yourself

> [!question]- Five 200 ms fetches take 200 ms with `Promise.all` on one thread. Is that parallelism?
> No, it's concurrency. The waiting overlaps, but only one piece of JavaScript ever runs at a time.

> [!question]- Why did 4 workers give about 3× and not 4×?
> Starting workers, sending data and collecting results cost time, and the split work isn't perfectly even. Speedup is always below the core count.

> [!question]- How can single-threaded JavaScript have a race condition?
> Any `await` between reading and writing shared state lets other jobs run in between, so they can read the same old value.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2, Python 3.14.10, 24 cores)
> `src/concurrency.ts` and `src/parallel.ts` pass `tsc --strict`. The timings (1002 ms vs 200 ms, 1611 ms vs 541 ms) and the lost update (`30 (expected 80)`, then `80` for the safe version) are real runs. `sys._is_gil_enabled()` returned `True`. The Go claims come from the Go blog and the Go topic; no Go concurrency code was run for this note.

## Related

[[JavaScript Event Loop]] · [[JavaScript Promises and Async Await]] · [[Node Backend Event Loop]] · [[Go Goroutines and Channels]] · [[Programming Fundamentals How Programs Run]] · [[System Design Queues and Events]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: Go blog, *Concurrency is not parallelism* (Andrew Gerrand, 2013)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: MDN, *JavaScript execution model* (job queue, run-to-completion)
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: Node.js `worker_threads` docs (v26.13.1)
[^4]: [[src 2026-11-30 programming-fundamentals docs]]: Python glossary (global interpreter lock, immutable)
[^5]: [[src 2026-11-30 programming-fundamentals docs]]: *Python support for free threading* and What's New in Python 3.14
[^6]: [[src 2026-11-30 programming-fundamentals docs]]: *Effective Go*, Goroutines
[^7]: [[src 2026-11-30 programming-fundamentals docs]]: Python `concurrent.futures` docs (ProcessPoolExecutor, InterpreterPoolExecutor)

> [!lesson-nav] Programming Fundamentals · 13 of 14
> [[Programming Fundamentals Error Handling|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Testing Basics|Next → Testing Basics]]
