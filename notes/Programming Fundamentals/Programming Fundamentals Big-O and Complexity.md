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
aliases: [Big-O, Big O, time complexity, space complexity, asymptotic notation, amortized, amortised]
tags: [programming-fundamentals, algorithms, complexity]
---

# Programming Fundamentals Big-O and Complexity

> [!abstract] In one breath
> Big-O describes how an algorithm's work **grows** as its input grows, ignoring constant factors. O(n) means doubling the input roughly doubles the work, and O(n²) means doubling it roughly quadruples the work.
> It's the tool that tells you *before* production that "compare every posting with every other posting" will be fine at 1,000 jobs and a disaster at 50,000.

## The story

The nightly import pulls postings from five job sites, and the same job often appears on several of them. A first version removes duplicates by comparing each posting with every posting kept so far.
On the dev laptop, with 1,000 postings, it takes 47 ms. In production, with 50,000, the import never finishes before morning.
Nothing is "slow" in the code. The **shape of the growth** is wrong.

## The picture

```mermaid
flowchart TD
  Q{"How does the work grow<br/>when n doubles?"}
  Q -->|"stays the same"| C1["O(1): hash lookup, array index"]
  Q -->|"+1 step"| C2["O(log n): binary search"]
  Q -->|"doubles"| C3["O(n): one pass"]
  Q -->|"a bit more than doubles"| C4["O(n log n): good sorts"]
  Q -->|"×4"| C5["O(n²): all pairs"]
  Q -->|"squares"| C6["O(2ⁿ): all subsets"]
```
*Read the growth class off the doubling behaviour. This is also how you check a Big-O claim with a stopwatch.*[^1]

## How it works

### 1. Count steps, not seconds
Seconds depend on the machine, so algorithms courses count **operations** instead. A **model of computation** fixes which operations cost O(1). MIT 6.006 uses the Word-RAM: arithmetic, comparisons and reading or writing one memory word are constant time.[^1]
The input size is usually called *n*: the number of jobs, characters or vertices.

### 2. Keep the dominant term, drop constants
"Asymptotic Notation: ignore constant factors and low order terms."[^1] `3n² + 20n + 7` is **Θ(n²)**, because for large n the n² term swamps the rest.

| Symbol | Means | Everyday use |
|---|---|---|
| **O(f)** | grows **at most** like f (upper bound) | "this is O(n²)": it won't be worse |
| **Ω(f)** | grows **at least** like f (lower bound) | "any comparison sort is Ω(n log n)" |
| **Θ(f)** | both: grows exactly like f | what people usually *mean* by Big-O |

MIT's table puts real numbers on it. At n = 1000 and about one operation per nanosecond, Θ(n) is 1 µs, Θ(n²) is 1 ms, and Θ(2ⁿ) is around 10²⁸¹ millennia.[^1]

### 3. Time and space
**Time complexity** counts steps. **Space complexity** counts extra memory beyond the input. They trade off: the fast dedupe below spends O(n) memory on a Set to save O(n²) time.

### 4. The duplicate-posting problem, two ways
This is the shape of 6.006's "birthday matching" example: find a repeated key in a list.[^1]

**Pattern:** nested loop (all pairs) vs one pass with a lookup structure
```ts
for (const x of items) for (const y of kept) …   // n × n → O(n²)
for (const x of items) if (seen.has(key(x))) …    // n × O(1) → O(n) expected
```

**In the import** (`src/dedupe.ts`):
```ts
export const keyOf = (j: Job) => `${j.company}|${j.title.trim().toLowerCase()}` // what "same job" means

export function dedupeQuadratic(jobs: Job[]): Job[] {
  const kept: Job[] = []
  for (const job of jobs) {
    let seen = false
    for (const k of kept) if (keyOf(k) === keyOf(job)) { seen = true; break } // up to n checks each
    if (!seen) kept.push(job)
  }
  return kept
}

export function dedupeLinear(jobs: Job[]): Job[] {
  const seen = new Set<string>()      // O(n) extra space…
  const kept: Job[] = []
  for (const job of jobs) {
    const key = keyOf(job)
    if (seen.has(key)) continue       // …buys an expected O(1) check
    seen.add(key)
    kept.push(job)
  }
  return kept
}
```

**Measured** (`src/bench-dedupe.ts`, every posting unique, which is the worst case for the nested loop):

| n | quadratic: comparisons | time | linear: steps | time |
|---|---|---|---|---|
| 1,000 | 499,500 | 47 ms | 1,000 | 0.8 ms |
| 2,000 | 1,999,000 | 136 ms | 2,000 | 0.7 ms |
| 4,000 | 7,998,000 | 491 ms | 4,000 | 1.0 ms |
| 8,000 | 31,996,000 | 2,083 ms | 8,000 | 2.8 ms |

Comparisons are exactly n(n−1)/2, and each doubling multiplies them by about 4. Extrapolated to 50,000 postings, that's about 1.25 billion comparisons. The linear version stays in milliseconds.

### 5. Worst, average, expected, amortised
One number rarely tells the whole story, so complexity claims carry a qualifier:

| Qualifier | Meaning | Example |
|---|---|---|
| **worst case** | the slowest input of size n | quicksort on sorted input: O(n²) |
| **expected** | averaged over the algorithm's own randomness (e.g. a random hash function) | hash table lookup: O(1) expected[^2] |
| **amortised** | averaged over a *sequence* of operations | dynamic array append: O(1) amortised[^3] |

**Amortised** is the subtle one. "Operation has amortized cost T(n) if k operations cost at most ≤ kT(n)."[^3] An array append that triggers a resize costs O(n) once, but resizes are rare enough that n appends cost O(n) in total. See [[Programming Fundamentals Arrays, Lists, Stacks and Queues]].

### 6. Reading complexity off code
| Code shape | Usually |
|---|---|
| a loop over n items doing O(1) work | O(n) |
| two nested loops over n | O(n²) |
| halving the range each step | O(log n) |
| splitting in half, recursing on both halves, O(n) to combine | O(n log n) |
| a loop calling an O(n) method (`includes`, `indexOf`, `shift`) | O(n²), and this one hides |

> [!warning] Hidden loops inside one-liners
> `kept.some(k => keyOf(k) === key)` or `ids.includes(id)` inside a loop is a nested loop. Big-O counts the library's work too.

## Use it when / skip it when

| Use it when | Skip it when |
|---|---|
| n can grow (imports, search, anything user-driven) | n is tiny and fixed (5 job statuses) |
| choosing between data structures | two O(n) options: then measure constants |
| reviewing a loop inside a loop | the cost is network or disk wait, not CPU (see [[Programming Fundamentals Concurrency and Parallelism]]) |

> [!ai] Added context, not from a source
> For small n, constants win: an O(n²) insertion sort beats merge sort on ten items, which is why real sorts switch to it for short runs (see [[Programming Fundamentals Searching and Sorting]]). Big-O tells you what happens as n grows. A benchmark tells you what happens at *your* n.

## Check yourself

> [!question]- The quadratic dedupe takes 2 s at 8,000 jobs. Roughly how long at 16,000?
> About 8 s: doubling n quadruples an O(n²) algorithm.

> [!question]- Why is the Set version "O(n) expected" and not just "O(n)"?
> A hash lookup is O(1) on average. With an adversarial set of keys that all collide, a single lookup can be O(n).

> [!question]- What's the difference between amortised O(1) and average O(1)?
> Amortised is a guarantee about the total cost of a sequence of operations, with no luck involved. Expected or average depends on randomness or on the input distribution.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2)
> `src/dedupe.ts` and `src/bench-dedupe.ts` pass `tsc --strict`. The snippets above leave out the `ops` counter parameter the real files use for counting. The table is one real run on this machine, so timings vary, but the comparison counts are exact (n(n−1)/2). A `node:test` test checks that both versions keep the same first occurrences on 2,000 generated jobs. The 50,000-job extrapolation is arithmetic, not a measurement.

## Related

[[Programming Fundamentals Hash Maps and Sets]] · [[Programming Fundamentals Searching and Sorting]] · [[Programming Fundamentals Testing Basics]] · [[System Design Requirements and Estimates]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L1 (efficiency, asymptotic notation, Word-RAM, birthday matching)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L4 (hash tables, expected O(1))
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L2 (dynamic arrays, amortized analysis)

> [!lesson-nav] Programming Fundamentals · 3 of 14
> [[Programming Fundamentals Memory, Stack and Heap|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Arrays, Lists, Stacks and Queues|Next → Arrays, Lists, Stacks and Queues]]
