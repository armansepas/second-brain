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

# JavaScript Property Descriptors and Symbols

> [!abstract] Job feed
> A feed export omits internal ranking data. Inspect ownership, visibility and key type before changing the serializer.

## Design and behavior

**Are symbols private?** A symbol avoids ordinary name collisions. Reflect.ownKeys can still reveal it.

A data descriptor contains value and writable. An accessor descriptor contains get and set. Both can set enumerable and configurable. Mixing data and accessor keys throws. New properties created by defineProperty default missing flags to false.

Object.keys, values and entries select own enumerable string keys. getOwnPropertyNames includes non-enumerable strings. getOwnPropertySymbols finds symbol keys. Reflect.ownKeys includes both sets. Use Object.hasOwn for a direct presence check. Symbol.for shares a registered key while Symbol creates a distinct one.[^lab]

### Why can object spread preserve a symbol key that JSON drops? #level/mid

Object spread copies own enumerable symbols and strings. Ordinary JSON serialization ignores symbol keys.[^lab]

```mermaid
flowchart LR
  A["Job"] --> B["Choose key visibility"] --> C["Export"]
```
*Job → Choose key visibility → Export in the example below.*[^lab]

Use `src/properties.mjs` for this isolated job-feed exercise. Run `node src/properties.mjs`.

```js
import assert from "node:assert/strict"
const score = Symbol("score")
const job = {id:"j1",[score]:9}
Object.defineProperty(job,"revision",{value:3}) // hidden and fixed
assert.deepEqual(Object.keys(job),["id"])
assert.equal(Reflect.ownKeys(job).length,3)
assert.equal({...job}[score],9)
assert.equal(JSON.stringify(job),'{"id":"j1"}')
assert.equal(Reflect.set(job,"revision",4),false)
```

### What can break #level/senior

**How can spreading an object execute code?** Spread reads enumerable properties, so getters run. The result stores the returned values instead of preserving accessors.[^lab]

**Can a frozen object still change behavior?** Freezing fixes own property descriptors. An accessor may still update closed-over state and referenced nested objects can remain mutable.[^lab]

### Try it before reading the answer

Clone the record while preserving descriptors.

> [!example]- One way to check your solution
> Use Object.create(Object.getPrototypeOf(job),Object.getOwnPropertyDescriptors(job)). References inside data values are still shared.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Are symbols private?
> A symbol avoids ordinary name collisions. Reflect.ownKeys can still reveal it.

> [!question]- How can spreading an object execute code?
> Spread reads enumerable properties, so getters run. The result stores the returned values instead of preserving accessors.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Regular Expressions]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN enumerability, Object descriptors and Symbol. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 22 of 62
> [[JavaScript Regular Expressions|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Proxy and Reflect|Next → Proxy and Reflect]]
