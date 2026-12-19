---
type: concept
status: draft
sources: ["[[src 2026-11-29 node-backend docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [event loop, libuv, microtasks, process.nextTick, setImmediate, blocking the event loop, thread pool]
tags: [node, backend, event-loop, concurrency]
---

# Node Backend Event Loop

> [!abstract] In one breath
> Node runs all your JavaScript on **one thread**, in a loop that picks up finished I/O and runs its callbacks. It serves thousands of clients only while each callback is short. One slow synchronous task freezes every request.

## The story

The job board API is fast in testing. Then an employer hits "export salary report", the handler crunches numbers for 2 seconds, and during those 2 seconds **every** candidate's `/jobs` request hangs.
Nothing crashed and the CPU isn't even busy on other cores. The single JavaScript thread was simply occupied.
To avoid this you need a mental model of the loop.

## The picture

```mermaid
flowchart TD
  start(["node src/main.ts: run the top-level code"]) --> timers
  timers["timers<br/>setTimeout / setInterval due"] --> pending["pending callbacks<br/>some deferred system errors"]
  pending --> idle["idle, prepare (internal)"]
  idle --> poll["poll<br/>new I/O events: sockets, files, DNS<br/>may wait here"]
  poll --> check["check<br/>setImmediate callbacks"]
  check --> close["close callbacks<br/>socket.on('close')"]
  close --> alive{"anything left?<br/>timers, sockets, handles"}
  alive -->|yes| timers
  alive -->|no| exit(["process exits"])
  micro["after EVERY callback:<br/>1. process.nextTick queue<br/>2. microtasks (promises, queueMicrotask)"]
  poll -.-> micro
  timers -.-> micro
  check -.-> micro
```
*Each phase runs its FIFO queue of callbacks, then moves on. Between callbacks, Node drains the next-tick queue and then the promise microtasks. When nothing is pending, the process exits by itself.*[^1][^2]

## How it works

### 1. One thread, plus helpers
Node has two kinds of threads: **one Event Loop** (runs your JS) and a **Worker Pool** of `k` threads (libuv's thread pool, which does work the OS can't do asynchronously).[^3]

| Runs where | Examples |
|---|---|
| OS kernel, async (no thread used) | network sockets: HTTP, DB connections |
| Worker Pool | `fs.*` (async versions), `dns.lookup()`, `crypto.scrypt/pbkdf2/randomBytes`, `zlib` (async versions)[^3] |
| **Event Loop (your thread)** | all your JS, `JSON.parse`, `*Sync` functions, regexes, loops |

**Pattern:** keep each callback small and hand heavy work to an async API.
```ts
scryptSync(password, salt, 64)               // ❌ blocks the loop for the whole hash
scrypt(password, salt, 64, (err, key) => {}) // ✅ same work on the thread pool
```

**In the job board API:** measured on Node 26.13.1, with 3 slow password-hash requests in flight:

| Hash done with | `/health` answered in |
|---|---|
| `scryptSync` (event loop) | **~0.6–0.76 s** |
| `scrypt` (thread pool) | **< 1 ms** |

### 2. The phases, in plain words
- **timers:** callbacks whose `setTimeout`/`setInterval` threshold has passed. A timer is a *minimum* delay, not an exact one.[^1]
- **poll:** collect finished I/O and run its callbacks. If nothing is due, Node waits here for the next event.[^1]
- **check:** `setImmediate()` callbacks, right after poll.[^1]
- **close callbacks:** e.g. `socket.on('close')` after `socket.destroy()`.[^1]

Since libuv 1.45 (Node 20), timers run **after** poll in each iteration (and once before the loop starts).[^1]

### 3. Microtasks jump the queue
Promise callbacks (`.then`, code after `await`) and `queueMicrotask()` don't wait for a phase. They run as soon as the current callback finishes, before the loop moves on. `process.nextTick()` has its own queue that drains just before them.[^2]

Real output of `demo/order.ts` (an ES module) on Node 26.13.1:
```ts
console.log('1 sync')
setTimeout(() => console.log('timeout 0'), 0)
setImmediate(() => console.log('immediate'))
process.nextTick(() => console.log('nextTick'))
Promise.resolve().then(() => console.log('promise'))
queueMicrotask(() => console.log('microtask'))
console.log('2 sync')
// 1 sync | 2 sync | promise | microtask | nextTick | immediate | timeout 0
// (on another run: … | nextTick | timeout 0 | immediate)
```
- In **ESM**, microtasks print before `nextTick`, because ESM code itself runs inside the microtask queue. In **CommonJS** the order flips: `nextTick` comes first.[^2]
- `timeout 0` vs `immediate` from the main module is **non-deterministic**. Inside an I/O callback, `setImmediate` always wins.[^1]

> [!tip] Prefer `queueMicrotask()` over `process.nextTick()`
> The docs mark `process.nextTick()` as **Legacy** ("Use `queueMicrotask()` instead").[^2] For "run this after the current code, before any I/O", `queueMicrotask` or a resolved promise does the job.

### 4. What "blocking" looks like in a server
**Pattern:** any request whose work grows with the input can freeze the loop.

| Blocks | Fix |
|---|---|
| big `JSON.parse` / `JSON.stringify` | cap body size (see [[Node Backend HTTP Server]]), stream large output ([[Node Backend Streams]]) |
| `*Sync` fs/crypto/zlib calls in handlers | the async version (thread pool) |
| CPU loops (reports, image work) | *partition* it into small chunks (`setImmediate` between them) or *offload* it to a separate worker pool (child process, cluster) |
| evil regex on user input (ReDoS) | simple regexes, limit input length |
[^3]

"Node.js is fast when the work associated with each client at any given time is 'small'."[^3]

## Gotchas

> [!warning] A blocked loop is also a security hole
> If some input makes a handler slow, an attacker sends that input on purpose and your server stops answering everyone. The docs call this out as a Denial of Service.[^3]

> [!warning] Recursive `nextTick` or microtasks starve I/O
> A callback that keeps scheduling `process.nextTick()` (or promises that resolve forever) never lets the loop reach **poll**, so no request is read.[^1]

> [!warning] The same process can't measure itself
> A benchmark client running in the *same* Node process as the blocked server is blocked too, and reports nonsense. Measure from outside (curl, a second process). This bit the first try of the table above.

## Check yourself

> [!question]- A handler calls `scryptSync` for 0.6 s. What happens to other requests during that time?
> They wait: the event loop is busy, so no other callback runs. Use async `scrypt`, which runs on the thread pool.

> [!question]- In an ES module, which prints first: a `.then` callback or a `process.nextTick` callback?
> The `.then` (microtask). In CommonJS it's the reverse.

> [!question]- Does `setTimeout(fn, 100)` run `fn` after exactly 100 ms?
> No. 100 ms is the minimum. It runs at the first timers phase after that, which can be later if callbacks are slow.

> [!ai] Verified (2026-11-29, Node 26.13.1, TypeScript 7.0.2)
> `demo/order.ts` was run 3 times: two runs printed `immediate` before `timeout 0`, one the reverse. The I/O-callback variant always printed `io: immediate` first, and a CommonJS copy printed `nextTick` before `promise`. The hash timings come from `demo/blocking-server.ts` measured with curl from a separate process (2 runs). The ASCII phase diagram from the docs was redrawn as Mermaid, with the microtask box added from the `process.nextTick` docs.

## Related

[[Node Backend Overview]] · [[Node Backend HTTP Server]] · [[Node Backend Streams]] · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 node-backend docs]]: learn "The Node.js Event Loop" (phases, setImmediate vs setTimeout, nextTick)
[^2]: [[src 2026-11-29 node-backend docs]]: process (`process.nextTick`, queueMicrotask vs nextTick)
[^3]: [[src 2026-11-29 node-backend docs]]: learn "Don't Block the Event Loop"

> [!lesson-nav] Node Backend · 2 of 12
> [[Node Backend Overview|← Previous]] · [[_Node Backend|Topic map]] · [[Node Backend Modules and TypeScript|Next → Modules and TypeScript]]
