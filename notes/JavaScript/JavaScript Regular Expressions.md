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

# JavaScript Regular Expressions

> [!abstract] Job feed
> A search for C++ throws when treated as a regular expression. Separate user text from the pattern you own.

## Design and behavior

**When is a literal string method preferable?** includes and startsWith already express literal intent. Regex is useful when structure or captures matter.

Use a literal for fixed patterns and new RegExp for dynamic ones. Anchors constrain positions, brackets select one character, parentheses group, a vertical bar offers alternatives. Star, plus, question mark and {m,n} control repetition. A trailing question mark makes a quantifier lazy.

Flags g and y track position, i ignores case, m changes line anchors, s lets dot match line breaks, d records indices. Choose either u or v for Unicode semantics. v also supports set operations. Use a noncapturing group for structure, named captures for data and lookarounds for context without consuming it.

test answers yes/no, exec returns a match with captures, matchAll iterates matches with a global pattern. Prefer literal includes for literal substring search. Bound input and avoid nested ambiguous repetition on long data.[^lab]

### Why can repeated test calls with the same global regex and input disagree? #level/mid

Global and sticky patterns carry lastIndex between calls. Avoid those flags for independent predicates or reset state.[^lab]

```mermaid
flowchart LR
  A["Query"] --> B["Escape literal"] --> C["Match tags"]
```
*Query → Escape literal → Match tags in the example below.*[^lab]

Use `src/patterns.mjs` for this isolated job-feed exercise. Run `node src/patterns.mjs`.

```js
import assert from "node:assert/strict"
const tag = "C++"
const pattern = new RegExp("^(?:" + RegExp.escape(tag) + ")$","iu")
assert.ok(pattern.test("c++"))
const tokens = [..."js:3 go:2".matchAll(/(?<tag>\p{L}+):(?<n>\d+)/gu)]
assert.equal(tokens[1].groups?.tag,"go")
const stateful = /js/g
assert.ok(stateful.test("js"))
assert.equal(stateful.test("js"),false) // lastIndex moved
```

### What can break #level/senior

**Does a lazy quantifier guarantee linear time?** Laziness changes the order of attempts. Ambiguous paths can still require extensive backtracking. Simplify the grammar and limit input.[^lab]

**Why escape interpolated text before constructing a pattern?** RegExp.escape makes a fragment literal even near other syntax. It cannot fix ambiguous repetition in the surrounding expression.[^lab]

### Try it before reading the answer

Accept a tag only before a colon without consuming it.

> [!example]- One way to check your solution
> Use a positive lookahead such as /\p{L}+(?=:)/u. Check both the match and the remaining delimiter.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- When is a literal string method preferable?
> includes and startsWith already express literal intent. Regex is useful when structure or captures matter.

> [!question]- Does a lazy quantifier guarantee linear time?
> Laziness changes the order of attempts. Ambiguous paths can still require extensive backtracking. Simplify the grammar and limit input.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Numbers BigInt and JSON]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN regular expression guide and RegExp.escape. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 21 of 62
> [[JavaScript Numbers BigInt and JSON|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Property Descriptors and Symbols|Next → Property Descriptors and Symbols]]
