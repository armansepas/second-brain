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
aliases: [recursion, dynamic programming, DP, memoisation, SRTBOT, edit distance, Levenshtein distance]
tags: [programming-fundamentals, algorithms, recursion, dynamic-programming]
---

# Programming Fundamentals Recursion and Dynamic Programming

> [!abstract] In one breath
> **Recursion** solves a problem by solving smaller copies of it, down to a **base case** simple enough to answer directly. When those smaller problems **overlap** (the same one is asked many times), store each answer and re-use it. That's **dynamic programming**: "recurse but re-use".
> It turns exponential brute force into polynomial time, and it's behind fuzzy search, diffs and many "best way to…" problems.

## The story

Two job-board features:
- **Category counts.** Categories nest (Engineering → Backend → Go). The sidebar shows how many open jobs sit under each category, including all its sub-categories.
- **"Did you mean…?"** A candidate types `frontnd enginer`. The search should still suggest *Frontend Engineer*, the title that's the fewest typing edits away.

The first is natural recursion on a tree. The second, done naively, re-solves the same sub-question millions of times, and DP fixes that.

## The picture

```mermaid
flowchart TD
  F5["F(5)"] --> F4["F(4)"]
  F5 --> F3a["F(3)"]
  F4 --> F3b["F(3) again"]
  F4 --> F2a["F(2)"]
  F3a --> F2b["F(2) again"]
  F3a --> F1a["F(1)"]
  F3b --> F2c["F(2) again"]
  F3b --> F1b["F(1)"]
```
*Naive recursion recomputes the same subproblems, so the tree grows exponentially. With memoization each F(k) is computed once, and the calls form a small DAG instead of a tree.*[^1]

## How it works

### 1. Recursion: base case + smaller problem
A recursive function has a **base case** (answer directly) and a **recursive case** (call itself on a smaller input). The calls must form an acyclic graph, or it never stops: "Dependency graph of recursive calls must be acyclic (if can terminate)".[^1]
Each call is a stack frame, so depth is limited (see [[Programming Fundamentals Memory, Stack and Heap]]).

**Pattern**
```ts
function solve(input) {
  if (isSmall(input)) return directAnswer(input)   // base case
  return combine(solve(smaller(input)))            // recursive case
}
```

**In category counts** (`src/recursion.ts`):
```ts
export type Category = { name: string; openJobs: number; children: Category[] }

export function totalOpenJobs(c: Category): number {
  let total = c.openJobs                                        // a leaf's loop does nothing: the base case
  for (const child of c.children) total += totalOpenJobs(child) // same problem, smaller tree
  return total
}
// Engineering(2) → Backend(5) → Go(3), Frontend(4)  ⇒  14
```
Trees are recursive data, so recursion is the natural fit: the in-order walk in [[Programming Fundamentals Trees, Heaps and Tries]] and DFS in [[Programming Fundamentals Graphs, BFS and DFS]] work the same way.

### 2. When subproblems overlap
Fibonacci is the classic demo: F(n) = F(n−1) + F(n−2). The naive version takes "Ω(2^(n/2))" time, because "Subproblem F(k) [is] computed more than once!"[^1]

| n | naive calls | memoized calls |
|---|---|---|
| 10 | 177 | 19 |
| 20 | 21,891 | 39 |
| 30 | 2,692,537 | 59 |

*Measured with call counters (`src/demo-recursion.ts`).*

### 3. Two ways to re-use: top down and bottom up
- **Top down:** recursion plus a **memo** (a cache of answers by subproblem).
- **Bottom up:** solve subproblems in an order where each one's dependencies are already done, "usually via loops".[^1]

```ts
// Top down: the recursion stays, a Map stops the repeats
function fibMemo(n: number, memo = new Map<number, number>()): number {
  if (n < 2) return n
  const hit = memo.get(n)
  if (hit !== undefined) return hit
  const v = fibMemo(n - 1, memo) + fibMemo(n - 2, memo)
  memo.set(n, v)
  return v
}

// Bottom up: a loop in dependency order; keeps only what's still needed
function fibBottomUp(n: number): number {
  if (n === 0) return 0
  let prev = 0, cur = 1
  for (let i = 2; i <= n; i++) [prev, cur] = [cur, prev + cur]
  return cur
}
```
Bottom up has no recursion-depth limit and can drop old answers (O(1) space here). Top down only solves the subproblems actually needed and reads closer to the definition.

### 4. A recipe: SRT BOT
MIT 6.006 gives a six-step recipe for designing any recursive or DP solution:[^1]

| Step | Ask |
|---|---|
| **S**ubproblems | what smaller question do I solve? (often prefixes, suffixes or substrings) |
| **R**elate | how does one answer follow from smaller ones? (try all options for one choice) |
| **T**opological order | in what order do dependencies finish first? (no cycles) |
| **B**ase cases | which answers are known directly? |
| **O**riginal problem | which subproblem(s) give the final answer? |
| **T**ime | number of subproblems × work per subproblem |

### 5. Edit distance: "did you mean…?"
**Edit distance** is "the minimum number of edits that will transform string A into string B", where an edit is a delete, insert or replace of one character.[^2]

Run SRT BOT on it:[^2]
- **S:** x(i, j) = edits to turn the first i characters of A into the first j characters of B.
- **R:** if the last characters match, x(i, j) = x(i−1, j−1). Otherwise it's 1 + the minimum of delete x(i−1, j), insert x(i, j−1) and replace x(i−1, j−1).
- **T:** smaller i and j first.
- **B:** x(i, 0) = i and x(0, j) = j.
- **O:** x(|A|, |B|).
- **T:** |A|·|B| subproblems × O(1) work = O(|A|·|B|).

**In job search** (`src/edit-distance.ts`):
```ts
export function editDistance(a: string, b: string): number {
  const x = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = 0; i <= a.length; i++) x[i]![0] = i                 // base: delete everything
  for (let j = 0; j <= b.length; j++) x[0]![j] = j                 // base: insert everything
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      x[i]![j] = a[i - 1] === b[j - 1]
        ? x[i - 1]![j - 1]!                                        // match: free
        : 1 + Math.min(x[i - 1]![j]!, x[i]![j - 1]!, x[i - 1]![j - 1]!) // delete, insert, replace
    }
  }
  return x[a.length]![b.length]!
}

closestTitles("frontnd enginer", ["Backend Engineer", "Frontend Engineer", "Data Analyst", "DevOps Engineer"])
// → [ 'Frontend Engineer (2)', 'Backend Engineer (6)', 'DevOps Engineer (8)' ]
```
Without the table, the same recursion explores three branches per step, which is exponential.

## Use it when / skip it when

| Use DP when | Skip it when |
|---|---|
| a brute-force recursion repeats subproblems | subproblems don't overlap (merge sort: plain divide and conquer) |
| the question is "minimum, maximum or count of ways" | a greedy choice is provably optimal |
| subproblems are few (polynomial) | the state is huge (every subset of 50 items) |

## Gotchas

> [!warning] Recursion depth in JavaScript and Python
> Node overflows at roughly 12,500 frames (measured), and CPython's default limit is 1000. JavaScript tail-call optimisation exists in the spec, but "only Safari (JavaScriptCore) implements" it.[^3] Convert deep recursion to a loop with an explicit stack, or go bottom up.

> [!warning] A memo keyed by objects doesn't hit
> `Map` compares object keys by reference ([[Programming Fundamentals Hash Maps and Sets]]). Key a memo by a string or number, such as `` `${i},${j}` `` or `i * cols + j`.

## Check yourself

> [!question]- What makes a problem a DP problem rather than just recursion?
> The recursion's subproblems overlap: the same subproblem is reached by several paths, so caching it saves work.

> [!question]- Why is edit distance O(|A|·|B|)?
> There's one subproblem per pair of prefix lengths (i, j), and each one is a min over three already-computed neighbours: O(1) work.

> [!question]- Top down or bottom up?
> Top down is easier to write from the recurrence and skips unneeded subproblems. Bottom up has no stack-depth limit and often needs less memory.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2)
> `src/recursion.ts`, `src/edit-distance.ts` and `src/demo-recursion.ts` pass `tsc --strict`, and the outputs (14, the call-count table, the ranked titles) are real. The snippets above drop the call-counter parameter the real files use. `node:test` checks: `kitten`→`sitting` is 3; distance is symmetric; the three Fibonacci versions agree for n ≤ 25; memoized calls are exactly 2n−1.

## Related

[[Programming Fundamentals Graphs, BFS and DFS]] · [[Programming Fundamentals Trees, Heaps and Tries]] · [[Programming Fundamentals Searching and Sorting]] · [[Programming Fundamentals Big-O and Complexity]] · [[System Design Search]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L15 (recursive algorithms, SRT BOT, Fibonacci, memoization, dynamic programming)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 R16 (edit distance)
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: MDN, *JavaScript execution model* (tail calls)

> [!lesson-nav] Programming Fundamentals · 9 of 14
> [[Programming Fundamentals Searching and Sorting|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Paradigms|Next → Paradigms]]
