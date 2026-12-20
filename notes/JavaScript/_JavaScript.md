---
type: map
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]", "[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-12-16
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
aliases: [JavaScript, JavaScript map, JS, ECMAScript]
levels: [junior, mid, senior]
tags: [enriched, javascript, language]
---

# JavaScript

> [!abstract] Build a job feed you can explain
> Begin with language behavior, then implement the algorithms behind search and ranking. Finish by debugging overlapping requests, measuring costs and defending your decisions. Alongside 51 lessons, you have ten worked scenarios, a capstone, 204 interview questions and a game.

## What’s new · 2026-12-15

- **[[JavaScript What Is New|Language and runtime updates]]** tracks additions by edition, changes since November, browser support and the Node 26.15.0 baseline. It is a dated snapshot. Check the linked release sources before relying on newer features.
- **[[JavaScript Fetch and Cancellation|Fetch in practice]]** covers HTTP status, one-use bodies, timeouts and cancellation. Reproduce the race in [[JavaScript Scenario - Stale Search Results]] and compare [[JavaScript Axios and Native Fetch|Axios and Fetch]] against the same local 404.

## Learn in three passes

Build the same job search three times. Start at the first checkpoint you can’t yet complete on your own. The numbered reading order below is there when you want to go deeper.

### Junior · Search a local list

Read [[JavaScript Values and Types]], [[JavaScript Scope and Closures]] and [[JavaScript Array Method Selection#Design and behavior]]. Start with three jobs, two open and one closed. Predict which titles should appear, then write a function that returns the open titles in their original order.

**Ready for mid** when you can repeat the exercise from a blank file, handle an empty list and explain how the answer changes if the caller wants only the first matching job. Try [[JavaScript Interview - Array Methods]] Q1–3 and Q5.

### Mid · Load the list from a server

Follow [[JavaScript Event Loop]] → [[JavaScript Promises and Async Await]] → [[JavaScript Fetch and Cancellation#Trace a request]]. Replace the local list with a request. Use [[JavaScript Designing Testable Modules]] to test the filter without making a network call.

**Ready for senior** when you can demonstrate three outcomes independently. A successful response containing an empty array shows no jobs, a 404 shows an error, and malformed JSON never reaches the filter. Explain which step handles each case. Try [[JavaScript Interview - Network Requests]] Q1, Q4 and Q6.

### Senior · Keep the right results under load

Work through [[JavaScript Scenario - Stale Search Results]] and [[JavaScript Concurrency and Backpressure]]. Then follow [[JavaScript Scenario - Duplicate Jobs Across Pages]] and [[JavaScript Stable Merge Sort]]. Use the [[JavaScript Capstone - Searchable Job Feed#Acceptance tests|capstone acceptance tests]] before opening its solution.

**Ready to defend the design** when you can force an older request to fail after a newer search succeeds, prove that the newer results stay visible and show that at most two page reads run at once. Explain why an edited job can disappear from the results and what happens when scores tie. Try [[JavaScript Interview - Network Requests]] Q10 and [[JavaScript Interview - Concurrency Control]] Q10–11.

## How to study

1. Predict the output before running the example. Explain the first line that disagrees with your prediction.
2. Implement the method or algorithm in an empty file. Write one normal case, one boundary case and one counterexample to a shortcut.
3. Explain the invariant, runtime cost, memory cost and one requirement that would change your choice. Then try the matching set in [[_JavaScript Interview|the interview bank]].
4. Finish with [[JavaScript Capstone - Searchable Job Feed]]. Use its acceptance tests before opening the solution.

The original sandbox uses the [[_Job Board|Job Board]] data model. The new exercises run independently in `job-feed/src/`. Use Node 26.15.0 for the examples, especially Temporal and newer collection methods. Install packages only for the comparisons that use them.

## The journey

```mermaid
flowchart TB
  subgraph why["Start"]
    A["JavaScript Overview"]
  end
  subgraph core["The language core"]
    B["JavaScript Values and Types"] --> C["JavaScript Scope and Closures"] --> D["JavaScript this Keyword"] --> E["JavaScript Prototypes and Classes"] --> F["JavaScript Modules"]
  end
  subgraph async["Running code over time"]
    G["JavaScript Event Loop"] --> H["JavaScript Promises and Async Await"] --> I["JavaScript Iterators and Generators"] --> J["JavaScript Error Handling"]
  end
  subgraph builtins["Modern built-ins"]
    K["JavaScript Collections and Immutability"] --> L["JavaScript Temporal"]
  end
  A --> B
  F --> G
  J --> K
  L --> M["JavaScript Array Method Selection"]
  M --> N["JavaScript Fetch and Cancellation"]
  M --> O["JavaScript Complexity and Correctness Proofs"]
  N --> P["JavaScript Concurrency and Backpressure"]
  O --> Q["JavaScript Heaps and Top K"]
  P --> R["JavaScript Capstone - Searchable Job Feed"]
  Q --> R
  R --> S["_JavaScript Interview"]
  class A,B,C,D,E,F,G,H,I,J,K,L,M,N,O,P,Q,R,S internal-link
```
*The two branches meet when a concurrent client needs to rank results. The tables below give the full order.*

## Reading order

### 1 · Language foundations

| # | Note | You'll learn | The job feed gets… |
|---|---|---|---|
| 1 | [[JavaScript Overview]] | ECMAScript, TC39 stages, what ES2023–ES2026 added | the project and the Node 26 baseline |
| 2 | [[JavaScript Values and Types]] | primitives vs objects, coercion, `===` vs `==`, `??` | URL filters parsed into real types |
| 3 | [[JavaScript Scope and Closures]] | `let`/`const`/`var`, TDZ, closures | `src/filters.js` filter factories |
| 4 | [[JavaScript this Keyword]] | how calls set `this`, arrows, `bind` | a Save button that keeps its `this` |
| 5 | [[JavaScript Prototypes and Classes]] | the prototype chain, classes, `#private`, `extends` | `src/job.js`, the `Job` model |
| 6 | [[JavaScript Modules]] | ESM vs CommonJS, `require(esm)`, JSON imports, top-level `await` | a split codebase and a legacy `.cjs` helper |
| 7 | [[JavaScript Event Loop]] | stack, tasks, microtasks, run-to-completion | predictable log order and a page that doesn't freeze |
| 8 | [[JavaScript Promises and Async Await]] | promise states, `await`, `Promise.all` and friends, timeouts | `src/api.js` with parallel requests |
| 9 | [[JavaScript Iterators and Generators]] | protocols, generators, iterator helpers, async generators | lazy "top 2 remote" and paged loading |
| 10 | [[JavaScript Error Handling]] | custom errors, `cause`, `Error.isError`, `using` | `src/errors.js` and the right screen per failure |
| 11 | [[JavaScript Collections and Immutability]] | `Map`, `Set` methods, `WeakMap`, grouping, copying, `structuredClone` | tag counts, skill matching, safe edits |
| 12 | [[JavaScript Temporal]] | `Instant`, `ZonedDateTime`, `PlainDate`, `Duration` | `src/dates.js`: "posted 2d ago", local times |

### 2 · Methods and data

| # | Lesson | Problem to solve |
|---|---|---|
| 13 | [[JavaScript What Is New]] | Decide which recent features can ship to your actual targets. |
| 14 | [[JavaScript Operators and Destructuring]] | A filter object may omit a field, set it to null or deliberately pass zero. Define the rules before destructuring. |
| 15 | [[JavaScript Array Method Selection]] | A reviewer sees five passes over the same feed. Decide which result each pass promises before trying to fuse them. |
| 16 | [[JavaScript Implementing Map Filter and Find]] | A team replaces a pipeline with one loop and changes the outcome on sparse inputs. Implement three traversal policies side by side. |
| 17 | [[JavaScript Implementing Array Methods]] | An import has gaps. Implement the traversal before trusting a one-liner to compute totals. |
| 18 | [[JavaScript Function Composition and Memoization]] | The same query is normalized for every job. Move query work out of the hot loop before reaching for a cache. |
| 19 | [[JavaScript Strings and Unicode]] | A title preview cuts an emoji in half. Decide whether the limit counts UTF-16 units, code points, visible characters or encoded bytes. |
| 20 | [[JavaScript Numbers BigInt and JSON]] | An imported job id changes by one during parsing. Preserve its decimal representation before converting to Number. |
| 21 | [[JavaScript Regular Expressions]] | A search for C++ throws when treated as a regular expression. Separate user text from the pattern you own. |
| 22 | [[JavaScript Property Descriptors and Symbols]] | A feed export omits internal ranking data. Inspect ownership, visibility and key type before changing the serializer. |
| 23 | [[JavaScript Proxy and Reflect]] | A diagnostics view wants to record which fields a ranking rule reads. Intercept access without editing every rule. |
| 24 | [[JavaScript Internationalization]] | A salary label, a relative date and a sorted company list must follow the reader’s locale. Store raw values and format at the edge. |
| 25 | [[JavaScript Binary Data and Typed Arrays]] | An import sends a two-byte count followed by flags. Decode the format without allocating an object for each byte. |

### 3 · Browser and Node.js engineering

| # | Lesson | Problem to solve |
|---|---|---|
| 26 | [[JavaScript Fetch and Cancellation]] | The feed reports success on a 404 and sometimes displays yesterday’s search. Treat transport, status, parsing, validation and ownership as separate decisions. |
| 27 | [[JavaScript Concurrency and Backpressure]] | The feed can request a hundred company summaries. Bound active work without serializing every request. |
| 28 | [[JavaScript Retry and Cancellation Policy]] | A flaky page request should recover. A canceled search should disappear immediately. Decide who owns the total deadline. |
| 29 | [[JavaScript Memory and Resource Lifetimes]] | A feed accumulates old jobs after navigation. Find the reference that still owns the data before choosing a weaker collection. |
| 30 | [[JavaScript Workers and Shared Memory]] | Computing scores freezes input. Give CPU work to a worker and decide whether the message should copy, transfer or share data. |
| 31 | [[JavaScript Measuring Performance]] | The team wants an index for repeated lookups. Measure construction, lookup and retained memory under a representative workload. |
| 32 | [[JavaScript Designing Testable Modules]] | A ranking change currently requires a network server and a DOM test. Separate calculation from wiring so failures have a smaller search area. |

### 4 · Algorithms and proofs

| # | Lesson | Problem to solve |
|---|---|---|
| 33 | [[JavaScript Complexity and Correctness Proofs]] | Find the highest salary without sorting. A convincing answer must cover empty input, negative values and ties as well as the usual example. |
| 34 | [[JavaScript Hashing and Two Sum]] | Find two distinct job scores that exactly fill a promotion budget. Return positions so repeated values remain distinguishable. |
| 35 | [[JavaScript Two Pointers and Sliding Windows]] | Find the longest contiguous block with at most k distinct employers. Restarting at every position repeats most of the work. |
| 36 | [[JavaScript Binary Search and Boundaries]] | Find the first salary at least a threshold, including duplicate salaries. Return the length when no match exists. |
| 37 | [[JavaScript Stable Merge Sort]] | Merge sorted job pages while keeping earlier arrivals first when scores tie. Implement sorting by recursively producing the two sorted inputs. |
| 38 | [[JavaScript Linked Lists Stacks and Queues]] | Pending imports must run in arrival order. Build a queue that avoids reindexing the remaining jobs on every removal. |
| 39 | [[JavaScript Heaps and Top K]] | Show the three highest scores from a stream without sorting every job. Keep the weakest retained candidate at the root. |
| 40 | [[JavaScript Search Trees and Tries]] | Suggest titles as the user types. Share common prefixes in a trie and keep a terminal flag so a word may also start another word. |
| 41 | [[JavaScript Graph Traversal and Shortest Paths]] | Find the fewest prerequisite hops between two skills. Edges represent directed transitions with equal cost. |
| 42 | [[JavaScript Dependency Ordering and Cycles]] | A feed must load companies and tags before ranking. A cyclic dependency should fail visibly instead of recursing forever. |
| 43 | [[JavaScript Backtracking and Subsets]] | Enumerate all shortlists of exactly k jobs. Generating all permutations creates duplicate groups when order has no meaning. |
| 44 | [[JavaScript Dynamic Programming and Edit Distance]] | A misspelled search should still find a nearby title. Compute the fewest single-symbol insertions, deletions and substitutions. |
| 45 | [[JavaScript Greedy Interval Scheduling]] | Schedule the largest number of nonoverlapping interviews in one room. Each valid interval has a finite start strictly before its finish. Touching endpoints are allowed. |

### 5 · Libraries compared with native JavaScript

| # | Lesson | Problem to solve |
|---|---|---|
| 46 | [[JavaScript Lodash and Native Utilities]] | A user types six letters. Start one trailing search after a pause, but keep a continuously scrolling status indicator updating periodically. |
| 47 | [[JavaScript Zod and Runtime Validation]] | A 200 response contains a numeric id where the UI expects text. Put one validation boundary between parsing and ranking. |
| 48 | [[JavaScript Date Fns and Native Dates]] | A job posted two minutes ago crosses midnight. The product wants yesterday in the viewer’s calendar and exact elapsed minutes in analytics. |
| 49 | [[JavaScript Axios and Native Fetch]] | Switching clients changes which errors reach catch. Keep the job service contract stable during the migration. |
| 50 | [[JavaScript P Limit and Task Queues]] | The dashboard requests one summary per employer. Use a shared limit across independent callers without exposing the queue implementation. |
| 51 | [[JavaScript Vitest and Native Testing]] | A debounce test sometimes passes on a laptop and fails in CI. Control time instead of sleeping for the guessed delay. |

## Practice

| Kind | Note | Trains |
|---|---|---|
| Scenario | [[JavaScript Scenario - Stale Search Results]] | How do you prevent an obsolete failure from hiding current content? |
| Scenario | [[JavaScript Scenario - Importing Sparse Salaries]] | How do you merge averages of unequal pages? |
| Scenario | [[JavaScript Scenario - Duplicate Jobs Across Pages]] | What must be decided when equal revisions disagree? |
| Scenario | [[JavaScript Scenario - A Failing Company Batch]] | How would you retry only the missing companies? |
| Scenario | [[JavaScript Scenario - Cache Eviction Under Load]] | What if the entries vary dramatically in size? |
| Scenario | [[JavaScript Scenario - Unstable Ranked Pages]] | What belongs in a cursor for this ranking? |
| Scenario | [[JavaScript Scenario - Prerequisite Cycle Report]] | How do you report a cycle disconnected from the feed root? |
| Scenario | [[JavaScript Scenario - Unicode Search Highlights]] | How would you support a query of several graphemes? |
| Scenario | [[JavaScript Scenario - Expiring an Interview Deadline]] | How can you tell a gap from an overlap? |
| Scenario | [[JavaScript Scenario - Disposing a Live Feed]] | Why does event cleanup fail to prove a panel is collectible? |
| Capstone | [[JavaScript Capstone - Searchable Job Feed]] | Search, bounded I/O, revision handling, cache and error tests |
| Interview | [[_JavaScript Interview]] | 204 questions across 17 sets, easy through expert |
| Game | [[JavaScript Game - Foundations]] | 4 encounters, 11 challenges and a boss: coercion, closures, event loop, prototypes |

## Reference

- [[_Programming Fundamentals|Programming Fundamentals]] for the underlying data structures and complexity models.
- [[_Web Platform|Web Platform]] and [[_Node Backend|Node Backend]] for the hosts. See [[Web Platform Fetch API]] for the HTTP details.
- [[_TypeScript|TypeScript]] for compile-time checks and [[_Zod|Zod]] for validation at runtime.

## Coverage

- 2026-12-15 · Enriched from 12 to 51 lessons. Language baseline ES2026, selected finished proposals, MDN snapshot 544ba1de34, compatibility data 8.1.13 and Node 26.15.0. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-11-29 javascript docs]]
- 2026-12-15 · Added JavaScript implementations and proofs for 13 algorithm lessons. [[src 2026-12-15 javascript algorithms]]
- 2026-12-15 · Compared six libraries with native options. Package versions and release links live in [[src 2026-12-15 javascript libraries]].

## Further study

The focus is application engineering. Further topics include tagged template DSLs, full Temporal calendars, every Proxy trap, weighted graph algorithms, balanced tree rotations and browser performance traces. Check the updates page for proposed features before trying them.

> [!lesson-nav] JavaScript
> [[Web Platform Scenario - Sign-In Works in Postman but Not in the Browser|← Previous]] · [[index|All topics]] · [[JavaScript Overview|Next → Overview]]
