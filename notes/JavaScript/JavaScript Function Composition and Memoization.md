---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Function Composition and Memoization

> [!abstract] Job feed
> The same query is normalized for every job. Move query work out of the hot loop before reaching for a cache.

## Design and behavior

**What makes filter higher-order?** It takes a predicate as an argument. A predicate factory can capture configuration once and return the callback.

A higher-order function accepts or returns a function. Currying turns multiple parameters into successive calls. Partial application binds some inputs. Composition feeds one result into the next function.

Memoization trades storage for avoided recomputation. Cache only when the result is determined by the key and the repeated work pays for lookup and eviction.[^lab]

### What is the difference between composition and currying? #level/mid

Composition connects outputs to inputs. Currying lets you supply one parameter now and another later.[^lab]

```mermaid
flowchart LR
  A["Configuration"] --> B["Curried predicate"] --> C["Reusable search"]
```
*Configuration → Curried predicate → Reusable search in the example below.*[^lab]

Use `src/compose.mjs` for this isolated job-feed exercise. Run `node src/compose.mjs`.

```js
import assert from "node:assert/strict"
const normalize = (s="")=>s.trim().normalize().toLowerCase()
const matches = (query="")=>{
  const key = normalize(query) // once per query
  return (title="")=>normalize(title).includes(key)
}
const cache = new Map()
function search(q="") {
  const key=normalize(q)
  if (!cache.has(key)) cache.set(key,["JS","Go"].filter(matches(key)))
  return cache.get(key).slice()
}
assert.deepEqual(search(" js "),["JS"])
assert.equal(matches("Go")("Golang"),true)
```

### What can break #level/senior

**How can a cache serve stale jobs?** The list revision, locale or permissions may influence results. Include relevant scope in the key and bound retention.[^lab]

**Can a copied result still corrupt a cache?** A shallow copy protects the container. Nested objects remain shared. Cache immutable data or copy the mutable paths at the boundary.[^lab]

### Try it before reading the answer

Change the available jobs without changing the query.

> [!example]- One way to check your solution
> Add a dataset revision to the key or clear the cache when jobs change. Test two revisions with the same query.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What makes filter higher-order?
> It takes a predicate as an argument. A predicate factory can capture configuration once and return the callback.

> [!question]- How can a cache serve stale jobs?
> The list revision, locale or permissions may influence results. Include relevant scope in the key and bound retention.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Implementing Array Methods]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN functions, closures, Map and rest arguments. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 18 of 62
> [[JavaScript Implementing Array Methods|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Strings and Unicode|Next → Strings and Unicode]]
