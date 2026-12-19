---
type: concept
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, concept]
---

# JavaScript Zod and Runtime Validation

> [!abstract] Job feed
> A 200 response contains a numeric id where the UI expects text. Put one validation boundary between parsing and ranking.

## Design and behavior

**Why validate after response.json?** A parsed JSON value can have any JSON shape. A schema checks application-level constraints.

For a tiny stable format a handwritten guard can be clear. Check null, arrays and required field types explicitly. Zod centralizes nested constraints and returns structured issues with paths. Use parse for exception flow and safeParse for an expected branch.

Choose an unknown-key policy. A plain object schema strips extra keys by default. strictObject rejects them and looseObject preserves them. Treat coercion as a product choice. Install with npm install zod@4.6.7. Continue in [[_Zod|Zod]].[^lab]

### When is safeParse helpful? #level/mid

It returns a discriminated result. Inspect success before accessing data or the structured error.[^lab]

```mermaid
flowchart LR
  A["Unknown payload"] --> B["Schema"] --> C["Trusted row"]
```
*Unknown payload → Schema → Trusted row in the example below.*[^lab]

Use `src/schema.mjs` for this isolated job-feed exercise. Run `node src/schema.mjs`.

```js
import assert from "node:assert/strict"
import {z} from "zod"
const Job=z.object({id:z.string().min(1),score:z.number().int().nonnegative()})
const bad=Job.array().safeParse([{id:4,score:0}])
assert.equal(bad.success,false)
if (!bad.success) assert.deepEqual(bad.error.issues[0].path,[0,"id"])
const row=Job.parse({id:"j1",score:0,internal:true})
assert.deepEqual(row,{id:"j1",score:0}) // schema owns output shape
```

### What can break #level/senior

**Should one invalid row discard a page?** Whole-array validation makes the page atomic. Per-row validation allows partial display but requires reporting omissions and considering pagination consistency.[^lab]

**Why use the parsed output instead of the original object?** Transforms, defaults and unknown-key handling may change values. Passing the original onward bypasses the schema’s output contract.[^lab]

### Try it before reading the answer

Change the id to whitespace and require an actual nonblank value.

> [!example]- One way to check your solution
> Use z.string().trim().min(1) and assert the parsed id is trimmed. Minimum raw length alone permits spaces.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why validate after response.json?
> A parsed JSON value can have any JSON shape. A schema checks application-level constraints.

> [!question]- Should one invalid row discard a page?
> Whole-array validation makes the page atomic. Per-row validation allows partial display but requires reporting omissions and considering pagination consistency.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Lodash and Native Utilities]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript libraries]] — package · Zod 4.6.7 basics and object schemas. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 47 of 62
> [[JavaScript Lodash and Native Utilities|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Date Fns and Native Dates|Next → Date Fns and Native Dates]]
