---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2028-11-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [event loop, microtasks, macrotasks, tasks, job queue, call stack, run-to-completion, queueMicrotask, setTimeout 0]
tags: [enriched, javascript, language, async]
---

# JavaScript Event Loop

> [!abstract] In one breath
> JavaScript runs one piece of code at a time on one thread. Work waits in queues: the **event loop** takes one **task** (a timer, a click, a network response), runs it to the end, then runs every queued **microtask** (promise callbacks), and only then lets the browser paint and moves on. That order explains every "why did this log first?" puzzle.

## The story

The job feed renders the list, marks jobs as "seen" in a promise callback, and refreshes the feed with `setTimeout(refresh, 0)`.
The logs come out in an order that looks random. Worse, sorting 50,000 scraped jobs in one loop freezes the page: the spinner stops spinning and clicks do nothing until it's done.

## The picture

```mermaid
flowchart LR
  T["take the oldest task<br/>(script, timer, click, fetch done)"] --> R["run it until the<br/>call stack is empty"]
  R --> M{"microtask queue<br/>empty?"}
  M -->|"no"| MT["run one microtask<br/>(promise .then, await, queueMicrotask)"]
  MT --> M
  M -->|"yes"| P["browser may render"]
  P --> T
```
*One turn of the loop: a task, then all microtasks (including ones added meanwhile), then maybe a repaint.*[^1][^2]

## How it works

### 1. Stack, heap, queue
An **agent** (a page, a worker, a Node process) has a **call stack** of running functions, a **heap** of objects, and a **queue** of jobs waiting to run.[^1]
"An agent is a thread, which means the interpreter can only process one statement at a time." When a job finishes and the stack is empty, the next job is taken from the queue.[^1]

### 2. Tasks and microtasks
HTML (and Node, which mimics it) splits jobs into two queues:[^1][^2]

| | Task (also called macrotask) | Microtask |
|---|---|---|
| Created by | the script itself, `setTimeout`, events, I/O finishing | promise reactions (`.then`, code after `await`), `queueMicrotask` |
| When it runs | one per loop turn | **all** of them, right after the current task, before rendering |
| Priority | lower | higher |

**In the job feed:**
```js
console.log("1 render list")                                  // sync, part of the current task
setTimeout(() => console.log("5 timer: refresh feed"), 0)     // a new task: next turn
Promise.resolve().then(() => console.log("3 microtask: mark seen"))
queueMicrotask(() => console.log("4 microtask: update badge"))
console.log("2 render footer")                                // still the current task
// Output: 1, 2, 3, 4, 5
```
`setTimeout(fn, 0)` doesn't mean "now". It means "as a new task, after everything already queued, including all microtasks."

### 3. Run-to-completion
"Each job is processed completely before any other job is processed." A running function can't be interrupted by other JavaScript, so you never need locks around shared variables.[^1]
The cost: a long job blocks everything, including clicks and scrolling. MDN's advice is to "make job processing short and, if possible, cut down one job into several jobs."[^1]

```js
const t0 = performance.now()
setTimeout(() => console.log(performance.now() - t0), 0)   // asks for 0 ms…
while (performance.now() - t0 < 50) {}                       // …but this blocks for 50 ms
// logs ≥ 50: the timer had to wait for the loop to finish
```

### 4. Async functions run sync until the first `await`
```js
async function loadJobs() {
  console.log("A start")          // runs immediately, inside the caller's task
  await fetchJobs()
  console.log("C after await")    // a microtask, after the caller's code finishes
}
loadJobs()
console.log("B caller continues")
// A, B, C
```
Everything after an `await` is scheduled like a `.then` callback. See [[JavaScript Promises and Async Await]].[^3]

### 5. Splitting long work
**Pattern:** do a chunk, then yield to the loop with a new task.
```js
async function processInChunks(items, size, work) {
  for (let i = 0; i < items.length; i += size) {
    items.slice(i, i + size).forEach(work)
    await new Promise((resolve) => setTimeout(resolve, 0))   // let clicks and rendering happen
  }
}
```
Why `setTimeout` and not `await Promise.resolve()`? A resolved promise only schedules a **microtask**, and microtasks run before rendering, so the page would still freeze.[^2]

> [!ai] Better tools for big jobs
> For truly heavy work (parsing a 50 MB CSV), move it to a Web Worker (its own agent, with its own loop) instead of chunking on the main thread.

## Gotchas

> [!warning] Microtasks can starve the page
> "the event loop will keep calling microtasks until there are none left in the queue, even if more keep getting added." A microtask that queues another microtask forever blocks timers and rendering, just like an infinite loop.[^2]

> [!warning] `alert()` and sync XHR break "never blocking"
> They pause the whole page. Avoid them.[^1]

## Review exercise

A scheduling assertion changes after converting the feed to ESM. Reproduce the phase where callbacks were scheduled.[^lab]

**Can a timer interrupt a filter loop?** A synchronous task runs to completion. A timer delay is a threshold for eligibility, not a deadline.

In Node, nextTick uses a separate queue. At CommonJS top level it normally drains before promise jobs. Top-level ESM evaluation already runs as a microtask, so newly scheduled microtasks there can run first.[^lab]

### Why did a microtask beat nextTick? #level/mid

At ESM top level the microtask queue is already draining. Execution context matters when predicting the order.[^lab]

```mermaid
flowchart LR
  A["ESM evaluation"] --> B["Microtasks"] --> C["Timer"]
```
*ESM evaluation → Microtasks → Timer in the example below.*[^lab]

Use `src/queue.mjs` for this isolated job-feed exercise. Run `node src/queue.mjs`.

```js
import assert from "node:assert/strict"
const log = ["module"]
process.nextTick(()=>log.push("tick"))
queueMicrotask(()=>log.push("micro"))
await new Promise(resolve=>setTimeout(resolve,0)) // leave this turn
assert.deepEqual(log,["module","micro","tick"])
```

### What can break #level/senior

**Why does await on a resolved promise fail to unblock painting?** The continuation joins the microtask queue. Repeated microtasks can delay the next task and rendering opportunity.[^lab]

**Is setImmediate always earlier than a zero timer?** At Node top level their relative order is unreliable. When both are scheduled inside an I/O callback, the immediate runs in the following check phase before the timer.[^lab]

### Try it before reading the answer

Schedule both callbacks inside one timer instead.

> [!example]- One way to check your solution
> On Node, the callback returns to the host and nextTick runs before the queued microtask. Test within a second timer.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- A `.then` callback and a `setTimeout(…, 0)` are both queued. Which runs first?
> The `.then` callback. It's a microtask, and all microtasks run before the next task.

> [!question]- Why can't a timer interrupt a running `for` loop?
> Run-to-completion: the current job finishes before any other job starts.

> [!question]- Why is `await Promise.resolve()` not enough to keep the UI responsive?
> It only queues a microtask, and the browser renders after microtasks are drained. Yield with a new task instead.

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> The 1-to-5 log order, the A/B/C order, the timer delayed by a 50 ms busy loop, a timer starved by 1000 chained microtasks, and the chunking helper were run and asserted.
> Node has extra queues not covered here (`process.nextTick`, `setImmediate`); the order above holds for promises vs timers in both Node and browsers.

## Related

[[JavaScript Promises and Async Await]] · [[JavaScript Iterators and Generators]] · [[_Web Platform|Web Platform]] (rendering, workers) · [[_Node Backend|Node Backend]]

[^1]: [[src 2026-11-29 javascript docs]]: MDN, JavaScript execution model (agent, stack, job queue and event loop, run-to-completion, never blocking)
[^2]: [[src 2026-11-29 javascript docs]]: MDN, Using microtasks in JavaScript with queueMicrotask()
[^3]: [[src 2026-11-29 javascript docs]]: MDN, async function

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — Node process, timers and MDN execution model. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 7 of 62
> [[JavaScript Modules|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Promises and Async Await|Next → Promises and Async Await]]
