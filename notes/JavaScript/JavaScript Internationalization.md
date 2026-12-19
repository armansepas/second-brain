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

# JavaScript Internationalization

> [!abstract] Job feed
> A salary label, a relative date and a sorted company list must follow the reader’s locale. Store raw values and format at the edge.

## Design and behavior

**Who decides the currency?** Locale controls formatting. The application must supply the currency code for currency style.

NumberFormat handles currency, units, precision and notation. DateTimeFormat needs an explicit timeZone for reproducible output. RelativeTimeFormat needs a signed value and unit. ListFormat joins labels, PluralRules selects grammatical categories and Segmenter finds text boundaries.

Pass ordered locale preferences and inspect resolvedOptions when fallback matters. Reuse a Collator for large sorts. Use formatToParts for markup without splitting on punctuation.[^lab]

### Why does Job 10 precede Job 2 by default? #level/mid

A lexical comparison compares digits as text. Numeric collation treats digit runs as numbers.[^lab]

```mermaid
flowchart LR
  A["Raw value"] --> B["Locale and options"] --> C["Label"]
```
*Raw value → Locale and options → Label in the example below.*[^lab]

Use `src/intl.mjs` for this isolated job-feed exercise. Run `node src/intl.mjs`.

```js
import assert from "node:assert/strict"
const pay = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"})
assert.ok(pay.formatToParts(500).some(x=>x.type==="currency"))
const compare = new Intl.Collator("en",{numeric:true}).compare
assert.deepEqual(["Job 10","Job 2"].sort(compare),["Job 2","Job 10"])
const rel = new Intl.RelativeTimeFormat("en",{numeric:"auto"})
assert.equal(rel.format(-1,"day"),"yesterday") // display only
```

### What can break #level/senior

**What makes localized snapshots brittle?** Locale data and runtime versions can change spacing and punctuation. Assert meaningful parts and pin the environment when exact text matters.[^lab]

**Can a comparator return values other than one and minus one?** Only the sign and zero carry ordering meaning. Collator implementations can use different magnitudes.[^lab]

### Try it before reading the answer

Sort names with different accents, then require stable pagination.

> [!example]- One way to check your solution
> Choose a locale and sensitivity policy. Add a unique id as tie-breaker when compare returns zero.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- Who decides the currency?
> Locale controls formatting. The application must supply the currency code for currency style.

> [!question]- What makes localized snapshots brittle?
> Locale data and runtime versions can change spacing and punctuation. Assert meaningful parts and pin the environment when exact text matters.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Proxy and Reflect]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — ECMA-402 and MDN Intl guide. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 24 of 62
> [[JavaScript Proxy and Reflect|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Binary Data and Typed Arrays|Next → Binary Data and Typed Arrays]]
