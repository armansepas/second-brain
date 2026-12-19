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
aliases: [binary search, linear search, lower bound, insertion sort, merge sort, quicksort, TimSort, PowerSort, pdqsort, stable sort]
tags: [programming-fundamentals, algorithms, sorting, searching]
---

# Programming Fundamentals Searching and Sorting

> [!abstract] In one breath
> **Linear search** checks every item, O(n). **Binary search** halves a *sorted* range each step, O(log n), so sorting once makes every later search cheap. Comparison sorts can't beat O(n log n). **Merge sort** always hits it and is **stable**, **quicksort** is fast in place but O(n²) on bad pivots, and **insertion sort** is O(n²) but best for tiny or nearly sorted input.
> Built-in sorts combine these. JS (V8) and Python use adaptive, stable merge sorts (TimSort/PowerSort), and Go uses pattern-defeating quicksort, which is not stable.

## The story

The salary filter on the jobs page asks "how many jobs pay 90–120k?" on every keystroke of the slider. Scanning 50,000 jobs each time is wasteful.
The listing also sorts by "newest, then highest salary". Someone wrote `salaries.sort()` and got 9,000 ranked above 95,000.
To fix both, you need to know how searching relates to sorting, and what the built-in sort actually does.

## The picture

```mermaid
flowchart TD
  Q{"Is the data sorted?"} -->|"no, and I search once"| L["linear search: O(n)"]
  Q -->|"no, but I'll search many times"| S["sort once: O(n log n)"] --> B
  Q -->|"yes"| B["binary search: O(log n) per query"]
  B --> R["range count = lowerBound(max+1) − lowerBound(min)"]
```
*Sorting is an investment: pay O(n log n) once, then every query is O(log n). Twelve steps for 4,000 salaries, about seventeen for 100,000.*[^1]

## How it works

### 1. Linear search
Check items one by one until one matches. It needs no order and costs O(n). That's right for one-off searches or small arrays (`array.find`, `includes`).

### 2. Binary search
On a sorted array, compare with the middle item and discard the half that can't contain the answer. Each step halves the range, so it takes O(log n) steps.[^1]
No comparison-based search can do better: any such algorithm is a decision tree whose height is "Ω(log n)", and "Sorted arrays achieve this bound!"[^2]

**Pattern:** the "lower bound" form avoids most off-by-one bugs: it returns the first index whose item is ≥ target.
```ts
export function lowerBound(xs: readonly number[], target: number): number {
  let lo = 0, hi = xs.length              // invariant: the answer is in [lo, hi]
  while (lo < hi) {
    const mid = (lo + hi) >>> 1           // integer midpoint
    if (xs[mid]! < target) lo = mid + 1   // answer is right of mid
    else hi = mid                         // mid could be the answer
  }
  return lo                               // xs.length means "after everything"
}
```

**In the salary filter** (`src/search.ts`): two binary searches answer a range query.
```ts
export function countInRange(sorted: readonly number[], min: number, max: number): number {
  return lowerBound(sorted, max + 1) - lowerBound(sorted, min) // integer salaries
}
```
**Go contrast:** `slices.BinarySearch` returns "the earliest position where target is found, or the position where target would appear", which is the same lower-bound contract.[^3]

### 3. Insertion sort: grow a sorted prefix
Take the next item and slide it left until it's in place. This is O(n²) in the worst case, but on already-sorted input each item needs one comparison, so O(n). It's **in place** (O(1) extra space) and stable.[^1][^2]
```ts
for (let i = 1; i < a.length; i++) {
  const x = a[i]!
  let j = i - 1
  while (j >= 0 && cmp(a[j]!, x) > 0) { a[j + 1] = a[j]!; j-- } // strict ">" keeps equal items in order
  a[j + 1] = x
}
```

### 4. Merge sort: divide and conquer
Sort each half recursively, then **merge** the two sorted halves with two fingers. T(n) = 2T(n/2) + Θ(n) = Θ(n log n), whatever the input. It needs O(n) extra space.[^1]
```ts
while (i < left.length && j < right.length) {
  out.push(cmp(left[i]!, right[j]!) <= 0 ? left[i++]! : right[j++]!) // "<=": ties take the left → stable
}
```

### 5. Quicksort: partition around a pivot
"Pick an element from the array (the pivot), partition the remaining elements into those greater than and less than this pivot, and recursively sort the partitions."[^4]
It sorts in place and is usually the fastest in practice, but it's "Θ(n²) in the worst case": every time the pivot is the smallest or largest item.[^4] With a last-element pivot, already-sorted input is exactly that case.

### 6. Measured: comparisons per algorithm
`src/bench-sort.ts` counts comparator calls on n random salaries / the same salaries already sorted:

| n | insertion | merge | quick (last pivot) | built-in `sort` | binary search steps |
|---|---|---|---|---|---|
| 1,000 | 253,151 / **999** | 8,687 / 4,932 | 11,171 / 499,173 | 8,616 / **999** | 10 |
| 2,000 | 989,470 / **1,999** | 19,370 / 10,864 | 23,466 / 1,990,597 | 19,259 / **1,999** | 11 |
| 4,000 | 3,940,233 / **3,999** | 42,868 / 23,728 | 53,255 / **7,898,299** | 42,570 / **3,999** | 12 |

Read it like this:
- Insertion sort is quadratic on random input but n − 1 on sorted input.
- Quicksort on sorted input is exactly n(n−1)/2, the quadratic worst case.
- Merge sort stays around n log₂ n either way.
- The built-in sort matches merge sort on random data and needs only n − 1 on sorted data, because it detects the already-sorted **run**.

### 7. The lower bound and stability
Any comparison sort needs Ω(n log n) comparisons in the worst case, because it must tell apart all n! orderings.[^2]
A sort is **stable** if "repeated keys appear in output in same order as input".[^2] Stability lets you sort by several keys in passes, and it keeps a UI from reshuffling rows that tie.

### 8. What the built-ins do (as of 2026-11)

| Runtime | Algorithm | Stable? |
|---|---|---|
| JavaScript (spec) | not specified, but the spec has required stability since ES2019[^5] | **yes** |
| V8 14.6 (Node 26.13.1) | **TimSort**: "an adaptive stable Mergesort variant", O(n) on sorted input, O(n log n) worst case.[^6] V8's `main` branch has since switched to **PowerSort** (a better run-merging policy, ported from CPython).[^6] | yes |
| CPython | Timsort with the **powersort** merge strategy (listsort.txt)[^7] | "Sorts are guaranteed to be stable."[^7] |
| Go `slices.Sort` / `SortFunc` | **pattern-defeating quicksort** (since Go 1.19)[^3] | **no**: use `slices.SortStableFunc` |

Before V8 7.0, `Array.prototype.sort` was a quicksort with an insertion-sort fallback for arrays shorter than 10, and it was unstable.[^6]

**In the listing** (`src/demo-builtin-sort.ts`):
```ts
[100_000, 95_000, 120_000, 9_000].sort()            // [100000, 120000, 9000, 95000]: compared as STRINGS
salaries.toSorted((a, b) => a - b)                  // numeric, and returns a copy
jobs.toSorted((x, y) =>
  y.postedAt.localeCompare(x.postedAt) ||           // newest first; 0 on a tie…
  y.salaryMax - x.salaryMax)                        // …falls through to highest salary
```
MDN: the default order is "built upon converting the elements into strings, then comparing their sequences of UTF-16 code unit values".[^5]

**Python and Go contrasts:**
```python
sorted(jobs, key=lambda j: (j.posted_at, j.salary_max), reverse=True)  # a key per item, tuples compare in order
```
```go
slices.SortStableFunc(jobs, func(x, y Job) int { return cmp.Compare(x.SalaryMax, y.SalaryMax) }) // keeps ties in input order
```

## Comparison

| | Time (worst) | Extra space | Stable | Best for |
|---|---|---|---|---|
| Insertion | O(n²), O(n) if sorted | O(1) | yes | tiny or nearly sorted arrays |
| Merge | O(n log n) | O(n) | yes | guaranteed time, linked lists, stability |
| Quick | O(n²), O(n log n) typical | O(log n) stack typical, O(n) worst | no | in-place speed with good pivots |
| Built-in (TimSort/PowerSort) | O(n log n), O(n) if sorted | up to n/2 temp[^6] | yes | almost always: use it |

## Gotchas

> [!warning] A comparator must be consistent
> MDN lists the requirements: same result for the same pair, `compareFn(a, a) === 0`, anti-symmetric and transitive.[^5] `() => Math.random() - 0.5` breaks all of them and is not a shuffle.

> [!warning] `sort()` mutates; `toSorted()` doesn't
> `sort` sorts in place and returns the same array.[^5] Sorting React state or a shared array in place causes the bugs from [[Programming Fundamentals Memory, Stack and Heap]].

> [!warning] Hand-written quicksort recursion depth
> On sorted input, the naive quicksort above recursed n levels deep. At 4,000 it was fine; at around 12,500 it would overflow Node's default stack.

## Check yourself

> [!question]- Why does binary search need sorted data, and what does it cost to get there?
> It discards half the range based on one comparison, which is only valid if order holds. Sorting costs O(n log n) once, which pays off after about log n searches.

> [!question]- Your Go code sorts jobs by salary and ties reorder between runs. Why?
> `slices.SortFunc` (pdqsort) is not stable. Use `slices.SortStableFunc`, or break ties with a second key such as the id.

> [!question]- Why did the built-in sort need only n − 1 comparisons on sorted input?
> TimSort and PowerSort scan for existing sorted runs. A sorted array is a single run, so there's nothing to merge.

> [!ai] Verified (2026-11-30, Node 26.13.1 / V8 14.6.202.34, TypeScript 7.0.2, Python 3.14.10, Go 1.27.4)
> `src/search.ts`, `src/sort.ts` and `src/demo-builtin-sort.ts` pass `tsc --strict`, and the table is real output. `node:test` checks:
> - all three sorts match the built-in on 300 random arrays with many duplicates;
> - merge, insertion and built-in sort are stable;
> - merge sort stays under n·log₂n comparisons at 1,000 and 10,000 items;
> - quicksort on sorted input makes exactly n(n−1)/2 comparisons;
> - binary search takes ≤ ⌈log₂(n+1)⌉ steps up to n = 10⁶;
> - `countInRange` matches a brute-force filter on 500 random cases.
>
> The Python `sorted` and Go `SortStableFunc`/`BinarySearchFunc` snippets ran and printed the commented results. "TimSort in 14.6, PowerSort on main" comes from reading `array-sort.tq` at both revisions, not from a release note.

## Related

[[Programming Fundamentals Big-O and Complexity]] · [[Programming Fundamentals Recursion and Dynamic Programming]] · [[Programming Fundamentals Trees, Heaps and Tries]] · [[Programming Fundamentals Testing Basics]] · [[JavaScript Collections and Immutability]] · [[Go Slices and Maps]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L3 (sorted arrays, binary search, insertion sort, merge sort, in place)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L4 (comparison search lower bound) and L5 (comparison sort lower bound, stability)
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: Go 1.19 release notes (pdqsort) and pkg.go.dev `slices` (SortFunc, BinarySearch)
[^4]: [[src 2026-11-30 programming-fundamentals docs]]: NIST DADS, *quicksort*
[^5]: [[src 2026-11-30 programming-fundamentals docs]]: MDN `Array.prototype.sort`, ECMA-262 Introduction (ES2019 stable sort)
[^6]: [[src 2026-11-30 programming-fundamentals docs]]: V8 blog, *Getting things sorted in V8*, and V8 `array-sort.tq` at 14.6.202.34 vs main
[^7]: [[src 2026-11-30 programming-fundamentals docs]]: CPython `Objects/listsort.txt` and Python *Sorting Techniques*

> [!lesson-nav] Programming Fundamentals · 8 of 14
> [[Programming Fundamentals Graphs, BFS and DFS|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Recursion and Dynamic Programming|Next → Recursion and Dynamic Programming]]
