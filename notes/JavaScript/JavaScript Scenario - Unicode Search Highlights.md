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
uses: ["[[JavaScript Strings and Unicode]]", "[[JavaScript Regular Expressions]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, scenario]
---

# JavaScript Scenario - Unicode Search Highlights

> [!abstract] Your task
> A normalized search finds a title but the highlight selects the wrong characters after an accent.

## Clarify the contract

Can the UI render normalized text? Here it must preserve the original spelling and highlight an entire grapheme.

Try it in `src/highlight.mjs` before opening the solution. Run `node src/highlight.mjs`. Write a failing assertion first.

## Options #level/mid

Normalizing the display would simplify offsets but changes the text. Keep each original segment and compare its normalized version.[^1]

## Build and test #level/senior

Segment the original title. Compare a single-grapheme query in NFC. Return the original UTF-16 offsets, which slice understands.[^1]

> [!example]- Compare your implementation
> ```js
> import assert from "node:assert/strict"
> const title="e\u0301 JS"
> const parts=new Intl.Segmenter("en",{granularity:"grapheme"})
> const hit=[...parts.segment(title)].find(p=>p.segment.normalize()==="é")
> assert.ok(hit)
> const end=hit.index+hit.segment.length
> assert.equal(title.slice(hit.index,end),"e\u0301")
> assert.equal(end,2)
> ```

## Code review

Normalized offsets cannot safely index the source. A multi-grapheme query needs a span across several segments.

## Say it in 30 seconds

Here it must preserve the original spelling and highlight an entire grapheme. Segment the original title. Compare a single-grapheme query in NFC. Return the original UTF-16 offsets, which slice understands.

## Check yourself

> [!question]- How would you support a query of several graphemes?
> Match a sequence of normalized segments. Map the first and last matching segments back to their original start and exclusive end offsets.

> [!question]- Which assumption would change your design?
> Normalizing the display would simplify offsets but changes the text. Keep each original segment and compare its normalized version.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Related

[[JavaScript Strings and Unicode]] · [[JavaScript Regular Expressions]] · [[_JavaScript|JavaScript]]

[^1]: [[JavaScript Strings and Unicode]] and [[JavaScript Regular Expressions]] for the underlying behavior. [[src 2026-12-15 javascript language and runtimes]] · [[src 2026-12-15 javascript algorithms]] · [[src 2026-12-15 javascript libraries]].

> [!lesson-nav] JavaScript · 59 of 62
> [[JavaScript Scenario - Prerequisite Cycle Report|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Scenario - Expiring an Interview Deadline|Next → Scenario - Expiring an Interview Deadline]]
