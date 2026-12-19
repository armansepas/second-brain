---
type: scenario
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
level: senior
uses: ["[[JavaScript Temporal]]", "[[JavaScript Date Fns and Native Dates]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - Expiring an Interview Deadline

> [!abstract] Your task
> An employer chooses a wall-clock deadline that occurs twice when clocks turn back.

## Clarify the contract

May the system silently choose one occurrence? No. Ask the employer to choose an offset when the local time is ambiguous.

Try it in `src/deadline.mjs` before opening the solution. Run `node src/deadline.mjs`. Write a failing assertion first.

## Options #level/mid

A fixed UTC instant removes ambiguity after the choice. Keeping the zone and original local input lets the UI explain the decision.[^1]

## Build and test #level/senior

Reject ambiguous input first. Compute both candidate instants for this known overlap and compare their separation.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> const wall="2025-11-02T01:30[America/New_York]"
> const Z=Temporal.ZonedDateTime
> assert.throws(()=>Z.from(wall,{disambiguation:"reject"}),RangeError)
> const a=Z.from(wall,{disambiguation:"earlier"})
> const b=Z.from(wall,{disambiguation:"later"})
> assert.equal(a.until(b,{largestUnit:"hours"}).hours,1)
> assert.equal(a.hour,b.hour)
> ```

## Code review

A spring gap can also cause rejection. Do not present two valid occurrences until both candidates round-trip to the requested wall time.

## Say it in 30 seconds

Ask the employer to choose an offset when the local time is ambiguous. Reject ambiguous input first. Compute both candidate instants for this known overlap and compare their separation.

## Check yourself

> [!question]- How can you tell a gap from an overlap?
> Compare the earlier and later candidates as local dates and times. During an overlap both match the requested wall time at different instants. During a gap neither does.

> [!question]- Which assumption would change your design?
> A fixed UTC instant removes ambiguity after the choice. Keeping the zone and original local input lets the UI explain the decision.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Temporal]] · [[JavaScript Date Fns and Native Dates]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Temporal]] and [[JavaScript Date Fns and Native Dates]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 60 of 62
> [[JavaScript Scenario - Unicode Search Highlights|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - Disposing a Live Feed|Next → Scenario - Disposing a Live Feed]]
