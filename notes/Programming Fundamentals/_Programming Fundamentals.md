---
type: map
status: draft
sources: ["[[src 2026-11-30 programming-fundamentals docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Programming Fundamentals, Programming Fundamentals map, CS fundamentals]
tags: [programming-fundamentals, algorithms, data-structures]
---

# Programming Fundamentals

> [!abstract] What this topic is
> The language-agnostic ideas underneath every other dev topic in the vault: how code actually runs and uses memory, the core data structures and algorithms with their Big-O costs, the main paradigms and design principles, and how to handle errors, concurrency and tests.
> After reading it you can predict how code will scale before you run it, pick the right structure for a job, and explain *why* a runtime behaves the way it does. Examples are in TypeScript, with Python and Go contrasts where the difference teaches something.

## The running example

**The job board's nightly import and search** (see [[_Job Board|Job Board]]). Every night it pulls about 50,000 postings from partner feeds, removes duplicates, indexes them, computes salary stats and sends alert emails. During the day it serves lookups, salary filters, tag autocomplete and "did you mean…?" search.
Each note solves one real piece of that pipeline, and every example is runnable and tested.

## The journey

```mermaid
flowchart TB
  subgraph run["How code runs"]
    A["Programming Fundamentals How Programs Run"] --> B["Programming Fundamentals Memory, Stack and Heap"]
  end
  subgraph ds["Data structures"]
    C["Programming Fundamentals Big-O and Complexity"] --> D["Programming Fundamentals Arrays, Lists, Stacks and Queues"] --> E["Programming Fundamentals Hash Maps and Sets"] --> F["Programming Fundamentals Trees, Heaps and Tries"]
  end
  subgraph algo["Algorithms"]
    G["Programming Fundamentals Graphs, BFS and DFS"] --> H["Programming Fundamentals Searching and Sorting"] --> I["Programming Fundamentals Recursion and Dynamic Programming"]
  end
  subgraph craft["Writing good code"]
    J["Programming Fundamentals Paradigms"] --> K["Programming Fundamentals SOLID and Clean Code"] --> L["Programming Fundamentals Error Handling"] --> M["Programming Fundamentals Concurrency and Parallelism"] --> N["Programming Fundamentals Testing Basics"]
  end
  B --> C
  F --> G
  I --> J
  class A,B,C,D,E,F,G,H,I,J,K,L,M,N internal-link
```
*Click a box to open that note. Read top to bottom, left to right. Big-O comes first among the data structures because every later note uses it.*

## Reading order

| # | Note | You'll learn | The job board gets… |
|---|---|---|---|
| 1 | [[Programming Fundamentals How Programs Run]] | compiled vs interpreted vs JIT; V8's tiers; deoptimization | why the Node importer speeds up, and why a string salary slowed it down |
| 2 | [[Programming Fundamentals Memory, Stack and Heap]] | call stack, heap, values vs references, GC, leaks | the preview bug (shared `tags`) and the cache leak, fixed |
| 3 | [[Programming Fundamentals Big-O and Complexity]] | O/Ω/Θ, time vs space, worst/expected/amortised | dedupe from O(n²) to O(n): 2 s → 3 ms at 8,000 jobs |
| 4 | [[Programming Fundamentals Arrays, Lists, Stacks and Queues]] | arrays, dynamic arrays, linked lists, stacks, queues | an undo stack, and an import queue that doesn't use `shift()` |
| 5 | [[Programming Fundamentals Hash Maps and Sets]] | hashing, collisions, load factor, built-in map guarantees | O(1) lookup by id, grouping by company |
| 6 | [[Programming Fundamentals Trees, Heaps and Tries]] | BSTs and balance, heaps and priority queues, tries | top-10 salaries via a heap, tag autocomplete via a trie |
| 7 | [[Programming Fundamentals Graphs, BFS and DFS]] | adjacency lists, BFS shortest paths, DFS, topological sort, cycles | skill distance for matching; a nightly pipeline that refuses cycles |
| 8 | [[Programming Fundamentals Searching and Sorting]] | binary search, insertion/merge/quick sort, stability, built-in sorts | a fast salary-range filter, a correct multi-key sort |
| 9 | [[Programming Fundamentals Recursion and Dynamic Programming]] | recursion, memoization, bottom-up DP, SRT BOT, edit distance | category counts, "did you mean Frontend Engineer?" |
| 10 | [[Programming Fundamentals Paradigms]] | procedural, OOP, functional, declarative | salary-per-tag stats three ways (plus SQL) |
| 11 | [[Programming Fundamentals SOLID and Clean Code]] | SOLID (Martin) and its critics, Beck's simple design | an alert sender you can extend and test |
| 12 | [[Programming Fundamentals Error Handling]] | expected errors vs bugs, exceptions vs Result values, fail fast | an import that keeps good rows and reports bad ones |
| 13 | [[Programming Fundamentals Concurrency and Parallelism]] | concurrency vs parallelism, races, workers, GIL | feeds fetched in 200 ms, hashing on 4 cores, a lost update fixed |
| 14 | [[Programming Fundamentals Testing Basics]] | unit/integration/e2e, oracles, complexity tests, fakes | the 20-test suite that verifies this whole topic |

## Practice

Coming next: scenarios (interview-style problems worked end to end) and a capstone.

| Kind | Note | Trains |
|---|---|---|

## Reference

- Source: [[src 2026-11-30 programming-fundamentals docs]] (MIT 6.006 Spring 2020, MDN, V8 blog, Python 3.15 docs, Go docs, Martin, Fowler, Rust book)
- Language specifics live in their topics: [[_JavaScript|JavaScript]] · [[_TypeScript|TypeScript]] · [[_Go|Go]] · [[_Python|Python]] · [[_Node Backend|Node Backend]]
- At architecture scale: [[_Project Architectures|Project Architectures]] · [[_System Design|System Design]]

## Not covered yet

- Weighted shortest paths (Dijkstra, Bellman-Ford) and minimum spanning trees
- Balanced-tree internals (AVL and red-black rotations in code), B-trees
- Counting and radix sort (linear-time sorts for small integer keys)
- More DP patterns: knapsack, longest increasing subsequence, DP on trees
- Greedy algorithms, and NP-completeness ("when no efficient algorithm exists")
- Bit manipulation and number representation (two's complement, IEEE 754 floats)
- Type systems in general (static vs dynamic, nominal vs structural)
- Memory-unsafe languages: manual `malloc`/`free` in C, ownership in Rust (*no topic yet* for either)
- Concurrency primitives in depth: mutexes, semaphores, deadlock, lock-free structures
- Property-based testing libraries (fast-check, Hypothesis) and mutation testing

> [!lesson-nav] Programming Fundamentals
> [[index|All topics]] · [[Programming Fundamentals How Programs Run|Next → How Programs Run]]
