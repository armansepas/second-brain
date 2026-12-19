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
aliases: [array, dynamic array, linked list, stack, queue, deque, sequence]
tags: [programming-fundamentals, data-structures]
---

# Programming Fundamentals Arrays, Lists, Stacks and Queues

> [!abstract] In one breath
> A **sequence** keeps items in an order you choose (first, last, i-th). An **array** is fast at "get item i" but slow to insert in the middle. A **linked list** is fast at the front and slow at "item i". A **dynamic array** (JS arrays, Python lists, Go slices) adds spare room so appending is O(1) amortised.
> **Stacks** (last in, first out) and **queues** (first in, first out) are sequences with only two operations, and picking the wrong backing structure for a queue can make it quadratic.

## The story

Two features in the job board need an ordered collection.
The job-posting editor needs **undo**: the last change made is the first one undone.
The nightly import needs a **work queue**: postings are processed in the order they arrived.
The first queue used `array.shift()`. Draining 100,000 postings took **7 seconds** instead of a fraction of a millisecond.

## The picture

```mermaid
flowchart TD
  A["append(x)"] --> B{"len < capacity?"}
  B -->|"yes (most calls)"| C["write into the next free slot: O(1)"]
  B -->|"no (rare)"| D["allocate a bigger block<br/>(about 1.25–2× in the runtimes measured)"]
  D --> E["copy all n items: O(n)"]
  E --> C
```
*The expensive branch happens so rarely that n appends cost O(n) in total: O(1) amortised.*[^1]

## How it works

### 1. The sequence interface
MIT 6.006 separates the **interface** (what operations exist) from the **data structure** (how they're done).[^1] A sequence supports `get_at(i)`, `set_at(i)`, `insert_at(i)`, `delete_at(i)`, plus the `first` and `last` versions.

| Operation, worst case | static array | linked list | dynamic array |
|---|---|---|---|
| `get_at(i)` / `set_at(i)` | **O(1)** | O(n) | **O(1)** |
| insert/delete **first** | O(n) | **O(1)** | O(n) |
| insert/delete **last** | O(n) | O(n)* | **O(1) amortised** |
| insert/delete at i | O(n) | O(n) | O(n) |

*From MIT 6.006 L2. \*A linked list with a tail pointer makes the back O(1) too.*[^1]

### 2. Arrays: one contiguous block
An array is fixed-width slots side by side, so item *i* is at `start + i × slotSize`, one calculation away. That's the O(1) `get_at`. Inserting at the front means shifting every item over by one, which is O(n).[^1]

### 3. Dynamic arrays: arrays with spare room
"Allocate extra space so reallocation does not occur with every dynamic operation."[^1] When the array is full, allocate Θ(n) more and copy. One append is then O(n), but "any sequence of Θ(n) operations takes Θ(n) time".[^1]

You can watch it happen. Go exposes the capacity with `cap()` (`go-append/main.go`):
```go
ids = append(ids, i) // copies only when len == cap
```
```text
len=1 cap=4  len=5 cap=8  len=9 cap=16 … len=257 cap=512  len=513 cap=848  len=849 cap=1280
```
Capacity doubles up to 512, then grows by smaller factors. CPython's `sys.getsizeof` shows the same over-allocation for lists: 88 bytes at length 1, then 120 at 5, 184 at 9 (measured on 3.14.10).

> [!info] JavaScript arrays are dynamic arrays too, but V8 hides the capacity
> There's no `cap()` in JS, so you can't watch it grow. The amortised O(1) `push`/`pop` cost is the same idea.

### 4. Linked lists: nodes and pointers
Each node holds an item and a pointer to the next node, and you keep a pointer to the first one (the **head**).[^1] Inserting at the front relinks one pointer. Reaching item *i* means following *i* pointers.

**In the job board** (`src/sequences.ts`):
```ts
type Node<T> = { item: T; next: Node<T> | null }

insertFirst(item: T): void { this.head = { item, next: this.head }; this.length++ } // O(1)
getAt(i: number): T | undefined {
  let node = this.head
  for (let k = 0; k < i && node; k++) node = node.next  // walk i pointers: O(i)
  return node?.item
}
```
You rarely write one in application code, but they're inside things you use. An LRU cache is a hash map plus a doubly linked list, so it can move an entry to the front in O(1). See [[Caching In-Memory LRU vs Redis]].

### 5. Stacks: last in, first out
A stack is "insert_last and delete_last" only.[^1] A dynamic array does both in O(1) amortised.

**In the editor's undo** (`src/sequences.ts`):
```ts
export class UndoStack<T> {
  private items: T[] = []
  push(state: T): void { this.items.push(state) }        // O(1) amortised
  pop(): T | undefined { return this.items.pop() }         // O(1): undo the newest change
}
```
The **call stack** from [[Programming Fundamentals Memory, Stack and Heap]] is the same structure, and DFS uses one too (see [[Programming Fundamentals Graphs, BFS and DFS]]).

### 6. Queues: first in, first out
A queue is "insert_last and delete_first".[^1] On a plain array, `delete_first` shifts every remaining item, which is O(n).

**Pattern:** keep a head index, and never shift.
```ts
export class Queue<T> {
  private items: (T | undefined)[] = []
  private head = 0
  enqueue(x: T): void { this.items.push(x) }               // O(1) amortised
  dequeue(): T | undefined {
    if (this.head === this.items.length) return undefined
    const x = this.items[this.head]
    this.items[this.head++] = undefined                    // let the GC free the item
    if (this.head > 1024 && this.head * 2 > this.items.length) { // mostly dead prefix: compact once
      this.items = this.items.slice(this.head); this.head = 0
    }
    return x
  }
}
```

**Measured** (`src/bench-queue.ts`, draining n job objects, Node 26.13.1):

| n | `while (arr.length) arr.shift()` | `Queue.dequeue()` |
|---|---|---|
| 25,000 | ~400–460 ms | ~1 ms |
| 50,000 | ~55–60 ms | ~1 ms |
| 100,000 | ~6.3–7.8 s | ~0.2 ms |

`shift()` timings were erratic across sizes (50,000 was faster than 25,000 in every run), but at 100,000 it was always seconds. With small integers instead of objects it grew a steady ~4× per doubling (14 → 56 → 225 ms), which is the quadratic shape.

> [!tip] Other languages ship a real queue
> Python's `collections.deque` supports "appends and pops from either side of the deque with approximately the same O(1) performance in either direction".[^2] In Go, `q = q[1:]` re-slices without copying, because a slice "shares storage with its array and with other slices of the same array".[^3] For queues *between* services, see [[System Design Queues and Events]].

## Use it when / skip it when

| Need | Use | Not |
|---|---|---|
| index by position, append at the end | dynamic array | linked list |
| undo, backtracking, matching brackets | stack (array `push`/`pop`) | queue |
| process in arrival order | queue with a head index, or a deque | `array.shift()` on big arrays |
| O(1) move-to-front inside another structure | doubly linked list | array |

## Gotchas

> [!warning] Holding references keeps memory alive
> A queue that only moves `head` forward still references every dequeued item. Clear the slot (`= undefined`) or compact, or the GC can't free them.

## Check yourself

> [!question]- Why is `push` O(1) amortised and not O(1) worst case?
> When the array is full, one `push` copies all n items into a bigger block. That's rare enough that n pushes cost O(n) in total.

> [!question]- Why is a linked list's `get_at(i)` O(n) when an array's is O(1)?
> An array computes the address of slot i directly. A list has to follow i `next` pointers from the head.

> [!question]- Which structure gives undo, and which gives "process in order"?
> Undo is a stack (LIFO). Processing in order is a queue (FIFO).

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2, Python 3.14.10, Go 1.27.4)
> `src/sequences.ts` passes `tsc --strict`. `node:test` checks LIFO and FIFO order, including 3,000 items crossing the compaction threshold, and the linked list's `getAt`/`deleteFirst`. The Go capacities and Python byte sizes are real output from this machine. Growth factors are runtime details that change between versions. The `shift()` table comes from three runs, and *why* V8's timings jump around isn't explained by the sources fetched.

## Related

[[Programming Fundamentals Big-O and Complexity]] · [[Programming Fundamentals Hash Maps and Sets]] · [[Go Slices and Maps]] · [[JavaScript Collections and Immutability]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L2 (sequence interface, arrays, linked lists, dynamic arrays, amortized analysis)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: Python `collections` docs (`deque`)
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: Go spec (Slice types)

> [!lesson-nav] Programming Fundamentals · 4 of 14
> [[Programming Fundamentals Big-O and Complexity|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Hash Maps and Sets|Next → Hash Maps and Sets]]
