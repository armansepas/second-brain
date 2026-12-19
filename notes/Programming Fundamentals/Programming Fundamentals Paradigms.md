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
aliases: [programming paradigms, procedural programming, object-oriented programming, OOP, functional programming, FP, pure function, side effects, declarative]
tags: [programming-fundamentals, paradigms, design]
---

# Programming Fundamentals Paradigms

> [!abstract] In one breath
> A **paradigm** is a way of breaking a problem down. **Procedural** code is a list of steps that update variables. **Object-oriented** code bundles state with the methods allowed to change it. **Functional** code is small functions that take inputs and return outputs without changing anything else. **Declarative** code (SQL) describes the result and lets the engine pick the steps.
> JavaScript, TypeScript, Python and Go are all multi-paradigm, so the skill is choosing per piece of code, not per language.

## The story

The admin dashboard needs "average top salary per tag, open jobs only". Three developers write it three ways: a loop with counters, a `SalaryStats` class, and a `filter → flatMap → groupBy → map` pipeline.
All three are correct. They differ in **where state lives and who may change it**, and that decides how easy each one is to test, extend and run in parallel.

## The picture

```mermaid
flowchart LR
  subgraph proc["Procedural"]
    P1["step 1: loop"] --> P2["step 2: update sum, count"] --> P3["step 3: divide"]
  end
  subgraph oop["Object-oriented"]
    O1["stats.add(job)"] --> O2[("private state<br/>#sums")] --> O3["stats.averages()"]
  end
  subgraph fp["Functional"]
    F1["jobs"] --> F2["filter(isOpen)"] --> F3["flatMap(tagPairs)"] --> F4["groupBy(tag)"] --> F5["map(mean)"]
  end
```
*Procedural mutates local variables step by step. OOP hides mutable state behind methods. Functional passes new values through pure functions and mutates nothing.*[^1]

## How it works

### 1. Procedural: instructions over data
"Programs are lists of instructions that tell the computer what to do with the program's input."[^1] State is local variables, changed in place.

**In the dashboard** (`src/paradigms.ts`):
```ts
export function avgByTagProcedural(jobs: Job[]): Record<string, number> {
  const sum: Record<string, number> = {}, count: Record<string, number> = {}
  for (const job of jobs) {
    if (job.status !== "open") continue
    for (const tag of new Set(job.tags)) {          // count a repeated tag once per job
      sum[tag] = (sum[tag] ?? 0) + job.salaryMax    // mutate the running totals
      count[tag] = (count[tag] ?? 0) + 1
    }
  }
  const out: Record<string, number> = {}
  for (const tag in sum) out[tag] = Math.round(sum[tag]! / count[tag]!)
  return out
}
```
It's direct and fast, and easy to follow when short. It gets harder as one function accumulates more steps and more shared variables.

### 2. Object-oriented: state + behaviour together
"Objects have internal state and support methods that query or modify this internal state in some way."[^1] The point is **encapsulation**: only the object's methods touch its state, so its rules can't be broken from outside.
```ts
export class SalaryStats {
  #sums = new Map<string, { sum: number; count: number }>() // #private: invisible outside the class
  add(job: Job): this {
    if (job.status !== "open") return this
    for (const tag of new Set(job.tags)) {
      const s = this.#sums.get(tag) ?? { sum: 0, count: 0 }
      s.sum += job.salaryMax; s.count++
      this.#sums.set(tag, s)
    }
    return this                                               // chainable
  }
  averages(): Record<string, number> {
    return Object.fromEntries([...this.#sums].map(([t, s]) => [t, Math.round(s.sum / s.count)]))
  }
}
// jobs.reduce((s, j) => s.add(j), new SalaryStats()).averages()
```
It shines when state must be kept consistent over time (a stream of jobs arriving), and when several implementations share one interface (see [[Programming Fundamentals SOLID and Clean Code]]).

### 3. Functional: data flowing through pure functions
"Functional programming decomposes a problem into a set of functions. Ideally, functions only take inputs and produce outputs".[^1] A function with no side effects at all is **pure**: same input, same output, nothing else changed.[^1]
```ts
const isOpen = (j: Job) => j.status === "open"
const tagPairs = (j: Job): [string, number][] => [...new Set(j.tags)].map((t) => [t, j.salaryMax])
const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)

export const avgByTagFunctional = (jobs: readonly Job[]) =>
  Object.fromEntries(
    [...Map.groupBy(jobs.filter(isOpen).flatMap(tagPairs), ([tag]) => tag)]
      .map(([tag, pairs]) => [tag, mean(pairs.map(([, s]) => s))]),
  )
```
The Python HOWTO lists its benefits: "Formal provability · Modularity · Composability · Ease of debugging and testing".[^1] Each small function can be tested alone, and data that's never mutated can be shared across threads safely ([[Programming Fundamentals Concurrency and Parallelism]]).

### 4. Declarative: say what, not how
"You write a specification that describes the problem to be solved, and the language implementation figures out how to perform the computation efficiently. SQL is the declarative language you're most likely to be familiar with".[^1]
```sql
SELECT tag, round(avg(salary_max)) FROM job_tags JOIN jobs USING (job_id)
WHERE status = 'open' GROUP BY tag;   -- the planner chooses indexes and join order
```
If the jobs are already in PostgreSQL, this beats all three TypeScript versions: the data never leaves the database. See [[_SQL|SQL]].

### 5. Languages are multi-paradigm
"Lisp, C++, and Python are multi-paradigm", and "the GUI might be object-oriented while the processing logic is procedural or functional".[^1] TypeScript is the same. Go has types and methods but "there is no type hierarchy": it's OOP without inheritance, built on interfaces and embedding.[^2]

## Comparison

| | Procedural | Object-oriented | Functional |
|---|---|---|---|
| Unit of code | function + steps | class/object | small pure function |
| State | local, mutated | encapsulated, mutated via methods | immutable values passed along |
| Easy to… | write and read at first | protect invariants, swap implementations | test, compose, parallelise |
| Goes wrong as… | long functions, shared globals | deep inheritance, "god objects" | clever point-free chains nobody can read |

> [!ai] Added context, not from a source
> A good default for application code: a **functional core** (pure functions for rules such as matching, pricing and validation) inside an **imperative shell** (the procedural or OOP code that does I/O: DB, HTTP, email). The rules stay trivially testable, and side effects stay in one thin layer. This is the same idea as the ports-and-adapters split in [[Project Architectures Hexagonal Ports and Adapters]].

## Gotchas

> [!warning] "Functional" methods can still mutate
> `sort()` and `reverse()` mutate in place, and `.map(j => { j.seen = true; return j })` mutates every job. Use `toSorted`/`toReversed` and return new objects.

> [!warning] Pipelines allocate
> Each `filter`/`map` creates a new array. That's fine for thousands of items. For millions in a hot path, measure, then use one loop or iterator helpers.

## Check yourself

> [!question]- What makes a function "pure"?
> Its output depends only on its inputs, and it has no side effects: no mutation of outside state, no I/O.

> [!question]- Why is the OOP version's `#sums` private?
> So only `add` can change it, which guarantees every entry was built by the same rule (open jobs only, each tag once per job).

> [!question]- When would you pick the SQL version over all three?
> When the data already lives in the database: it avoids loading every job into the app, and the planner can use indexes.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2)
> `src/paradigms.ts` passes `tsc --strict`. `src/demo-paradigms.ts` runs all three versions on 10,000 generated jobs and asserts with `deepStrictEqual` that they return identical results. The SQL query is illustrative and was **not** run (no job_tags table exists in this scratch project).

## Related

[[Programming Fundamentals SOLID and Clean Code]] · [[JavaScript Prototypes and Classes]] · [[JavaScript Collections and Immutability]] · [[Go Methods and Interfaces]] · [[Project Architectures Hexagonal Ports and Adapters]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: Python *Functional Programming HOWTO*, Introduction
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: Go FAQ, *Is Go an object-oriented language?*

> [!lesson-nav] Programming Fundamentals · 10 of 14
> [[Programming Fundamentals Recursion and Dynamic Programming|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals SOLID and Clean Code|Next → SOLID and Clean Code]]
