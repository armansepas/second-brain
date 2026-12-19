---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Linked Lists Stacks and Queues

> [!abstract] Job feed
> Pending imports must run in arrival order. Build a queue that avoids reindexing the remaining jobs on every removal.

## Design and behavior

**What order does a queue guarantee?** First in, first out. A stack is last in, first out and is useful for nested work or undo.

A singly linked node holds a value and next link. Keep a tail for append. A doubly linked node also stores its predecessor, enabling constant unlink with a known node. Finding a node by value still takes a scan.

**Invariant.** Empty means both ends are null. Otherwise following next from head visits all queued values in order and ends at tail. Append links the former tail once. Removing the first node preserves the suffix. Reset the tail on the last removal. Both operations take O(1) pointer changes and n nodes take O(n) space.[^lab]

### Why keep a tail pointer? #level/mid

Appending at the tail without a pointer requires walking the list. A tail makes linking a new end constant work.[^lab]

```mermaid
flowchart LR
  A["Enqueue at tail"] --> B["Remove head"] --> C["FIFO job"]
```
*Enqueue at tail → Remove head → FIFO job in the example below.*[^lab]

Use `src/queue-list.mjs` for this isolated job-feed exercise. Run `node src/queue-list.mjs`.

> [!example]- Full implementation and assertions
> ```js
> import assert from "node:assert/strict"
> /** @typedef {{value:string,next:Cell|null}} Cell */
> class Queue {
>   /** @type {Cell|null} */ head=null
>   /** @type {Cell|null} */ tail=null
>   push(value="") {
>     const cell={value,next:null}
>     if (this.tail) this.tail.next=cell
>     else this.head=cell
>     this.tail=cell
>   }
>   popFront() {
>     if (!this.head) return undefined
>     const value=this.head.value
>     this.head=this.head.next
>     if (!this.head) this.tail=null
>     return value
>   }
> }
> const q=new Queue()
> q.push("a"); q.push("b")
> assert.deepEqual([q.popFront(),q.popFront(),q.tail],["a","b",null])
> q.push("c")
> assert.equal(q.popFront(),"c")
> ```

### What can break #level/senior

**Why test a linked queue by draining it and then refilling it?** A stale tail after removing the last node can attach new values to a disconnected chain. Verify both empty state and the next insertion.[^lab]

**Would an array with a head cursor be better?** It offers simple indexed reads and fewer nodes. Clear consumed references and compact periodically to avoid retaining processed jobs. Measure before choosing.[^lab]

### Try it before reading the answer

Reverse the policy for an undo stack.

> [!example]- One way to check your solution
> Use array push and pop at the same end. Undoing a then b should return b then a. The order is now LIFO.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What order does a queue guarantee?
> First in, first out. A stack is last in, first out and is useful for nested work or undo.

> [!question]- Why test a linked queue by draining it and then refilling it?
> A stale tail after removing the last node can attach new values to a disconnected chain. Verify both empty state and the next insertion.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Stable Merge Sort]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] — Algorithms · MIT 6.006 lecture 2 and [[Programming Fundamentals Arrays, Lists, Stacks and Queues]]. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 38 of 62
> [[JavaScript Stable Merge Sort|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Heaps and Top K|Next → Heaps and Top K]]
