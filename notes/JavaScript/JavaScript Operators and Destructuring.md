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

# JavaScript Operators and Destructuring

> [!abstract] Job feed
> A filter object may omit a field, set it to null or deliberately pass zero. Define the rules before destructuring.

## Design and behavior

**When is a destructuring default evaluated?** A missing or undefined value triggers the default. Null, false and zero survive binding.

Defaults in patterns run for undefined. Object rest copies remaining own enumerable properties. Array patterns pull from an iterable, allowing skipped positions. Optional chaining stops on nullish receivers. Grouping can end the chain.

Use for-of for iterable values, for-in for enumerable string keys including inherited ones, and Object.entries for own enumerable string keys and values. Use break to stop, continue to skip and return to exit the function. Modules are strict by default, so assigning undeclared bindings fails.[^lab]

### Why can optional access still throw? #level/mid

An uninterrupted optional chain short-circuits. Parenthesizing an intermediate result and then reading a property can dereference undefined.[^lab]

```mermaid
flowchart LR
  A["Input"] --> B["Default missing fields"] --> C["Filter"]
```
*Input → Default missing fields → Filter in the example below.*[^lab]

Use `src/defaults.mjs` for this isolated job-feed exercise. Run `node src/defaults.mjs`.

```js
import assert from "node:assert/strict"
function limit({size=20, ...filters} = {size:20,remote:true}) {
  return [size ?? 10,filters] // explicit null has its own policy
}
assert.deepEqual(limit({size:0,remote:false}),[0,{remote:false}])
const flags = new Map([["open",false]])
const [first] = flags
assert.deepEqual(first,["open",false])
```

### What can break #level/senior

**What makes a short-circuit expression return zero?** Logical AND returns its first falsy operand or the last operand. Convert a count to an explicit boolean when rendering conditionally.[^lab]

**What is special about a logical assignment target?** Logical assignments evaluate the left reference once and skip the write if the condition fails. Expanding them into ordinary assignment can invoke a setter unnecessarily.[^lab]

### Try it before reading the answer

What if the entire options argument is null?

> [!example]- One way to check your solution
> A default parameter does not catch null. Normalize options with ?? before destructuring if the contract allows it.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- When is a destructuring default evaluated?
> A missing or undefined value triggers the default. Null, false and zero survive binding.

> [!question]- What makes a short-circuit expression return zero?
> Logical AND returns its first falsy operand or the last operand. Convert a count to an explicit boolean when rendering conditionally.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Fetch and Cancellation]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN operators, destructuring, statements and strict mode. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 14 of 62
> [[JavaScript What Is New|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Array Method Selection|Next → Array Method Selection]]
