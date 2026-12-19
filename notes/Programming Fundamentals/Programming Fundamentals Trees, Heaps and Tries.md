---
type: concept
status: draft
sources: ["[[src 2026-11-30 programming-fundamentals docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2028-11-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [tree, binary tree, BST, binary search tree, balanced tree, AVL, heap, priority queue, trie, prefix tree]
tags: [programming-fundamentals, data-structures, trees]
---

# Programming Fundamentals Trees, Heaps and Tries

> [!abstract] In one breath
> A **tree** is nodes with children and no cycles. Three shapes cover most everyday needs. A **binary search tree** keeps keys in order, so find, insert, "next bigger" and ranges take O(height), which is O(log n) if it's **balanced**. A **heap** keeps only the minimum (or maximum) on top, cheaply: the right tool for "top 10" and priority queues. A **trie** shares prefixes between strings, so autocomplete costs O(prefix length) no matter how many words you store.

## The story

Three job-board features don't fit a hash map:
- **Salary browsing.** "Jobs paying just above 90k, in order" needs *ordered* keys.
- **Top 10 best-paid jobs** out of 100,000, without sorting all of them.
- **Tag autocomplete.** Typing `re` should suggest `react`, `react-native`, `redux` and `remix` instantly.

Each one is a different tree.

## The picture

```mermaid
flowchart TD
  subgraph heap["Min-heap stored in an array: a = [50, 60, 55, 90, 70, 58]"]
    H0["a[0] = 50 (root, the min)"] --> H1["a[1] = 60"]
    H0 --> H2["a[2] = 55"]
    H1 --> H3["a[3] = 90"]
    H1 --> H4["a[4] = 70"]
    H2 --> H5["a[5] = 58"]
  end
```
*No pointers are stored: the children of index i are at 2i+1 and 2i+2, and its parent is at ⌊(i−1)/2⌋. Every parent is ≤ its children, so the minimum is always a[0].*[^1]

## How it works

### 1. Tree vocabulary
The **root** has no parent and a **leaf** has no children. A node's **depth** is its distance from the root, and the tree's **height** is the greatest depth.[^2]
The key idea: design operations to "run in O(h) time for root height h, and maintain h = O(log n)".[^2]

### 2. Binary search trees
**BST property:** every key in a node's left subtree is ≤ the node's key, and every key in its right subtree is ≥ it. Walking left, self, right (**in-order traversal**) then yields keys in sorted order.[^2]

**Pattern:** find is binary search over pointers.
```ts
find(key: number): T | undefined {
  let cur = this.root
  while (cur) {
    if (key === cur.key) return cur.item
    cur = key < cur.key ? cur.left : cur.right   // discard one side each step
  }
  return undefined
}
```

**In salary browsing** (`src/bst.ts`): the in-order walk is a recursive generator.
```ts
*inOrder(node = this.root): Generator<T> {      // left, self, right → ascending salaryMax
  if (!node) return
  yield* this.inOrder(node.left)
  yield node.item
  yield* this.inOrder(node.right)
}
```

### 3. Why balance matters
O(h) is only fast if h is small. Inserting 2,000 jobs in random salary order gave a height of **22**. Inserting the *same* jobs already sorted gave **1,999**: every node hangs off the right of the previous one, and the tree is a linked list (measured, `src/demo-trees.ts`).
**Balanced** trees (AVL, red-black…) rotate nodes after each insert or delete to keep h = O(log n). AVL was the first such scheme, from 1962.[^3]

> [!tip] You already use balanced trees
> Database indexes are B-trees, a wide balanced tree, which is why `WHERE salary BETWEEN …` is fast. See [[SQL Indexes]]. In application code you rarely write a BST yourself: you sort an array and binary-search it ([[Programming Fundamentals Searching and Sorting]]), or let the database do it.

### 4. Heaps and priority queues
A **priority queue** answers "give me the most important item" again and again: the next job alert to send, the next event in a simulation, or the closest vertex in Dijkstra's algorithm.[^1]
A **binary heap** is the classic implementation: an array read as a complete binary tree, where every parent is ≤ its children (a min-heap).[^1]

| Operation | Binary heap | Sorted array | Unsorted array |
|---|---|---|---|
| peek min | O(1) | O(1) | O(n) |
| insert | **O(log n)**: append, then sift up | O(n) | O(1) |
| pop min | **O(log n)**: move last to root, sift down | O(1) from the end | O(n) |
| build from n items | **O(n)** | O(n log n) | O(n) |

*Heap costs from MIT 6.006 L8.*[^1]

**Pattern** (`src/heap.ts`): sift up after a push.
```ts
push(x: T): void {
  this.a.push(x)                                  // new leaf at the end
  let i = this.a.length - 1
  while (i > 0) {
    const p = (i - 1) >> 1                        // parent index
    if (this.key(this.a[p]!) <= this.key(this.a[i]!)) break // heap property holds: stop
    ;[this.a[p], this.a[i]] = [this.a[i]!, this.a[p]!]      // swap upward
    i = p
  }
}
```

**In the top-10 feature:** keep a **min-heap of the best k seen so far**. A new job only gets in if it beats the weakest of those k.
```ts
export function topK<T>(items: Iterable<T>, k: number, score: (x: T) => number): T[] {
  const heap = new MinHeap<T>(score)
  for (const x of items) {
    if (heap.size < k) heap.push(x)
    else if (score(x) > score(heap.peek()!)) { heap.pop(); heap.push(x) } // evict the weakest
  }
  const out: T[] = []
  while (heap.size) out.push(heap.pop()!)
  return out.reverse()                            // best first
}
// topK(100_000 jobs, 3, j => j.salaryMax) → job-60703 199600, job-98917 199600, job-38432 199500
```
That's O(n log k) time and O(k) space. Sorting everything would be O(n log n) time and O(n) space.

> [!info] Built-in heaps
> Python ships `heapq`, "the heap queue algorithm, also known as the priority queue algorithm", and Go ships `container/heap`, which "provides heap operations for any type that implements heap.Interface".[^5] JavaScript has no built-in heap, so you write one like the above or use a package.

### 5. Tries: trees keyed by characters
A **trie** is "a tree for storing strings in which there is one node for every common prefix". The name comes from re*trie*val.[^4]
`react`, `react-native` and `redux` share the nodes `r → e`, so looking up a prefix walks one node per character, O(L) for a prefix of length L, independent of how many tags exist.

**In tag autocomplete** (`src/trie.ts`):
```ts
insert(word: string): void {
  let node = this.root
  for (const ch of word) {                        // one node per character
    let next = node.children.get(ch)
    if (!next) { next = newNode(); node.children.set(ch, next) }
    node = next
  }
  node.end = true                                 // a whole tag ends here
}
// complete("re") → ['react', 'react-native', 'redux', 'remix']   complete("x") → []
```

> [!ai] Added context, not from a source
> For a few thousand tags, `tags.filter(t => t.startsWith(q))` is fast enough and much simpler. A trie pays off with large vocabularies, per-keystroke latency budgets, or when you also store counts per prefix for ranking. Full-text job search needs an inverted index instead (see [[System Design Search]]).

## Use it when / skip it when

| Need | Use |
|---|---|
| exact-key lookup only | hash map ([[Programming Fundamentals Hash Maps and Sets]]) |
| ordered keys, ranges, next/previous | balanced BST, or a sorted array + binary search if it rarely changes |
| repeatedly take the min/max, top-k | heap |
| prefix lookup over many strings | trie |

## Gotchas

> [!warning] A plain BST fed sorted data becomes a list
> Real-world input is often already sorted (IDs, dates). Use a self-balancing tree, or shuffle before building a teaching BST.

> [!warning] A heap is not sorted
> Only a[0] is guaranteed to be the minimum. Iterating the backing array doesn't give sorted order. Pop repeatedly for that.

## Check yourself

> [!question]- Why are the heap's children at 2i+1 and 2i+2?
> The array stores a complete binary tree level by level, left to right, with the root at 0. Each level doubles, and that arithmetic follows.

> [!question]- Top 10 of a million: why a min-heap of size 10 and not a max-heap of everything?
> The min-heap's root is the weakest of the current top 10, so each new item is compared with it in O(1) and replaces it in O(log 10). Memory stays at 10 items.

> [!question]- What does a trie lookup cost, and what doesn't it depend on?
> O(length of the prefix) to reach the node, plus the size of the output. It doesn't depend on how many words are stored.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2)
> `src/bst.ts`, `src/heap.ts`, `src/trie.ts` and `src/demo-trees.ts` pass `tsc --strict`. `node:test` checks: BST in-order equals sorted keys on 500 random keys; heap pops 1,000 random numbers in ascending order; `topK` equals sort-then-slice; trie completions are alphabetical. The heights 22 and 1,999 and the top-3 output are real runs. The array in the diagram is an example I picked that satisfies the heap property, not program output.

## Related

[[Programming Fundamentals Searching and Sorting]] · [[Programming Fundamentals Graphs, BFS and DFS]] · [[Programming Fundamentals Recursion and Dynamic Programming]] · [[SQL Indexes]] · [[JavaScript Iterators and Generators]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L8 (priority queues, binary heaps, implicit complete tree, linear build)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L6 (binary trees, traversal order, BST property, O(h) operations)
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L7 (height balance, AVL)
[^4]: [[src 2026-11-30 programming-fundamentals docs]]: NIST DADS, *trie*
[^5]: [[src 2026-11-30 programming-fundamentals docs]]: Python `heapq` docs and Go `container/heap` docs

> [!lesson-nav] Programming Fundamentals · 6 of 14
> [[Programming Fundamentals Hash Maps and Sets|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Graphs, BFS and DFS|Next → Graphs, BFS and DFS]]
