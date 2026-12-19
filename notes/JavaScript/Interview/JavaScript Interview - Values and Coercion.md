---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Values and Types]]", "[[JavaScript Operators and Destructuring]]", "[[JavaScript Numbers BigInt and JSON]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Values and Coercion

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · Why can a blank filter become zero?

> [!success]- Answer
> Numeric conversion of an empty or whitespace-only string gives zero. Validate the original text first.
>
> **Learn it** · [[JavaScript Values and Types#Review exercise]]

### Q2 · easy · When is a destructuring default evaluated?

> [!success]- Answer
> A missing or undefined value triggers the default. Null, false and zero survive binding.
>
> **Learn it** · [[JavaScript Operators and Destructuring#Design and behavior]]

### Q3 · easy · Why can distinct integer IDs compare equal?

> [!success]- Answer
> Above the safe integer range consecutive mathematical integers can map to one Number.
>
> **Learn it** · [[JavaScript Numbers BigInt and JSON#Design and behavior]]

## Medium

### Q4 · medium · Why reject 2e3 for a salary field that accepts decimal digits only? #level/mid

> [!success]- Answer
> Number accepts exponent notation. A digits-only product rule is stricter than JavaScript’s number grammar.
>
> **Learn it** · [[JavaScript Values and Types#Why reject 2e3 for a salary field that accepts decimal digits only?]]

### Q5 · medium · Why can optional access still throw? #level/mid

> [!success]- Answer
> An uninterrupted optional chain short-circuits. Parenthesizing an intermediate result and then reading a property can dereference undefined.
>
> **Learn it** · [[JavaScript Operators and Destructuring#Why can optional access still throw?]]

### Q6 · medium · Can BigInt repair a rounded Number? #level/mid

> [!success]- Answer
> Converting after rounding cannot restore the missing digit. Parse the original decimal string or use reviver source for primitive tokens.
>
> **Learn it** · [[JavaScript Numbers BigInt and JSON#Can BigInt repair a rounded Number?]]

## Hard

### Q7 · hard · Can parseInt validate a whole field? #level/senior

> [!success]- Answer
> Parsing can stop at a non-digit and accept a prefix such as 12 in 12px. Require a full match to reject trailing junk.
>
> **Learn it** · [[JavaScript Values and Types#What can break]]

### Q8 · hard · What makes a short-circuit expression return zero? #level/senior

> [!success]- Answer
> Logical AND returns its first falsy operand or the last operand. Convert a count to an explicit boolean when rendering conditionally.
>
> **Learn it** · [[JavaScript Operators and Destructuring#What can break]]

### Q9 · hard · What happens when JSON.stringify encounters a BigInt by default? #level/senior

> [!success]- Answer
> JSON.stringify rejects BigInt by default. Convert deliberately at the API boundary and document the resulting string type.
>
> **Learn it** · [[JavaScript Numbers BigInt and JSON#What can break]]

## Expert

### Q10 · expert · Why check safety after validating digits? #level/senior

> [!success]- Answer
> Large integer strings can round to the same Number. Reject unsafe results or retain the original string for identifiers.
>
> **Learn it** · [[JavaScript Values and Types#What can break]]

### Q11 · expert · What is special about a logical assignment target? #level/senior

> [!success]- Answer
> Logical assignments evaluate the left reference once and skip the write if the condition fails. Expanding them into ordinary assignment can invoke a setter unnecessarily.
>
> **Learn it** · [[JavaScript Operators and Destructuring#What can break]]

### Q12 · expert · When is JSON.rawJSON insufficient? #level/senior

> [!success]- Answer
> It inserts validated primitive JSON text verbatim. It gives no guarantee that downstream parsers preserve a large numeric token exactly.
>
> **Learn it** · [[JavaScript Numbers BigInt and JSON#What can break]]

## Related

[[JavaScript Values and Types]] · [[JavaScript Operators and Destructuring]] · [[JavaScript Numbers BigInt and JSON]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 2 of 17
> [[JavaScript Interview - Standards and Modules|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Functions and Closures|Next → Functions and Closures]]
