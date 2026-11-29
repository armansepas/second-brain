---
type: map
status: draft
sources: ["[[src 2026-11-29 programming-fundamentals docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
aliases: [Programming Fundamentals, Programming Fundamentals map, CS fundamentals, DSA]
tags: [programming-fundamentals, algorithms, data-structures, design]
---

# Programming Fundamentals

> [!abstract] What this topic is
> The language-agnostic basics under every stack: how code runs and uses memory, the core data structures and algorithms with their Big-O costs, and the design habits (paradigms, SOLID, error handling, concurrency, testing) that keep programs correct as they grow.
> By the end you can pick the right data structure for a job, predict how code scales before running it, and structure, test and parallelize a small TypeScript library, and read the same ideas in Python and Go.

## The running example

You're building **the job search engine**: a small TypeScript library that filters, ranks and searches the job board's `Job` records (the shared model in [[_Job Board|Job Board]]).
Each note adds one capability: a duplicate check, a tag index, salary range search, top-k, title autocomplete, typo-tolerant search, "related jobs", a feed importer, safe error handling, parallel scoring, and the tests that hold it together. Small Python and Go versions show what changes between languages.

```text
job-search/
├─ src/
│  ├─ jobs.ts          # the Job type + sample data
│  ├─ bigo.ts          # duplicate detection, O(n²) vs O(n)
│  ├─ linear.ts        # stack, queue, linked list
│  ├─ hashing.ts       # id index, tag index
│  ├─ recursion.ts     # region tree, fib, edit distance
│  ├─ sorting.ts       # binary search, merge sort
│  ├─ trees.ts         # BST, min-heap, trie
│  ├─ graphs.ts        # skill graph, BFS, DFS
│  ├─ paradigms.ts     # the shortlist, three ways
│  ├─ solid.ts         # JobSource / JobStore / JobImporter
│  ├─ errors.ts        # Result, FeedError, finally
│  └─ concurrency.ts   # Promise.all, races (+ parallel.ts, score-worker.ts)
└─ test/               # node --test finds these by default
```
*One module per concept, so each note's code stands alone. Tests live in `test/` because `node --test` picks that folder up with no config.*

## The journey

```mermaid
flowchart LR
  subgraph run["How code runs"]
    A["Programming Fundamentals How Programs Run"] --> B["Programming Fundamentals Memory and References"]
  end
  subgraph ds["Data structures"]
    C["Programming Fundamentals Big-O"] --> D["Programming Fundamentals Linear Data Structures"] --> E["Programming Fundamentals Hash Maps and Sets"]
  end
  subgraph algo["Algorithms"]
    F["Programming Fundamentals Recursion and Dynamic Programming"] --> G["Programming Fundamentals Searching and Sorting"] --> H["Programming Fundamentals Trees and Heaps"] --> I["Programming Fundamentals Graphs and Traversal"]
  end
  subgraph design["Design"]
    J["Programming Fundamentals Paradigms"] --> K["Programming Fundamentals SOLID and Clean Code"]
  end
  subgraph robust["Robust programs"]
    L["Programming Fundamentals Error Handling"] --> M["Programming Fundamentals Concurrency and Parallelism"] --> N["Programming Fundamentals Testing Basics"]
  end
  B --> C
  E --> F
  I --> J
  K --> L
  class A,B,C,D,E,F,G,H,I,J,K,L,M,N internal-link
```
*Click a box to open that note. Read left to right. The Design and Robust groups can be read on their own once you know Memory and References.*

## Reading order

| # | Note | You'll learn | The job search engine gets… |
|---|---|---|---|
| 1 | [[Programming Fundamentals How Programs Run]] | AOT vs interpreter vs JIT, bytecode, type erasure | a filter that runs in TS, Python and Go |
| 2 | [[Programming Fundamentals Memory and References]] | stack vs heap, values vs references, shallow vs deep copy, GC | a Saved-jobs feature without leaking edits |
| 3 | [[Programming Fundamentals Big-O]] | asymptotic notation, reading costs from code, amortized | duplicate detection, O(n²) → O(n) |
| 4 | [[Programming Fundamentals Linear Data Structures]] | arrays, linked lists, stacks, queues, deques | a back button and an indexing queue |
| 5 | [[Programming Fundamentals Hash Maps and Sets]] | hashing, collisions, `Map`/`Set`, inverted index | lookup by id and search by tags |
| 6 | [[Programming Fundamentals Recursion and Dynamic Programming]] | base cases, the call stack, memoization, bottom-up, SRT BOT | jobs per region and typo-tolerant search |
| 7 | [[Programming Fundamentals Searching and Sorting]] | linear vs binary search, merge/insertion sort, built-in sort | the salary slider and multi-key ordering |
| 8 | [[Programming Fundamentals Trees and Heaps]] | BSTs, heaps as priority queues, tries | top-k best-paid and title autocomplete |
| 9 | [[Programming Fundamentals Graphs and Traversal]] | adjacency lists, BFS, DFS, components | "related jobs" via a skill graph |
| 10 | [[Programming Fundamentals Paradigms]] | procedural, OOP, functional, declarative; closures | one shortlist written three ways |
| 11 | [[Programming Fundamentals SOLID and Clean Code]] | SRP, OCP, LSP, ISP, DIP, DRY, YAGNI, Beck's rules | a pluggable feed importer |
| 12 | [[Programming Fundamentals Error Handling]] | exceptions, `cause`, Result values, `finally`, Go/Python styles | an import that survives bad feeds |
| 13 | [[Programming Fundamentals Concurrency and Parallelism]] | event loop, `Promise.all`, workers, goroutines, the GIL, races | concurrent feed fetches, parallel scoring, a safe Apply |
| 14 | [[Programming Fundamentals Testing Basics]] | unit tests, the test pyramid, test doubles, `node:test` | 18 passing tests |

## Practice

*Coming next.*

| Kind | Note | Trains |
|---|---|---|
| — | none yet | — |

## Related topics

- [[_TypeScript|TypeScript]]: the language used for every example here (types, unions, `tsconfig`)
- [[_JavaScript|JavaScript]] · [[_Python|Python]] · [[_Go|Go]]: the languages behind the contrasts
- [[_Node Backend|Node Backend]]: the runtime for the event loop, workers and `node:test`
- [[_SQL|SQL]] · [[_PostgreSQL|PostgreSQL]]: declarative queries, indexes, unique constraints
- [[_System Design|System Design]] · [[_Project Architectures|Project Architectures]]: the same ideas at the scale of services
- [[_Code Quality|Code Quality]]: linting and formatting to enforce clean-code rules
- [[_Zod|Zod]]: validation at the edges ([[Programming Fundamentals Error Handling]])

## Not covered yet

- Weighted shortest paths (Dijkstra, Bellman-Ford), topological sort, minimum spanning trees
- Balanced trees (AVL, red-black) and B-trees in depth
- Linear-time sorting (counting, radix) and the Ω(n log n) comparison-sort lower bound
- Greedy algorithms, divide-and-conquer beyond merge sort, NP-completeness
- Bit manipulation, number representation (two's complement, IEEE 754 in depth)
- Design patterns (Gang of Four), dependency-injection containers
- Property-based testing, mutation testing, test coverage strategy
- Memory models, atomics, `SharedArrayBuffer`, lock-free structures

Source: [[src 2026-11-29 programming-fundamentals docs]]
