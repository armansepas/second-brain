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
aliases: [Map, Set, WeakMap, Set methods, Object.groupBy, Map.groupBy, getOrInsert, toSorted, Array with, structuredClone, Object.freeze, immutability, shallow copy, deep copy]
tags: [enriched, javascript, language]
---

# JavaScript Collections and Immutability

> [!abstract] In one breath
> Use **`Map`** for key-value data with non-string or user-supplied keys, **`Set`** for unique values (now with `union`, `intersection` and friends), and **`WeakMap`** to attach data to objects without leaking memory. To change data without mutating it, use the **copying** array methods (`toSorted`, `with`), spread for one level, and **`structuredClone`** for a deep copy.

## The story

The feed groups jobs by seniority for the sidebar, counts tags for "trending", matches a candidate's skills against each job's tags, and keeps the saved-jobs list.
The first version sorted `jobs` in place for "newest first", and the "best paid" view, which shares the same array, changed order too. A "draft edit" of a job copied with `{ ...job }` still changed the original's tags.

## The picture

```mermaid
flowchart TD
  Q{"What are you storing?"} -->|"unique values"| SET["Set<br/>has(), union(), intersection()"]
  Q -->|"key → value"| K{"keys are fixed, known<br/>string names?"}
  K -->|"yes, a record"| OBJ["plain object<br/>{ title, salaryMin }"]
  K -->|"no: ids, objects, user input"| M{"should entries die<br/>with the key object?"}
  M -->|"no"| MAP["Map"]
  M -->|"yes: a cache per object"| WM["WeakMap"]
```
*Objects are for records with known fields; Maps are for dictionaries. Weak collections let the garbage collector reclaim keys.*[^1][^2]

## How it works

### 1. `Map` vs plain object
"The `Map` object holds key-value pairs and remembers the original insertion order of the keys." Keys can be any value, including objects, and are compared with SameValueZero.[^1]

| | `Map` | Object |
|---|---|---|
| Key types | anything | strings and symbols |
| Default keys | none | inherited ones like `toString`: "could collide with your own keys" |
| Size | `map.size` | `Object.keys(o).length` |
| JSON | not directly | `JSON.stringify` |

*From MDN's "Objects vs. Maps" table.*[^1]

**In the job feed:** tag counts.
```js
const tagCount = new Map()
for (const tag of jobs.flatMap((j) => j.tags)) {
  tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1)
}
[...tagCount]   // [["react", 2], ["typescript", 1], ["node", 2], ["postgres", 1], ["javascript", 1]]
```

### 2. `getOrInsert` (ES2026)
"If the key is not present, it inserts a new entry with the key and a given default value, and returns the inserted value." `getOrInsertComputed` takes a callback instead, so the default is only built when needed. Both exist on `WeakMap` too.[^3]
```js
const byCompany = new Map()
for (const job of jobs) byCompany.getOrInsert(job.companyId, []).push(job.id)
// Map { "c1" => ["j1", "j3"], "c2" => ["j2"], "c3" => ["j4"] }
```
Needs Node 26+, Chrome 145+, Firefox 144+, Safari 26.2+ (as of 2026-11). On older targets, use the `get(…) ?? …` pattern above.[^4]

### 3. Grouping (ES2024)
`Object.groupBy` returns an object of arrays, for string keys. `Map.groupBy` returns a `Map`, for any key.[^5]
```js
const bySeniority = Object.groupBy(jobs, (job) => job.seniority)
// { mid: [j1], senior: [j2], junior: [j3], lead: [j4] }: a null-prototype object
const byRemote = Map.groupBy(jobs, (job) => job.remote)
byRemote.get(true).length   // 3
```
The groups hold "the same (not deep copies)" objects as the input, so editing `bySeniority.mid[0]` edits `jobs[0]`.[^5]

### 4. `Set` and set algebra (ES2025)
A `Set` keeps each value once. ES2025 added methods that combine sets; arguments only need to be **set-like** (`size`, `has()`, `keys()`), so a `Map` works as a set of its keys.[^2]

| Method | Result | Job feed use |
|---|---|---|
| `a.union(b)` | in a or b | all skills across saved jobs |
| `a.intersection(b)` | in both | candidate skills that match a job |
| `a.difference(b)` | in a, not b | skills the job wants that you lack |
| `a.symmetricDifference(b)` | in exactly one | compare two jobs |
| `a.isSubsetOf(b)` / `isSupersetOf` / `isDisjointFrom` | boolean | "you match every requirement" |

```js
const candidateSkills = new Set(["react", "typescript", "css"])
const jobTags = new Set(jobs[0].tags)                         // react, typescript
const matched = [...candidateSkills.intersection(jobTags)]    // ["react", "typescript"]
const fullMatch = jobTags.isSubsetOf(candidateSkills)         // true: you have every skill the job lists
```

### 5. `WeakMap`: data attached to objects
Keys must be objects (or non-registered symbols). "`WeakMap` allows associating data to objects in a way that doesn't prevent the key objects from being collected." That's also why it can't be iterated.[^6]
```js
const labelCache = new WeakMap()
function salaryLabel(job) {
  if (!labelCache.has(job)) labelCache.set(job, `${job.salaryMin}–${job.salaryMax} ${job.currency}`)
  return labelCache.get(job)      // the entry disappears when the job object is garbage-collected
}
```

### 6. Changing arrays without mutating them (ES2023)
| Mutates the original | Returns a new array |
|---|---|
| `sort()` | `toSorted()` |
| `reverse()` | `toReversed()` |
| `splice()` | `toSpliced()` |
| `arr[i] = x` | `arr.with(i, x)` |

*`toSorted()` "is the copying version of the `sort()` method."*[^7]
```js
const newestFirst = jobs.toSorted((a, b) => b.postedAt.localeCompare(a.postedAt))   // jobs unchanged
const closedFirst = jobs.with(0, { ...jobs[0], status: "closed" })                  // jobs[0] unchanged
```
> [!ai] Why this matters for UI state
> React and Zustand detect changes by comparing references, so state updates should produce a new array rather than mutate the old one.

### 7. Shallow vs deep copies
| Tool | Depth | Keeps class/prototype? | Handles `Date`, `Map`, `Set`, cycles? |
|---|---|---|---|
| `{ ...obj }`, `[...arr]` | one level | no | copies references only |
| `structuredClone(x)` | deep | no | yes |
| `JSON.parse(JSON.stringify(x))` | deep | no | no: dates become strings, Maps become `{}` |

"Spread syntax effectively goes one level deep." `structuredClone` uses the structured clone algorithm: it handles circular references, but functions throw a `DataCloneError` and "the prototype chain is not walked or duplicated."[^8][^9]
```js
const draft = { ...jobs[0] }
draft.tags.push("css")                       // ❌ also changes jobs[0].tags: same array
const safe = { ...jobs[0], tags: [enriched, ...jobs[0].tags, "css"] }   // ✅ copy each level you change
const snapshot = structuredClone(jobs[0])    // ✅ a fully independent copy
```

### 8. Freezing
`Object.freeze` makes existing properties read-only and blocks new ones. Assigning to a frozen property throws in strict code (modules, classes). But "freeze is shallow": nested arrays stay mutable.[^10]
```js
const frozen = Object.freeze({ title: "Dev", tags: [enriched, "js"] })
frozen.title = "x"        // TypeError in a module
frozen.tags.push("ts")    // works: the array inside isn't frozen
```

## Gotchas

> [!warning] Objects as `Set`/`Map` keys compare by identity
> `new Set([{ id: 1 }, { id: 1 }]).size` is `2`. Use the id (`"j1"`) as the key when you mean "the same job".

> [!warning] `structuredClone` drops classes
> A cloned `Job` instance comes back as a plain object without methods. Clone the data, then `Job.fromJSON(clone)` (see [[JavaScript Prototypes and Classes]]).

## Review exercise

A later page corrects a title. Keep the original position while replacing the record.[^lab]

**Why do two equal-looking objects survive a Set?** Objects compare by identity. Different allocations remain distinct even when all fields match.

Choose a key with product meaning. A Set of object references deduplicates only identical references. Indexing by id lets you decide which version survives.[^lab]

### How does overwriting affect Map order? #level/mid

Setting an existing key replaces the value in its original position. Delete then reinsert to move it to the end.[^lab]

```mermaid
flowchart LR
  A["Repeated id"] --> B["Map update"] --> C["Ordered result"]
```
*Repeated id → Map update → Ordered result in the example below.*[^lab]

Use `src/identity.mjs` for this isolated job-feed exercise. Run `node src/identity.mjs`.

```js
import assert from "node:assert/strict"
const byId = new Map()
for (const row of [{id:1,v:1},{id:2,v:2},{id:1,v:3}])
  byId.set(row.id,row) // overwrite without moving
assert.deepEqual([...byId.values()].map(x=>x.v),[3,2])
```

### What can break #level/senior

**What two cases can Map.get(key) returning undefined represent?** A missing key and an explicitly stored undefined both read as undefined. Use has when presence matters.[^lab]

**Does JavaScript guarantee constant-time Map lookup?** The specification requires sublinear access on average. Expected constant-time hashing is a useful analysis assumption, not a portable worst-case guarantee.[^lab]

### Try it before reading the answer

Move a correction to the end.

> [!example]- One way to check your solution
> Delete the key before setting it again. The expected versions become 2 then 3.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why did "newest first" reorder the "best paid" view?
> `sort()` mutates the array both views share. Use `toSorted()`.

> [!question]- `Object.groupBy` or `Map.groupBy` for grouping by `job.remote`?
> `Map.groupBy`: the key is a boolean, and `Object.groupBy` would turn it into the strings `"true"`/`"false"`.

> [!question]- Does `{ ...job }` let you edit `tags` safely?
> No. It's a shallow copy; copy the array too, or use `structuredClone`.

> [!ai] Verified (2026-11-29, Node 24.22.3 and 26.13.1)
> Every result shown was asserted against `data/jobs.json`, including group key order, the null prototype, set-method outputs with a `Map` argument, the `WeakMap` primitive-key `TypeError`, copying methods leaving `jobs` unchanged, the shallow-copy bug, freeze behaviour, `structuredClone` with a `Date`, a `Set`, a cycle, a class instance and a function (`DataCloneError`). `getOrInsert` and `getOrInsertComputed` were run on Node 26 only.

## Related

[[JavaScript Values and Types]] (reference vs value) · [[JavaScript Iterators and Generators]] (Map/Set iterators) · [[_React|React]] · Zustand *no topic yet* (immutable store updates) · [[_pandas|pandas]] (grouping at scale)

[^1]: [[src 2026-11-29 javascript docs]]: MDN, Map (description, Objects vs. Maps)
[^2]: [[src 2026-11-29 javascript docs]]: MDN, Set (set composition, set-like objects)
[^3]: [[src 2026-11-29 javascript docs]]: MDN, Map.prototype.getOrInsert() / getOrInsertComputed()
[^4]: [[src 2026-11-29 javascript docs]]: browser-compat-data 8.1.11
[^5]: [[src 2026-11-29 javascript docs]]: MDN, Object.groupBy() / Map.groupBy()
[^6]: [[src 2026-11-29 javascript docs]]: MDN, WeakMap
[^7]: [[src 2026-11-29 javascript docs]]: MDN, Array.prototype.toSorted() / with(); ECMA-262 Introduction (ES2023)
[^8]: [[src 2026-11-29 javascript docs]]: MDN, Spread syntax (copying)
[^9]: [[src 2026-11-29 javascript docs]]: MDN, structuredClone(); Structured clone algorithm
[^10]: [[src 2026-11-29 javascript docs]]: MDN, Object.freeze()

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN Map, Set and keyed collections. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 11 of 62
> [[JavaScript Error Handling|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Temporal|Next → Temporal]]
