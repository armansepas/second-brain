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

# JavaScript Numbers BigInt and JSON

> [!abstract] Job feed
> An imported job id changes by one during parsing. Preserve its decimal representation before converting to Number.

## Design and behavior

**Why can distinct integer IDs compare equal?** Above the safe integer range consecutive mathematical integers can map to one Number.

Number is binary floating point. Use Number.isFinite and Number.isNaN without implicit coercion. Math.floor rounds down, trunc moves toward zero, ceil rounds up and round breaks ties toward positive infinity. For fixed smallest currency units check safe bounds after arithmetic.

BigInt represents integers, divides toward zero and requires explicit conversion for mixed numeric arithmetic. JSON.stringify accepts a replacer and indentation. Object undefined fields disappear and undefined array entries become null. A reviver runs bottom-up and returning undefined deletes that property.[^lab]

### Can BigInt repair a rounded Number? #level/mid

Converting after rounding cannot restore the missing digit. Parse the original decimal string or use reviver source for primitive tokens.[^lab]

```mermaid
flowchart LR
  A["JSON token"] --> B["Read source"] --> C["Exact id"]
```
*JSON token → Read source → Exact id in the example below.*[^lab]

Use `src/precision.mjs` for this isolated job-feed exercise. Run `node src/precision.mjs`.

```js
import assert from "node:assert/strict"
const exact = JSON.parse('{"id":9007199254740993}',(key,value,context={source:""}) =>
  key==="id" ? BigInt(context.source) : value) // inspect original digits
assert.equal(exact.id,9007199254740993n)
assert.throws(()=>JSON.stringify(exact),TypeError)
assert.equal(JSON.stringify({id:String(exact.id)}),'{"id":"9007199254740993"}')
assert.equal(-5n/2n,-2n)
```

### What can break #level/senior

**What happens when JSON.stringify encounters a BigInt by default?** JSON.stringify rejects BigInt by default. Convert deliberately at the API boundary and document the resulting string type.[^lab]

**When is JSON.rawJSON insufficient?** It inserts validated primitive JSON text verbatim. It gives no guarantee that downstream parsers preserve a large numeric token exactly.[^lab]

### Try it before reading the answer

Send the same id to an older consumer.

> [!example]- One way to check your solution
> Use a quoted decimal string on the wire. A raw numeric token is still subject to rounding by the next parser.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why can distinct integer IDs compare equal?
> Above the safe integer range consecutive mathematical integers can map to one Number.

> [!question]- What happens when JSON.stringify encounters a BigInt by default?
> JSON.stringify rejects BigInt by default. Convert deliberately at the API boundary and document the resulting string type.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Strings and Unicode]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN Number, Math, BigInt and JSON. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 20 of 62
> [[JavaScript Strings and Unicode|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Regular Expressions|Next → Regular Expressions]]
