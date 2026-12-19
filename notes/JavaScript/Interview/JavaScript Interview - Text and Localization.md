---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Strings and Unicode]]", "[[JavaScript Regular Expressions]]", "[[JavaScript Internationalization]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Text and Localization

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · What does string length count?

> [!success]- Answer
> Strings expose UTF-16 code units. A supplementary code point occupies two units.
>
> **Learn it** · [[JavaScript Strings and Unicode#Design and behavior]]

### Q2 · easy · When is a literal string method preferable?

> [!success]- Answer
> includes and startsWith already express literal intent. Regex is useful when structure or captures matter.
>
> **Learn it** · [[JavaScript Regular Expressions#Design and behavior]]

### Q3 · easy · Who decides the currency?

> [!success]- Answer
> Locale controls formatting. The application must supply the currency code for currency style.
>
> **Learn it** · [[JavaScript Internationalization#Design and behavior]]

## Medium

### Q4 · medium · Does spreading a string solve truncation? #level/mid

> [!success]- Answer
> Iteration yields code points. A grapheme can contain several code points, so use Intl.Segmenter for user-facing boundaries.
>
> **Learn it** · [[JavaScript Strings and Unicode#Does spreading a string solve truncation?]]

### Q5 · medium · Why can repeated test calls with the same global regex and input disagree? #level/mid

> [!success]- Answer
> Global and sticky patterns carry lastIndex between calls. Avoid those flags for independent predicates or reset state.
>
> **Learn it** · [[JavaScript Regular Expressions#Why can repeated test calls with the same global regex and input disagree?]]

### Q6 · medium · Why does Job 10 precede Job 2 by default? #level/mid

> [!success]- Answer
> A lexical comparison compares digits as text. Numeric collation treats digit runs as numbers.
>
> **Learn it** · [[JavaScript Internationalization#Why does Job 10 precede Job 2 by default?]]

## Hard

### Q7 · hard · Why can matching visually identical tags fail? #level/senior

> [!success]- Answer
> Composed and decomposed spellings can have different code units. Normalize both sides using the same form before comparison.
>
> **Learn it** · [[JavaScript Strings and Unicode#What can break]]

### Q8 · hard · Does a lazy quantifier guarantee linear time? #level/senior

> [!success]- Answer
> Laziness changes the order of attempts. Ambiguous paths can still require extensive backtracking. Simplify the grammar and limit input.
>
> **Learn it** · [[JavaScript Regular Expressions#What can break]]

### Q9 · hard · What makes localized snapshots brittle? #level/senior

> [!success]- Answer
> Locale data and runtime versions can change spacing and punctuation. Assert meaningful parts and pin the environment when exact text matters.
>
> **Learn it** · [[JavaScript Internationalization#What can break]]

## Expert

### Q10 · expert · Can you reuse offsets after normalizing text? #level/senior

> [!success]- Answer
> Normalization can change length. An index in the normalized string may point elsewhere in the original. Track a mapping or highlight within the normalized representation.
>
> **Learn it** · [[JavaScript Strings and Unicode#What can break]]

### Q11 · expert · Why escape interpolated text before constructing a pattern? #level/senior

> [!success]- Answer
> RegExp.escape makes a fragment literal even near other syntax. It cannot fix ambiguous repetition in the surrounding expression.
>
> **Learn it** · [[JavaScript Regular Expressions#What can break]]

### Q12 · expert · Can a comparator return values other than one and minus one? #level/senior

> [!success]- Answer
> Only the sign and zero carry ordering meaning. Collator implementations can use different magnitudes.
>
> **Learn it** · [[JavaScript Internationalization#What can break]]

## Related

[[JavaScript Strings and Unicode]] · [[JavaScript Regular Expressions]] · [[JavaScript Internationalization]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 7 of 17
> [[JavaScript Interview - Collections and Iteration|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Time and Scheduling|Next → Time and Scheduling]]
