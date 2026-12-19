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

# JavaScript Strings and Unicode

> [!abstract] Job feed
> A title preview cuts an emoji in half. Decide whether the limit counts UTF-16 units, code points, visible characters or encoded bytes.

## Design and behavior

**What does string length count?** Strings expose UTF-16 code units. A supplementary code point occupies two units.

Use trim, startsWith, endsWith and includes for literal checks. indexOf and lastIndexOf give code-unit offsets. slice accepts negative offsets, substring clamps negatives and swaps reversed endpoints. split and join tokenize literal delimiters. replace changes one string occurrence, replaceAll changes every one.

Normalize comparable text to NFC when canonical equivalence matters. Keep the original for display. Use toLocaleLowerCase for a chosen locale. padStart, padEnd and repeat measure strings differently from screen width.[^lab]

### Does spreading a string solve truncation? #level/mid

Iteration yields code points. A grapheme can contain several code points, so use Intl.Segmenter for user-facing boundaries.[^lab]

```mermaid
flowchart LR
  A["Title"] --> B["Segment graphemes"] --> C["Preview"]
```
*Title → Segment graphemes → Preview in the example below.*[^lab]

Use `src/unicode.mjs` for this isolated job-feed exercise. Run `node src/unicode.mjs`.

```js
import assert from "node:assert/strict"
const title = "👩‍💻 JS"
const segmenter = new Intl.Segmenter("en",{granularity:"grapheme"})
const pieces = [...segmenter.segment(title)].map(p=>p.segment)
assert.equal(pieces[0],"👩‍💻") // joined emoji
assert.equal([...pieces[0]].length,3)
assert.equal("e\u0301".normalize(),"é")
assert.equal(new TextEncoder().encode("é").length,2)
```

### What can break #level/senior

**Why can matching visually identical tags fail?** Composed and decomposed spellings can have different code units. Normalize both sides using the same form before comparison.[^lab]

**Can you reuse offsets after normalizing text?** Normalization can change length. An index in the normalized string may point elsewhere in the original. Track a mapping or highlight within the normalized representation.[^lab]

### Try it before reading the answer

Take the first two visible characters of an accented title.

> [!example]- One way to check your solution
> Segment first, take two segments and join them. Include a decomposed accent and a joined emoji in the fixture.

> [!ai] Verified on 2026-12-15
> The new runnable example passed on Node 26.15.0 with strict JavaScript checking in TypeScript 7.0.2. Browser support comes from documentation.

## Check yourself

> [!question]- What does string length count?
> Strings expose UTF-16 code units. A supplementary code point occupies two units.

> [!question]- Why can matching visually identical tags fail?
> Composed and decomposed spellings can have different code units. Normalize both sides using the same form before comparison.

## Related

[[_JavaScript|JavaScript]] · [[JavaScript Function Composition and Memoization]]

[^lab]: [[src 2026-12-15 javascript language and runtimes]] — MDN String, Unicode normalization and Intl.Segmenter. The job-feed constraints and exercises are teaching examples.

> [!lesson-nav] JavaScript · 19 of 62
> [[JavaScript Function Composition and Memoization|← Previous]] · [[_JavaScript|Topic map]] · [[JavaScript Numbers BigInt and JSON|Next → Numbers BigInt and JSON]]
