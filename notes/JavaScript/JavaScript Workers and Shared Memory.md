---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Workers and Shared Memory

> [!abstract] Job feed
> Computing scores freezes input. Give CPU work to a worker and decide whether the message should copy, transfer or share data.

## Design and behavior

**When is a worker useful?** A worker can run CPU-heavy JavaScript independently. Routine asynchronous I/O already yields while waiting.

In a browser, construct a Worker with a module URL and type module, send with postMessage and receive message events. Node uses worker_threads and parentPort. For repeated tasks use a bounded pool and measure startup and message cost.

Structured cloning copies supported data. Transferring an ArrayBuffer detaches the sender’s storage. SharedArrayBuffer gives both sides access to the same bytes. Browser sharing generally requires cross-origin isolation. Atomics.load, store, add and compareExchange coordinate integer views. A load followed by a store is still two operations.[^lab]

### What happens to the sender’s ArrayBuffer after a worker transfer? #level/mid

The receiving side owns the transferred storage. The original ArrayBuffer is detached and its old views cannot keep using the bytes.[^lab]

```mermaid
flowchart LR
  A["Main thread"] --> B["Worker"] --> C["Result"]
```
*Main thread → Worker → Result in the example below.*[^lab]

Use `src/workers.mjs` for this isolated job-feed exercise. Run `node src/workers.mjs`.

```js
import assert from "node:assert/strict"
import {Worker} from "node:worker_threads"
import {once} from "node:events"
const shared = new SharedArrayBuffer(4)
const counts = new Int32Array(shared)
const worker = new Worker(`
  const {parentPort,workerData}=require("node:worker_threads")
  Atomics.add(new Int32Array(workerData),0,1)
  parentPort.postMessage("done")
`,{eval:true,workerData:shared}) // fixed exercise source
await once(worker,"message")
assert.equal(Atomics.load(counts,0),1)
await worker.terminate()
```

### What can break #level/senior

**Why can two increments lose a count?** Both workers can read the same old value and write the same successor. Atomics.add performs an indivisible read-modify-write.[^lab]

**Does one atomic counter make a queue correct?** A queue must also coordinate slot ownership and publication order. Avoid blocking the browser main thread and prefer messages unless measurements justify a shared protocol.[^lab]

### Try it before reading the answer

Replace shared counting with messages.

> [!example]- One way to check your solution
> Send a local subtotal from each worker. Sum on the owner thread. No shared counter or atomic update is necessary.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- When is a worker useful?
> A worker can run CPU-heavy JavaScript independently. Routine asynchronous I/O already yields while waiting.

> [!question]- Why can two increments lose a count?
> Both workers can read the same old value and write the same successor. Atomics.add performs an indivisible read-modify-write.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Memory and Resource Lifetimes]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — Node worker_threads, MDN workers, Atomics and structured clone. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 30 of 62
> [[JavaScript Memory and Resource Lifetimes|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Measuring Performance|Next → Measuring Performance]]
