---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-11-29 javascript docs]]"]
created: 2026-11-29
updated: 2026-12-15
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid, senior]
aliases: [iterators, generators, iterable protocol, Symbol.iterator, yield, iterator helpers, Iterator.from, Iterator.concat, async generators, for await]
tags: [enriched, javascript, language]
---

# JavaScript Iterators and Generators

> [!abstract] In one breath
> An **iterator** hands out values one at a time through `next()`; anything with a `[Symbol.iterator]()` method is **iterable** and works with `for…of` and spread. **Generators** (`function*`) are the easy way to write one. Since ES2025, iterators have their own lazy `map`/`filter`/`take` **helpers**, and ES2026 added `Iterator.concat`.

## The story

The jobs API returns results in pages of 20. The feed wants "the first 2 remote jobs", but loading every page into one array just to take two is wasteful.
You also want `for (const job of jobList)` to work on your own `JobList` class, and to step through pages with `for await` without writing page-counter bookkeeping in every caller.

## The picture

```mermaid
sequenceDiagram
  participant C as toArray()
  participant Take as .take(2)
  participant Map as .map(title)
  participant Filter as .filter(remote)
  participant Src as jobs.values()
  C->>Take: next()
  Take->>Map: next()
  Map->>Filter: next()
  Filter->>Src: next()
  Src-->>Filter: j1 (remote)
  Filter-->>Map: j1
  Map-->>Take: "Frontend Engineer"
  Take-->>C: "Frontend Engineer"
  Note over C,Src: repeats only until take(2) is satisfied, so j4 is never read
```
*Iterator helpers are lazy: each value is pulled through the whole chain on demand, one at a time. No intermediate arrays.*[^1]

## How it works

### 1. The two protocols
- **Iterator:** an object with `next()` that returns `{ value, done }`.
- **Iterable:** an object whose `[Symbol.iterator]()` returns an iterator. Arrays, strings, `Map`, `Set` and generators are iterable.[^2]
```js
const it = ["react", "node"][Symbol.iterator]()
it.next()   // { value: "react", done: false }
it.next()   // { value: "node", done: false }
it.next()   // { value: undefined, done: true }
```
"Iterating over an iterator is said to consume the iterator, because it is generally only possible to do once."[^2]

### 2. Generators
"When called, generator functions do not initially execute their code. Instead, they return a special type of iterator, called a Generator." Each `next()` runs the body until the next `yield`.[^2]

**Pattern**
```js
function* naturals() {
  let n = 1
  while (true) yield n++        // infinite is fine: nothing runs until someone asks
}
```

**In the job feed:** make `JobList` iterable, yielding only open jobs.
```js
class JobList {
  #jobs
  constructor(jobs) { this.#jobs = jobs }
  *[Symbol.iterator]() {                       // a generator method
    for (const job of this.#jobs) if (job.status === "open") yield job
  }
}
const list = new JobList(jobs)
const openIds = [...list].map((j) => j.id)   // ["j1", "j2", "j3"]: the closed j4 is skipped
const [first] = list          // destructuring works too
```

### 3. Iterator helpers (ES2025)
Every built-in iterator now inherits from `Iterator.prototype`, which has array-like methods.[^1]

| Lazy (return a new iterator) | Eager (consume it) |
|---|---|
| `map`, `filter`, `flatMap`, `take`, `drop` | `toArray`, `reduce`, `forEach`, `some`, `every`, `find` |

"Iterator helper methods are necessary to work with infinite iterators."[^1]
```js
naturals().filter((n) => n % 2 === 0).map((n) => n * 10).take(3).toArray()   // [20, 40, 60]
```

**In the job feed:** first two remote job titles, reading as few jobs as needed.
```js
const top2 = jobs.values()                 // an Array Iterator, not the array
  .filter((j) => j.remote)
  .map((j) => j.title)
  .take(2)
  .toArray()
// ["Frontend Engineer", "Junior Developer"]: the filter ran 3 times, not 4
```
Map and Set iterators get the same helpers: `tagCounts.entries().filter(([, n]) => n > 1).map(([tag]) => tag).toArray()`.

`Iterator.from(x)` wraps any object with a `next()` method (or any iterable) so the helpers work on it.[^1]

### 4. `Iterator.concat` (ES2026)
Chains several iterables into one iterator, in order.[^3]
```js
const featured = [{ id: "f1" }]
Iterator.concat(featured, jobs.values().take(2)).map((j) => j.id).toArray()   // ["f1", "j1", "j2"]
```
Needs Node 26+, Chrome 146+, Firefox 147+, Safari 26.4+ (as of 2026-11).[^4]

### 5. Async iteration: paging through the API
An `async function*` can `await` between `yield`s. `for await…of` consumes it.

**In the job feed** (`src/api.js`)
```js
export async function* jobPages(baseUrl) {
  let page = 1
  while (page) {
    const { items, nextPage } = await getJSON(`${baseUrl}/jobs?page=${page}`)
    yield items                    // the caller decides whether to ask for more
    page = nextPage                // null when there are no more pages
  }
}

for await (const page of jobPages(baseUrl)) render(page)   // stops fetching if you `break`
const all = await Array.fromAsync(jobPages(baseUrl))        // [[j1, j2], [j3, j4]] (ES2026)
```
`getJSON` comes from [[JavaScript Promises and Async Await]].

## Use it when / skip it when

| Use iterators/generators when | Use plain arrays when |
|---|---|
| data is big, infinite, or arrives in pages | it's small and already in memory |
| you want to stop early (`take`, `find`, `break`) | you need indexing, `length`, sorting or reuse |

## Gotchas

> [!warning] Iterators are one-shot
> `const ids = jobs.values().map((j) => j.id)`: the first `[...ids]` has 4 items, the second has 0. Recreate the iterator, or `toArray()` once and reuse the array.[^2]

> [!warning] `break` closes the generator
> Leaving a `for…of` early calls the generator's `return()`, so its `finally` blocks run. Put cleanup there, not after the loop inside the generator.

> [!warning] Newer helpers aren't everywhere yet
> `includes`, `join`, `chunks`, `windows` and `Iterator.zip` are stage 4 for ES2027; Node 26 has none of them (as of 2026-11).[^4]

## Review exercise

A user leaves after the first result. The page producer must stop fetching and close its resources.[^lab]

**What distinguishes an iterable from an iterator?** An iterable supplies an iterator through its protocol method. An iterator exposes next and returns value/done records.

A generator pauses at yield. A consumer pulling again resumes it. Put release logic in finally so an early return can reach it.[^lab]

### Why can a second traversal be empty? #level/mid

A generator object is a one-shot cursor. Call the generator function again to start an independent traversal.[^lab]

```mermaid
flowchart LR
  A["Pull"] --> B["Break"] --> C["Cleanup"]
```
*Pull → Break → Cleanup in the example below.*[^lab]

Use `src/cleanup.mjs` for this isolated job-feed exercise. Run `node src/cleanup.mjs`.

```js
import assert from "node:assert/strict"
let closed = false
async function* pages(){
  try { yield "one"; yield "two" }
  finally { closed = true }
}
for await (const page of pages()) {
  assert.equal(page,"one")
  break // async iterator close awaits return()
}
assert.ok(closed)
```

### What can break #level/senior

**Does a synchronous take helper apply to async pages?** Synchronous Iterator helpers consume synchronous iterators. Count results and break in a for-await loop for an async generator.[^lab]

**Can stopping the consumer interrupt a fetch already being awaited?** An async generator’s return request can wait behind an outstanding next. Pass a cancellation signal into the underlying request to interrupt that work.[^lab]

### Try it before reading the answer

Replace break with a manual next call and abandon the iterator.

> [!example]- One way to check your solution
> After one next the generator is suspended. Explicitly await its return to trigger cleanup.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What makes an object usable in `for…of`?
> A `[Symbol.iterator]()` method that returns an iterator (an object with `next()`).

> [!question]- Why does `filter` only run 3 times in the "top 2 remote" chain?
> The helpers are lazy and `take(2)` stops pulling once it has two values.

> [!question]- How does the caller of `jobPages` avoid fetching every page?
> It just stops iterating (`break` in `for await…of`, since synchronous iterator helpers do not apply directly). The generator only fetches when asked for the next page.

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> All results shown were asserted, including the filter call count (3), the one-shot iterator, `finally` running on `break`, and `jobPages` + `Array.fromAsync` against a local test server. `Iterator.concat` was run on Node 26 only, since Node 24 lacks it.

## Related

[[JavaScript Prototypes and Classes]] · [[JavaScript Promises and Async Await]] · [[JavaScript Collections and Immutability]] · [[JavaScript Event Loop]]

[^1]: [[src 2026-11-29 javascript docs]]: MDN, Iterator (helpers, Iterator.from, lazy evaluation)
[^2]: [[src 2026-11-29 javascript docs]]: MDN, Iterators and generators guide
[^3]: [[src 2026-11-29 javascript docs]]: MDN, Iterator.concat(); ECMA-262 draft Introduction (ES2026)
[^4]: [[src 2026-11-29 javascript docs]]: browser-compat-data 8.1.11; tc39 finished-proposals.md

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN iteration protocols and async generators. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 9 of 62
> [[JavaScript Promises and Async Await|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Error Handling|Next → Error Handling]]
