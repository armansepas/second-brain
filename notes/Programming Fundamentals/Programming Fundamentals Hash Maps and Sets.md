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
aliases: [hash map, hash table, dictionary, dict, hashing, load factor, collision]
tags: [programming-fundamentals, data-structures, hashing]
---

# Programming Fundamentals Hash Maps and Sets

> [!abstract] In one breath
> A **hash map** turns a key into an array index with a **hash function**, so finding, inserting and deleting take O(1) time on average, whatever the size. A **set** is a hash map with keys and no values.
> It's the most useful data structure in everyday code. Its costs are no ordering (by key), extra memory, and a slow path when many keys **collide**.

## The story

The job board looks things up constantly: a job by `id` on every page view, "have I seen this posting already?" during the import, and all jobs for a company on the company page.
Scanning an array for each of these is O(n), and n is 50,000.
A hash map makes each one a single jump, the way a direct index into an array would be, even though the keys are strings like `"job-73519"`.

## The picture

```mermaid
flowchart TB
  K["key<br/>'job-73519'"] --> H["hash(key)<br/>→ 160035222"] --> M["mod m (262144)<br/>→ bucket 127382"]
  M --> B["bucket 127382 (a chain)"]
  B --> E1["another key → Job"]
  B --> E2["'job-73519' → Job ✔"]
  M -. "two keys, same bucket" .-> COL["collision: compare keys<br/>inside the chain"]
```
*Hashing picks one bucket, and only that bucket's few entries are compared. The numbers are the teaching map's real FNV-1a hash. The chains stay short while the number of buckets m grows with the number of keys n.*[^1]

## How it works

### 1. From "direct-access array" to hashing
If keys were small integers, you could store item k at index k and get O(1) lookups. That needs space for every *possible* key, which is hopeless for strings.[^1]
Hashing maps the huge key space to m = Θ(n) slots with a **hash function** `h(k)`, and stores items in that smaller array.[^1]

### 2. Collisions are unavoidable
With more possible keys than slots, two keys will share a slot (pigeonhole). There are two standard fixes:[^1]

| Strategy | On collision… | Used by |
|---|---|---|
| **Chaining** | keep a small list per slot | textbooks, the teaching map below |
| **Open addressing** | probe for another free slot in the same array | Go's maps (Swiss Tables, since Go 1.24)[^2] |

### 3. Keep chains short: the load factor
The **load factor** α = n / m is the average chain length. With a good hash function the expected chain size is O(1) when m = Ω(n).[^1]
When α gets too high, allocate a bigger table and re-insert everything. That rebuild is O(n), but like a dynamic array it's rare, so operations are **expected O(1), amortised**.[^1]

**Pattern** (`src/hash-map.ts`, a teaching version: use the built-in `Map` in real code)
```ts
private bucketFor(key: string) {
  return this.buckets[hash(key) % this.buckets.length]!   // h(k) = hash mod m
}
set(key: string, value: V): void {
  const bucket = this.bucketFor(key)
  const entry = bucket.find(([k]) => k === key)
  if (entry) { entry[1] = value; return }                  // same key: replace
  bucket.push([key, value]); this.size++
  if (this.size / this.buckets.length > 0.75) this.grow()  // α > 0.75 → double m and rehash
}
```
**In the job board:** 100,000 jobs keyed by id ended with 262,144 buckets, and the **longest chain was 5**. Lookups compared at most 5 keys, not 100,000.

### 4. What makes a good key
A key's hash must never change while it's in the map, and equal keys must hash equally. Python calls this **hashable**: "a hash value which never changes during its lifetime". That's why a list can't be a dict key.[^3]
```python
{["react"]: 1}   # TypeError: cannot use 'list' as a dict key (unhashable type: 'list')
```

JavaScript's `Map` compares keys with **SameValueZero**: strings and numbers by value, objects **by reference**.[^4]
```ts
const saved = new Map<object, string>()
saved.set({ jobId: "job-1" }, "saved")
saved.get({ jobId: "job-1" })        // undefined: a different object, a different key
const savedById = new Map([["job-1", "saved"]])
savedById.get("job-1")               // "saved": use the id string as the key
```

### 5. What the built-ins guarantee

| | Lookup cost | Iteration order |
|---|---|---|
| JS `Map` / `Set` | spec requires "access times that are sublinear on the number of elements"[^4] | insertion order[^4] |
| Python `dict` / `set` | hash table | `dict`: insertion order, guaranteed since 3.7 · `set`: "an unordered collection"[^3] |
| Go `map` | hash table (Swiss Table since 1.24)[^2] | "not specified and is not guaranteed to be the same from one iteration to the next"[^5] |

**Go contrast** (`go-maporder/main.go`): three loops over the same map, three different orders.
```go
for company := range counts { … }          // [Initech Umbrella Hooli Acme Globex], then [Acme Globex …]
fmt.Println(slices.Sorted(maps.Keys(counts))) // sort the keys when order matters
```

### 6. Grouping: the everyday use
**In the company page** (`src/demo-hash.ts`): one pass builds every group.
```ts
const byCompany = Map.groupBy(jobs, (j) => j.company)  // Map<string, Job[]>, O(n)
byCompany.get("Acme")                                   // every Acme job, no scan
```

## Comparison

| Need | Hash map | Sorted array / balanced tree |
|---|---|---|
| find by exact key | **O(1) expected** | O(log n) |
| min, max, "next salary above 90k", ranges | O(n): no order | **O(log n)** |
| iterate in key order | sort first, O(n log n) | free |

For ordered queries, see [[Programming Fundamentals Trees, Heaps and Tries]] and binary search in [[Programming Fundamentals Searching and Sorting]].

## Gotchas

> [!warning] Plain objects are not general-purpose maps
> An object's keys are strings (or symbols), so `obj[1]` and `obj["1"]` are the same key, and inherited keys like `"constructor"` exist already. Use `Map` for data keyed by user input.

> [!warning] Mutating a key breaks the map
> In Python, a mutable object with a custom `__hash__` that changes after insertion becomes unfindable. In JS, an object key is found by identity, so a copy never matches.

> [!ai] Added context, not from a source
> "O(1)" hides the cost of hashing the key, which is O(key length) for strings. Hashing a 2 KB job description as a key costs more than comparing two short ids.

## Check yourself

> [!question]- Why does the table grow when α passes 0.75 instead of waiting until it's full?
> Chains (or probe sequences) get longer as α rises, so lookups slow down. Growing early keeps the expected chain length O(1).

> [!question]- When is a hash map lookup O(n)?
> When many keys land in the same bucket, through a bad hash function or adversarial keys. Then one chain holds most of the items.

> [!question]- You need "all jobs paying 90–120k". Hash map or sorted structure?
> Sorted. A hash map has no order, so a range query has to scan everything.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2, Python 3.14.10, Go 1.27.4)
> `src/hash-map.ts` and `src/demo-hash.ts` pass `tsc --strict`. A `node:test` test inserts 20,000 random keys into both the teaching map and a `Map` and checks every value matches, α ≤ 0.75, and the longest chain is under 10. The 262,144 buckets and longest chain of 5 are real output. The Go map orders shown are one real run, and the order differs per run, as the spec allows. The Python `TypeError` text is from 3.14.10. The hash function is FNV-1a, chosen by me for being short, not taken from a source.

## Related

[[Programming Fundamentals Big-O and Complexity]] · [[Programming Fundamentals Arrays, Lists, Stacks and Queues]] · [[JavaScript Collections and Immutability]] · [[Go Slices and Maps]] · [[Caching Keys]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L4 (direct access arrays, hashing, chaining, load factor, dynamic resizing)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: Go blog, *Faster Go maps with Swiss Tables*
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: Python glossary (hashable) and built-in types (dict ordering)
[^4]: [[src 2026-11-30 programming-fundamentals docs]]: ECMA-262 Map objects and MDN `Map`
[^5]: [[src 2026-11-30 programming-fundamentals docs]]: Go spec (For statements with range clause)

> [!lesson-nav] Programming Fundamentals · 5 of 14
> [[Programming Fundamentals Arrays, Lists, Stacks and Queues|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Trees, Heaps and Tries|Next → Trees, Heaps and Tries]]
