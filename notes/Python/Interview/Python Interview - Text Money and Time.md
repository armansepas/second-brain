---
type: interview
status: draft
sources: ["[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python, interview]
topics: ["[[_Python]]"]
lessons: ["[[Python Unicode and Encodings]]", "[[Python Regular Expressions]]", "[[Python Decimal Money]]", "[[Python Dates and Time Zones]]"]
questions: 12
---

# Python Interview - Text Money and Time

> [!abstract] Text Money and Time in the Job Board. Start with [[Python Unicode and Encodings]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · How many UTF-8 bytes does Café occupy?

> [!success]- Answer
> **Short answer** — Five.
>
> **Why** — The accented character occupies two bytes here.
>
> **Learn it** — [[Python Unicode and Encodings#Run it]]

### Q2 · easy · Which matching operation rejects an otherwise valid substring with trailing junk?

> [!success]- Answer
> **Short answer** — Use fullmatch.
>
> **Why** — The entire field must match the expression.
>
> **Learn it** — [[Python Regular Expressions#The pattern]]

### Q3 · easy · Where should a monetary Decimal originate?

> [!success]- Answer
> **Short answer** — In the source text.
>
> **Why** — A float may already contain a binary approximation.
>
> **Learn it** — [[Python Decimal Money#The pattern]]

## Medium

### Q4 · medium · How can two 01:30 readings be an hour apart? #level/mid

> [!success]- Answer
> **Short answer** — The regional offset changed.
>
> **Why** — The repeated local time identifies two UTC instants.
>
> **Learn it** — [[Python Dates and Time Zones#Run it]]

### Q5 · medium · Why combine case folding with normalization? #level/mid

> [!success]- Answer
> **Short answer** — They address distinct differences.
>
> **Why** — Folding handles case while normalization handles equivalent code-point sequences.
>
> **Learn it** — [[Python Unicode and Encodings#The pattern]]

### Q6 · medium · Why is EUR 70-50 invalid after matching? #level/mid

> [!success]- Answer
> **Short answer** — The order violates a numeric invariant.
>
> **Why** — The expression only checked the field shape.
>
> **Learn it** — [[Python Regular Expressions#Run it]]

## Hard

### Q7 · hard · Can three rounded line items differ from a rounded invoice total? #level/senior

> [!success]- Answer
> **Short answer** — Yes.
>
> **Why** — Rounding changes the intermediate values and hence the final sum.
>
> **Learn it** — [[Python Decimal Money#Change one thing]]

### Q8 · hard · Why is replacing tzinfo the wrong way to display an instant in another city? #level/senior

> [!success]- Answer
> **Short answer** — It relabels wall fields.
>
> **Why** — Conversion with astimezone preserves the instant.
>
> **Learn it** — [[Python Dates and Time Zones#Where it breaks]]

### Q9 · hard · Should an employer’s normalized name become its primary key? #level/senior

> [!success]- Answer
> **Short answer** — Use a stable source identity.
>
> **Why** — Equivalent labels can belong to different organizations.
>
> **Learn it** — [[Python Unicode and Encodings#Where it breaks]]

## Expert

### Q10 · expert · Why can two local objects in a repeated hour compare equal? #level/senior

> [!success]- Answer
> **Short answer** — The same tzinfo comparison ignores fold.
>
> **Why** — Compare UTC instants when the distinction matters.
>
> **Learn it** — [[Python Dates and Time Zones#Change one thing]]

### Q11 · expert · Is quantizing a value proof the original amount had an allowed scale? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — Rounding can conceal excess precision in the source.
>
> **Learn it** — [[Python Decimal Money#Where it breaks]]

### Q12 · expert · Why can a relaxed space rule admit a multiline salary? #level/senior

> [!success]- Answer
> **Short answer** — A whitespace class can include newlines.
>
> **Why** — Restrict the allowed character set when the format requires literal spaces.
>
> **Learn it** — [[Python Regular Expressions#Change one thing]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 4 of 10
> [[Python Interview - Classes and Types|← Previous]] · [[_Python Interview|Interview map]] · [[Python Interview - Iteration and Algorithms|Next → Iteration and Algorithms]]
