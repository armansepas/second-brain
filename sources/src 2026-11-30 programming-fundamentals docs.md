---
type: source
status: draft
sources: []
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Programming Fundamentals docs, MIT 6.006 notes]
tags: [programming-fundamentals, algorithms, data-structures]
---

# Programming Fundamentals docs

## Origin

All fetched **2026-11-30**. Raw copy: `raw/2026-11-30 programming-fundamentals-docs/`, safe to delete once you've read this note, because the quotes below hold the key claims.

**Algorithms and data structures**
- **MIT OpenCourseWare 6.006 *Introduction to Algorithms*, Spring 2020.** Instructors: Erik Demaine, Jason Ku and Justin Solomon. These are the lecture-note PDFs from <https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/pages/lecture-notes/>: L1 Introduction, L2 Data Structures, L3 Sorting, L4 Hashing, L5 Linear Sorting, L6 Binary Trees I, L7 Binary Trees II (AVL), L8 Binary Heaps, L9 BFS, L10 DFS, L15 Recursive Algorithms, L16 DP Subproblems, and Recitations 2, 3, 4, 8 and 16 (R16 has edit distance). Saved as `mit/*.pdf` plus `pdftotext` copies.
- **NIST *Dictionary of Algorithms and Data Structures*** (Paul E. Black, ed.): <https://xlinux.nist.gov/dads/HTML/trie.html> (entry modified 2019-02-12) and <https://xlinux.nist.gov/dads/HTML/quicksort.html> (entry modified 2023-04-06).

**JavaScript engine and runtime**
- **MDN Web Docs** raw markdown from `mdn/content`, main branch at commit `e21e38d7e6` (2026-11-29). Pages: *Memory management*, *JavaScript execution model*, *JavaScript data types and data structures*, `Array.prototype.sort`, `Map`, `WeakRef`.
- **ECMAScript spec:** <https://tc39.es/ecma262/>, *Draft ECMA-262 / November 24, 2026* (ECMAScript 2027 draft): the Introduction and the `Map` objects section.
- **V8 blog** raw markdown from `v8/v8.dev`, main branch at commit `031a657803` (2026-07-20). Posts: *Launching Ignition and TurboFan* (2017-05-15), *Getting things sorted in V8* (Simon Zünd, 2018-09-28), *Trash talk: the Orinoco garbage collector* (Peter Marshall, 2019-01-03), *Sparkplug* (Leszek Swirski, 2021-05-27), *Maglev* (Toon Verwaest et al., 2023-12-05). Also fetched but not cited: *concurrent marking*, *Orinoco young generation*, *fast properties*, *elements kinds*, *pointer compression*.
- **V8 source:** `third_party/v8/builtins/array-sort.tq`, compared at two points. At tag `14.6.202.34` (the V8 in Node 26.13.1) it is TimSort. On `main` (last change `60110c787e`, 2026-10-29) it is PowerSort.
- **Node.js docs** at tag `v26.13.1`: `doc/api/test.md` (`node:test`) and `doc/api/worker_threads.md`.

**Python** (<https://docs.python.org/3/>, which served the **Python 3.15.2** documentation on 2026-11-30)
- Glossary, *Functional Programming HOWTO*, *Sorting Techniques*, `gc`, `sys`, `heapq`, `bisect`, `collections`, `concurrent.futures`, built-in types (`stdtypes`), data model, *Errors and Exceptions* tutorial, *Python support for free threading*, *What's New in Python 3.14* and *3.15*.
- `Objects/listsort.txt` from `python/cpython` main at commit `0423fc6ca4` (2026-11-29).

**Go** (language spec "go1.27 (May 26, 2026)")
- <https://go.dev/doc/faq>, <https://go.dev/doc/gc-guide>, <https://go.dev/ref/spec>, *Effective Go*, Go 1.19 release notes, and the `slices` and `container/heap` docs on pkg.go.dev.
- Go blog: *Concurrency is not parallelism* (Andrew Gerrand, 2013-01-16, about Rob Pike's talk), *Errors are values* (Rob Pike, 2015-01-12), *Faster Go maps with Swiss Tables* (Michael Pratt, 2025-02-26).

**Design and testing** (these are opinions, attributed to their authors)
- Robert C. Martin, *Solid Relevance* (2020-10-18) and *The Single Responsibility Principle* (2014-05-08), on blog.cleancoder.com.
- Martin Fowler, *BeckDesignRules* (2015-03-02), *TestPyramid* (2012-05-01) and *The Practical Test Pyramid* (Ham Vocke, on martinfowler.com).
- *The Rust Programming Language* book, ch. 9 *Error Handling* and 9.2 *Recoverable Errors with Result* (doc.rust-lang.org/book).

**Runtimes used to verify the code:** Node 26.13.1 (V8 14.6.202.34), TypeScript 7.0.2, Python 3.14.10 (standard GIL build), Go 1.27.4.

## Summary

Algorithms are judged by counting operations as the input grows, ignoring constants (asymptotic notation). A data structure is a representation that supports an interface: a *sequence* (arrays, linked lists, dynamic arrays) or a *set* (sorted arrays, hash tables, balanced trees, heaps), each with different costs per operation.
Sorting, searching, BFS/DFS and dynamic programming ("recurse but re-use") are the core algorithm families. Real runtimes add engineering: V8 tiers code through an interpreter and JIT compilers, uses a generational mark-and-sweep GC, and sorts with TimSort (PowerSort on V8 main). CPython interprets bytecode and counts references. Go compiles ahead of time and uses escape analysis plus a non-moving mark-sweep GC.
Paradigms (procedural, OOP, functional), SOLID and Beck's simple-design rules are ways to organise code. Errors can be exceptions or values. Concurrency means dealing with many things at once; parallelism means doing many things at once.

## Key quotes

**Model, complexity, data structures (MIT 6.006)**
- "Asymptotic Notation: ignore constant factors and low order terms" (L1, Efficiency)
- "Model of Computation • Specification for what operations on the machine can be performed in O(1) time" (L1)
- "Interface is a specification: what operations are supported (the problem!) • Data structure is a representation: how operations are supported (the solution!)" (L2)
- "stack insert last(x) and delete last() · queue insert last(x) and delete first()" (L2, special case interfaces)
- "Linked List Sequence • Pointer data structure (this is not related to a Python “list”) • Each item stored in a node which contains a pointer to the next node in sequence" (L2)
- "Whenever array is full (r = 1), allocate Θ(n) extra space at end … A single operation can take Θ(n) time for reallocation • However, any sequence of Θ(n) operations takes Θ(n) time" (L2, Dynamic Array)
- "Operation has amortized cost T (n) if k operations cost at most ≤ kT (n)" (L2, Amortized Analysis)
- "Python List append and pop are amortized O(1) time, other operations can be O(n)!" (L2)
- "Always exists keys a, b such that h(a) = h(b) → Collision! … store somewhere else in the array (open addressing) … store in another data structure supporting dynamic set interface (chaining)" (L4)
- "If n/m far from 1, rebuild with new randomly chosen hash function for new size m • Same analysis as dynamic arrays, cost can be amortized over many dynamic operations" (L4)
- "Height ≥ ⌈lg(n + 1)⌉ − 1 = Ω(log n) … Sorted arrays achieve this bound!" (L4, comparison search lower bound)
- "Thus height lower bounded by log(n!) ≥ log((n/2)^(n/2)) = Ω(n log n)" (L5, comparison sort lower bound)
- "Want sort to be stable: repeated keys appear in output in same order as input" (L5)
- "A sort is in place if it uses O(1) extra space" (L3)
- "Set Binary Tree (a.k.a. Binary Search Tree / BST): Traversal order is sorted order increasing by key" (L6)
- "Idea: Design operations to run in O(h) time for root height h, and maintain h = O(log n)" (L6)
- "A binary tree that maintains O(log n) height under dynamic operations is called balanced … (Red-Black Trees, Splay Trees, 2-3 Trees, . . . ) … AVL Tree (Adelson-Velsky and Landis, 1962)" (L7)
- "Root is at index 0 … left(i) = 2i + 1 · right(i) = 2i + 2 · parent(i) = ⌊(i − 1)/2⌋" (L8, implicit complete tree)
- "Max-Heap Property at node i: Q[i] ≥ Q[j] for j ∈ {left(i), right(i)}" (L8) · "So can build heap in O(n) time" (L8)
- "Graph G = (V, E) is a set of vertices V and a set of pairs of vertices E ⊆ V × V" (L9)
- "graph storable in Θ(|V| + |E|) space" (L9, Graph Representations)
- "Idea! Explore graph nodes in increasing order of distance" (L9, BFS) · "So breadth-first search runs in linear time! O(|V| + |E|)" (L9)
- "Idea! Visit outgoing adjacencies recursively, but never revisit a vertex" (L10, DFS)
- "Claim: If G = (V, E) is a DAG, the reverse of a finishing order is a topological order" (L10)
- "Claim: If G contains a cycle, Full-DFS will traverse an edge from v to an ancestor of v." (L10)

**Recursion and dynamic programming (MIT 6.006)**
- "Dependency graph of recursive calls must be acyclic (if can terminate)" (L15)
- "How to solve a problem recursively (SRT BOT) 1. Subproblem definition 2. Relate subproblem solutions recursively 3. Topological order on subproblems 4. Base cases of relation 5. Original problem solution via subproblem(s) 6. Time analysis" (L15)
- "Subproblem F(k) computed more than once!" (L15, Fibonacci) · "Top down: record subproblem solutions in a memo and re-use (recursion + memoization) · Bottom up: solve subproblems in topological sort order (usually via loops)" (L15)
- "Dynamic programming if subproblem dependencies overlap (DAG, in-degree > 1) • “Recurse but re-use” … • “Careful brute force”" (L15)
- "edit distance, the minimum number of edits that will transform string A into string B. An edit may be one of three operations: delete a character of A, replace a character of A with another letter, and insert a character" (R16) · "x(i, 0) = i, x(0, j) = j" (R16, base cases)

**Quicksort and tries (NIST DADS)**
- "Quicksort has running time Θ(n²) in the worst case, but it is typically O(n log n). In practical situations, a finely tuned implementation of quicksort beats most sort algorithms" (quicksort)
- "[trie:] A tree for storing strings in which there is one node for every common prefix." (trie) · "The name comes from reTRIEval and is pronounced, "tree"." (trie)

**How programs run**
- "All JavaScript code is first compiled to ignition bytecode, and executed by interpreting it. During execution V8 tracks how the program behaves, including tracking object shapes and types. Both the runtime execution metadata and bytecode are fed into the optimizing compiler to generate high-performance, often speculative, machine code" (V8, Maglev)
- "in 2021 we introduced a new baseline JIT called Sparkplug. It’s designed to compile bytecode to equivalent machine code almost instantaneously." (V8, Maglev)
- "Sparkplug compiles directly to machine code in a single linear pass over the bytecode" (V8, Sparkplug)
- "Given that Maglev can use speculative information that it checks at runtime, Maglev code needs to be able to deoptimize." (V8, Maglev)
- "Python source code is compiled into bytecode, the internal representation of a Python program in the CPython interpreter." (Python glossary, bytecode)
- "Python is an interpreted language, as opposed to a compiled one, though the distinction can be blurry because of the presence of the bytecode compiler." (Python glossary, interpreted)
- "The official macOS and Windows release binaries now include an experimental just-in-time (JIT) compiler. Although it is not recommended for production use, it can be tested by setting PYTHON_JIT=1" (What's New 3.14)
- "Results from the pyperformance benchmark suite report a 7-8% geometric mean performance improvement for the JIT over the standard CPython interpreter … on x86-64 Linux." (What's New 3.15)
- "The linker in the gc toolchain creates statically-linked binaries by default. All Go binaries therefore include the Go runtime" (Go FAQ)

**Memory**
- "JavaScript automatically allocates memory when objects are created and frees it when they are not used anymore (garbage collection)." (MDN, Memory management)
- "No modern JavaScript engine uses reference-counting for garbage collection anymore." (MDN) · "Circular references are a common cause of memory leaks." (MDN, on reference counting)
- "This algorithm reduces the definition of "an object is no longer needed" to "an object is unreachable"." (MDN, mark-and-sweep) · "Currently, all modern engines ship a mark-and-sweep garbage collector." (MDN)
- "It is also not possible to programmatically trigger garbage collection in JavaScript" (MDN)
- "Heap (of objects): this is just a name to denote a large (mostly unstructured) region of memory." · "Stack (of execution contexts): this is what's known as a call stack … It's called a stack because it's last-in-first-out." (MDN, Execution model)
- "All types except Object define immutable values represented directly at the lowest level of the language. We refer to values of these types as primitive values." (MDN, Data structures)
- "“The Generational Hypothesis”. This basically states that most objects die young." (V8, Trash talk) · "The Orinoco project has taken a sequential, stop-the-world garbage collector and transformed it into a mostly parallel and concurrent collector with incremental fallback." (V8, Trash talk)
- "Python performs garbage collection via reference counting and a cyclic garbage collector that is able to detect and break reference cycles." (Python glossary)
- "From a correctness standpoint, you don’t need to know. Each variable in Go exists as long as there are references to it." · "if the compiler cannot prove that the variable is not referenced after the function returns, then the compiler must allocate the variable on the garbage-collected heap to avoid dangling pointer errors." (Go FAQ)
- "Go's GC uses the mark-sweep technique … Go has a non-moving GC." (Go GC guide) · "GOGC determines the trade-off between GC CPU and memory." (Go GC guide)
- "This limit prevents infinite recursion from causing an overflow of the C stack and crashing Python." (Python `sys.getrecursionlimit`)
- "In strict mode only, if a function call is in tail position, the engine is required to discard the current execution context … Currently, only Safari (JavaScriptCore) implements PTC" (MDN, Execution model)

**Built-in collections and sorts**
- "Maps must be implemented using either hash tables or other mechanisms that, on average, provide access times that are sublinear on the number of elements in the collection." (ECMA-262, Map objects)
- "Iteration happens in insertion order" (MDN, Map) · "Distinct key values are discriminated using the semantics of the SameValueZero comparison algorithm." (ECMA-262)
- "Dictionaries preserve insertion order." · "Changed in version 3.7: Dictionary order is guaranteed to be insertion order." (Python stdtypes)
- "An object is hashable if it has a hash value which never changes during its lifetime" (Python glossary)
- "A set object is an unordered collection of distinct hashable objects." (Python stdtypes)
- "Deques support thread-safe, memory efficient appends and pops from either side of the deque with approximately the same O(1) performance in either direction." (Python `collections`)
- "A slice, once initialized, is always associated with an underlying array that holds its elements. A slice therefore shares storage with its array and with other slices of the same array" (Go spec, Slice types)
- "This module provides an implementation of the heap queue algorithm, also known as the priority queue algorithm." (Python `heapq`) · "Package heap provides heap operations for any type that implements heap.Interface." (Go `container/heap`)
- "The iteration order over maps is not specified and is not guaranteed to be the same from one iteration to the next." (Go spec, For statements with range clause)
- "Go 1.24 includes a completely new implementation of the built-in map type, based on the Swiss Table design." · "Swiss Tables are a form of open-addressed hash table" (Go blog, Swiss Tables)
- "The default sort order is ascending, built upon converting the elements into strings, then comparing their sequences of UTF-16 code unit values." (MDN, Array.prototype.sort) · "Since version 10 (or ECMAScript 2019), the specification dictates that Array.prototype.sort is stable." (MDN)
- "Starting with V8 v7.0 / Chrome 70, Array.prototype.sort is stable." · "Timsort, initially developed by Tim Peters for Python in 2002, could best be described as an adaptive stable Mergesort variant." · "already-sorted sequences are sorted in 𝒪(n) … The worst case is 𝒪(n log n)." (V8, Getting things sorted)
- "The basis is a Quicksort with an Insertion Sort fall-back for shorter arrays (length < 10) … The downside is that it’s not a stable algorithm and there’s a chance the algorithm hits the worst-case scenario where QuickSort degrades to 𝒪(n²)." (V8, about the pre-v7.0 sort)
- "This file implements a stable, adaptive merge sort variant called PowerSort." (V8 `array-sort.tq`, main, 2026-10) vs "…called TimSort." (same file at 14.6.202.34)
- "The code now uses the "powersort" merge strategy from: "Nearly-Optimal Mergesorts…" J. Ian Munro and Sebastian Wild" (CPython listsort.txt)
- "Sorts are guaranteed to be stable." (Python Sorting Techniques)
- "The sorting algorithm has been rewritten to use pattern-defeating quicksort, which is faster for several common scenarios." (Go 1.19 release notes, sort) · "SortFunc sorts the slice x in ascending order … This sort is not guaranteed to be stable." (pkg.go.dev slices)
- "BinarySearch searches for target in a sorted slice and returns the earliest position where target is found, or the position where target would appear in the sort order" (pkg.go.dev slices)

**Paradigms and design**
- "Most programming languages are procedural: programs are lists of instructions that tell the computer what to do with the program’s input." (Python Functional HOWTO)
- "Object-oriented programs manipulate collections of objects. Objects have internal state and support methods that query or modify this internal state in some way." (Python Functional HOWTO)
- "Functional programming decomposes a problem into a set of functions. Ideally, functions only take inputs and produce outputs, and don’t have any internal state that affects the output produced for a given input." (Python Functional HOWTO)
- "Functions that have no side effects at all are called purely functional." (Python Functional HOWTO) · "Lisp, C++, and Python are multi-paradigm" (Python Functional HOWTO)
- "Yes and no. Although Go has types and methods and allows an object-oriented style of programming, there is no type hierarchy." (Go FAQ, Is Go an object-oriented language?)
- Robert C. Martin, *Solid Relevance*: "SRP … Gather together the things that change for the same reasons. Separate things that change for different reasons." · "OCP … A Module should be open for extension but closed for modification." · "LSP … A program that uses an interface must not be confused by an implementation of that interface." · "ISP … Keep interfaces small so that users don’t end up depending on things they don’t need." · "DIP … Depend in the direction of abstraction. High level modules should not depend upon low level details."
- Martin quotes the critic he answers: Dan North's position on SOLID is "Just write simple code". Martin replies: "The best way to make a complicated mess is to tell everyone to “just be simple” and give them no further guidance."
- Martin, SRP post: "This principle is about people."
- Fowler, *BeckDesignRules*: "Passes the tests · Reveals intention · No duplication · Fewest elements" · "The rules are in priority order"

**Errors**
- "Rust groups errors into two major categories: recoverable and unrecoverable errors." · "Rust doesn’t have exceptions. Instead, it has the type Result<T, E> for recoverable errors and the panic! macro" (Rust book ch. 9)
- "Errors are values. Values can be programmed, and since errors are values, errors can be programmed." (Go blog, Errors are values)
- "EAFP: Easier to ask for forgiveness than permission … LBYL: Look before you leap … In a multi-threaded environment, the LBYL approach can risk introducing a race condition between “the looking” and “the leaping”." (Python glossary)

**Concurrency**
- "In programming, concurrency is the composition of independently executing processes, while parallelism is the simultaneous execution of (possibly related) computations. Concurrency is about dealing with lots of things at once. Parallelism is about doing lots of things at once." (Go blog, Concurrency is not parallelism)
- "Each job is processed completely before any other job is processed." (MDN, Run-to-completion) · "An agent is a thread, which means the interpreter can only process one statement at a time." (MDN, Execution model)
- "Workers (threads) are useful for performing CPU-intensive JavaScript operations. They do not help much with I/O-intensive work." (Node worker_threads) · "Unlike `child_process` or `cluster`, `worker_threads` can share memory. They do so by transferring `ArrayBuffer` instances or sharing `SharedArrayBuffer` instances." (Node worker_threads)
- "A diagram consisting of two agents: one HTML page and one worker. Each has its own stack containing execution contexts, heap containing objects, and queue containing jobs." (MDN, Execution model, diagram alt text)
- "Goroutines are multiplexed onto multiple OS threads so if one should block, such as while waiting for I/O, others continue to run." (*Effective Go*, Goroutines)
- "ProcessPoolExecutor uses the multiprocessing module, which allows it to side-step the Global Interpreter Lock but also means that only picklable objects can be executed and returned." · InterpreterPoolExecutor, "Added in version 3.14": "Each interpreter has its own Global Interpreter Lock, so code running in one interpreter can run on one CPU core, while code in another interpreter runs unblocked on a different core." (Python `concurrent.futures`)
- "[Global interpreter lock:] The mechanism used by the CPython interpreter to assure that only one thread executes Python bytecode at a time." (Python glossary) · "the GIL is always released when doing I/O." (Python glossary)
- "The free-threaded build of Python is now supported and no longer experimental. This is the start of phase II where free-threaded Python is officially supported but still optional." (What's New 3.14)
- "Immutable objects are inherently thread-safe because their state cannot be modified after creation" (Python glossary)

**Testing**
- "The test pyramid is a way of thinking about how different kinds of automated tests should be used to create a balanced portfolio. Its essential point is that you should have many more low-level UnitTests than high level BroadStackTests running through a GUI." (Fowler, TestPyramid)
- "tests that run end-to-end through the UI are: brittle, expensive to write, and time consuming to run." (Fowler) · "before fixing a bug exposed by a high level test, you should replicate the bug with a unit test." (Fowler)
- "Most people know about the the Test Pyramid due to Mike Cohn, when he described it in his 2009 book Succeeding with Agile." (Fowler)
- "The `node:test` module facilitates the creation of JavaScript tests." · "Stability: 2 - Stable" (Node test runner docs, v26.13.1)

## Notes created

[[_Programming Fundamentals|Programming Fundamentals]] (entry) · [[Programming Fundamentals How Programs Run]] · [[Programming Fundamentals Memory, Stack and Heap]] · [[Programming Fundamentals Big-O and Complexity]] · [[Programming Fundamentals Arrays, Lists, Stacks and Queues]] · [[Programming Fundamentals Hash Maps and Sets]] · [[Programming Fundamentals Trees, Heaps and Tries]] · [[Programming Fundamentals Graphs, BFS and DFS]] · [[Programming Fundamentals Searching and Sorting]] · [[Programming Fundamentals Recursion and Dynamic Programming]] · [[Programming Fundamentals Paradigms]] · [[Programming Fundamentals SOLID and Clean Code]] · [[Programming Fundamentals Error Handling]] · [[Programming Fundamentals Concurrency and Parallelism]] · [[Programming Fundamentals Testing Basics]]

## Not captured yet

Weighted shortest paths (Dijkstra, Bellman-Ford: 6.006 L11–L14) · counting and radix sort details (L5) · AVL rotations in code (L7) · DP lectures L17–L19 · amortised analysis proofs (6.046) · type systems · bit manipulation
