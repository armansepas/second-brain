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
aliases: [stack vs heap, values vs references, garbage collection, GC, memory leak]
tags: [programming-fundamentals, memory, runtime, v8, python, go]
---

# Programming Fundamentals Memory, Stack and Heap

> [!abstract] In one breath
> A running program keeps two kinds of memory: the **call stack**, one short-lived frame per active function call, and the **heap**, a big pool where objects live as long as something can still reach them.
> Variables hold either a **value** (copied when you assign it) or a **reference** to a heap object (shared when you assign it). A **garbage collector** frees heap objects that nothing reachable points to, which also means a forgotten reference is a leak.

## The story

The job board's admin page shows a job, and the editor "raises" its salary in a preview. Suddenly the **real** job shows the new salary too, before anyone pressed Save.
A week later the API's memory climbs until the process is killed, even though "JavaScript has a garbage collector".
Both bugs come from the same model: what lives where, who points at it, and when it can be freed.

## The picture

```mermaid
flowchart LR
  subgraph stack["Call stack (LIFO, one frame per call)"]
    F3["raise(j)<br/>j = ref ●"]
    F2["previewRaise()<br/>job = ref ●<br/>a = 100000"]
    F1["main()"]
    F3 --- F2 --- F1
  end
  subgraph heap["Heap (objects, freed by GC)"]
    O1["Job { title, salaryMax, tags: ● }"]
    O2["tags: ['go']"]
    O3["old Job, unreachable"]
  end
  F2 -- "reference" --> O1
  F3 -- "same reference" --> O1
  O1 --> O2
  ROOTS(["roots: globals + stack"]) -.-> F1
```
*Frames hold numbers directly and objects by reference. Two frames can point at one object. Anything no root can reach (O3) is garbage.*[^1][^2]

## How it works

### 1. The call stack
Every function call pushes a **frame** (MDN: an *execution context*) holding its local variables and where to return. Returning pops it.[^1]
The stack has a fixed size, so endless recursion runs out of it.

```ts
function depth(n: number): number { return depth(n + 1) + 1 } // no base case
depth(0) // RangeError: Maximum call stack size exceeded
```
On Node 26.13.1 a trivial recursive function got about **12,500 frames** deep before that error (measured). CPython guards its stack with a recursion limit, 1000 by default on 3.14.10 (`sys.getrecursionlimit()`).[^3]

> [!warning] Spreading a huge array is a stack overflow too
> `Math.max(...arr)` passes every element as an argument, on the stack. With 262,144 items it threw `RangeError: Maximum call stack size exceeded` (measured while building the teaching hash map in [[Programming Fundamentals Hash Maps and Sets]]). Use a loop or `reduce`.

### 2. The heap
The heap is "a large (mostly unstructured) region of memory" that fills up as objects are created.[^1] Objects, arrays, closures and maps live there, because they can outlive the call that created them.

### 3. Values vs references
In JavaScript, primitives (numbers, strings, booleans…) are immutable values. Everything else is an object, handled through a reference.[^4]

**Pattern:** assignment copies what the variable holds.
```ts
let a = 100_000
let b = a          // copies the number
b += 5_000         // a is still 100000

const same = job   // copies the REFERENCE: one object, two names
same.salaryMax = 130_000
job.salaryMax      // 130000
```

**In the admin preview** (`src/memory.ts`): passing to a function copies the reference ("call by sharing").
```ts
function raise(j: Job) { j.salaryMax += 10_000 }               // mutates the caller's object
function replace(j: Job) { j = { ...j, salaryMax: 0 } }        // rebinds the local name only
raise(job); replace(job)                                       // job changed once, by raise()

const shallow = { ...job }
shallow.tags.push("sql")      // job.tags changed too: spread copies one level
const deep = structuredClone(job)
deep.tags.push("k8s")         // job.tags untouched: a deep copy
```
The preview bug was a spread copy of a job, then a push into its shared `tags` array. A `structuredClone` (or not mutating) fixes it. See [[JavaScript Collections and Immutability]].

| Language | Assigning a struct/object | To share, you… |
|---|---|---|
| JavaScript / TypeScript | copies a reference | do nothing (already shared) |
| Python | binds another name to the same object | do nothing (already shared) |
| Go | **copies the whole struct** | pass a pointer, `&job` |

**Go contrast** (`go-escape/main.go`): structs are values, so a function gets a copy unless you pass a pointer.
```go
func raiseCopy(j Job) Job { j.SalaryMax += 5_000; return j } // changes the copy only
func raiseInPlace(j *Job)  { j.SalaryMax += 10_000 }         // changes the caller's Job
```

### 4. Who decides stack or heap?
In JavaScript and Python you never choose. Go's compiler decides with **escape analysis**: a local stays in the function's stack frame unless it might be used after the function returns.[^5]
```go
func newJob(title string) *Job {
	j := Job{Title: title}
	return &j // the pointer outlives the frame
}
// $ go build -gcflags='-m -l' .
// ./main.go:19:2: moved to heap: j
```
The Go FAQ is clear that this is about speed, not correctness: "From a correctness standpoint, you don't need to know."[^5]

### 5. Garbage collection
**Garbage collection** (GC) frees heap memory automatically. Deciding exactly what's "still needed" is undecidable, so collectors use an approximation.[^2]

| Strategy | Frees an object when… | Cycles? | Used by |
|---|---|---|---|
| **Reference counting** | its count of incoming references hits 0 | leaks them alone | CPython (plus a cycle collector) |
| **Tracing, mark-and-sweep** | it can't be reached from the **roots** (globals, the stack) | collected | V8, other JS engines, Go |

- **V8** is generational ("most objects die young"): new objects go to a young generation that's collected often and cheaply, and survivors move to the old generation. Its GC is "mostly parallel and concurrent".[^6]
- **CPython** frees most objects the moment their count reaches 0, and its cyclic collector finds unreachable cycles.[^3]
- **Go** uses a non-moving mark-sweep GC. `GOGC` "determines the trade-off between GC CPU and memory".[^5]

**In the job board** (`src/gc-demo.ts`, run with `node --expose-gc`): a job and its company point at each other, and the cycle is still collected once nothing reachable points at it.
```ts
function makeCycle(): WeakRef<object> {
  const company = { name: "Acme", jobs: [] as object[] }
  const job = { title: "Backend Engineer", company }   // job → company
  company.jobs.push(job)                               // company → job: a cycle
  return new WeakRef(job)                              // a weak reference doesn't keep it alive
}
const ref = makeCycle()
setTimeout(() => { gc(); console.log(ref.deref()) }, 0) // undefined: mark-and-sweep freed the cycle
```

### 6. Leaks in a garbage-collected language
A GC frees what's **unreachable**, not what's **unneeded**. The API's memory leak was a module-level cache:
```ts
const viewCache = new Map<string, Job>()            // module scope = reachable forever
function view(j: Job) { viewCache.set(j.id, j) }    // grows with every job ever viewed

const viewCount = new WeakMap<Job, number>()        // weak keys: entry goes when the Job does
```
Fix it with a size limit (an LRU, see [[Caching In-Memory LRU vs Redis]]), a TTL, or a `WeakMap` when the key is the object itself.

## Gotchas

> [!warning] You can't force a GC in JavaScript
> MDN: "It is also not possible to programmatically trigger garbage collection in JavaScript". `--expose-gc` is a debugging flag, not an API.[^2]

> [!warning] `const` doesn't freeze the object
> `const job = {…}` stops you rebinding `job`. It doesn't stop `job.salaryMax = 0`. Use `Object.freeze` or readonly types to stop mutation.

## Check yourself

> [!question]- Why did changing the preview change the real job?
> `{ ...job }` is a shallow copy: the new object still references the same `tags` array, so pushing to it changes both.

> [!question]- Reference counting vs mark-and-sweep: which one leaks a cycle?
> Reference counting: each object in the cycle keeps the other's count above zero. Mark-and-sweep starts from the roots, so an unreachable cycle is never marked and gets swept.

> [!question]- Your Node API has a GC. How can it still leak?
> Something reachable (a global Map, a listener, a closure) keeps referencing objects you no longer need. The GC can't know you won't use them again.

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2, Python 3.14.10, Go 1.27.4)
> `src/memory.ts` and `src/gc-demo.ts` pass `tsc --strict` and print the values in the comments. The WeakRef was `undefined` after `gc()`. `src/refcount.py` shows `sys.getrefcount` going 2 → 3, and a two-object cycle that survives `del` but is collected by `gc.collect()`. The Go escape output (`moved to heap: j`) is real `-gcflags='-m -l'` output. The 12,500-frame depth and the 1000 recursion limit are measured on this machine, not documented constants.

## Related

[[Programming Fundamentals How Programs Run]] · [[Programming Fundamentals Recursion and Dynamic Programming]] · [[JavaScript Values and Types]] · [[JavaScript Scope and Closures]] · [[Go Types and Structs]] · [[_Python|Python]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: MDN, *JavaScript execution model* (stack, heap, execution contexts)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: MDN, *Memory management* (life cycle, reference counting, mark-and-sweep)
[^3]: [[src 2026-11-30 programming-fundamentals docs]]: Python glossary (garbage collection, reference count) and `sys.getrecursionlimit`
[^4]: [[src 2026-11-30 programming-fundamentals docs]]: MDN, *JavaScript data types and data structures* (primitive values)
[^5]: [[src 2026-11-30 programming-fundamentals docs]]: Go FAQ (heap or stack) and *A Guide to the Go Garbage Collector*
[^6]: [[src 2026-11-30 programming-fundamentals docs]]: V8 blog, *Trash talk: the Orinoco garbage collector*

> [!lesson-nav] Programming Fundamentals · 2 of 14
> [[Programming Fundamentals How Programs Run|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Big-O and Complexity|Next → Big-O and Complexity]]
