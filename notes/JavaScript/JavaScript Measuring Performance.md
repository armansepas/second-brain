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

# JavaScript Measuring Performance

> [!abstract] Job feed
> The team wants an index for repeated lookups. Measure construction, lookup and retained memory under a representative workload.

## Design and behavior

**Why use a monotonic timer?** Elapsed measurements need a clock unaffected by wall-clock corrections. performance.now provides that basis.

Write down the user operation and budget first. Profile to find hot code, then benchmark alternatives with the same inputs. Separate cold startup from repeated use and vary hit positions, misses and collection sizes.

For a scan costing S per query, index construction B and lookup L, indexing wins on time when B + qL is below qS. If S exceeds L, the break-even query count is `B / (S − L)`.[^lab]

### What belongs in an index benchmark? #level/mid

Account for construction, lookup distribution, updates and storage. Confirm that duplicate-key and missing-key behavior agrees first.[^lab]

```mermaid
flowchart LR
  A["Workload"] --> B["Measure"] --> C["Compare outputs"]
```
*Workload → Measure → Compare outputs in the example below.*[^lab]

Use `src/measure.mjs` for this isolated job-feed exercise. Run `node src/measure.mjs`.

```js
import assert from "node:assert/strict"
const rows = Array.from({length:1000},(_,id)=>({id}))
const t0 = performance.now()
const index = new Map(rows.map(x=>[x.id,x]))
const built = performance.now()
for (const id of [0,500,999,1001])
  assert.equal(index.get(id),rows.find(x=>x.id===id))
assert.ok(built>=t0) // smoke test, no speed claim
```

### What can break #level/senior

**Why report more than a mean?** A mean can hide tail latency and outliers. Compare repeated runs and percentiles under equivalent load and inspect allocation pressure.[^lab]

**Can converting find to Map change correctness?** find returns the first match. Repeated set calls keep the last value. Establish a duplicate policy before accepting the optimization.[^lab]

### Try it before reading the answer

Use hypothetical B=12, S=4, L=1 milliseconds.

> [!example]- One way to check your solution
> At four queries the times tie. At five the index wins on time. Count rebuilds if the dataset changes.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Why use a monotonic timer?
> Elapsed measurements need a clock unaffected by wall-clock corrections. performance.now provides that basis.

> [!question]- Why report more than a mean?
> A mean can hide tail latency and outliers. Compare repeated runs and percentiles under equivalent load and inspect allocation pressure.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Workers and Shared Memory]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — Node perf_hooks and MDN Performance API. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 31 of 62
> [[JavaScript Workers and Shared Memory|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Designing Testable Modules|Next → Designing Testable Modules]]
