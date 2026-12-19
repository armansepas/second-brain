---
type: interview
status: draft
sources: ["[[src 2026-12-16 python and uv]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python, interview]
topics: ["[[_Python]]"]
lessons: ["[[Python NumPy Arrays and Broadcasting]]", "[[Python pandas Join Checks]]", "[[Python Redis Cache Expiry]]"]
questions: 12
---

# Python Interview - Data Pipelines

> [!abstract] Data Pipelines in the Job Board. Start with [[Python NumPy Arrays and Broadcasting]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What describes the size of each array dimension?

> [!success]- Answer
> **Short answer** — The shape.
>
> **Why** — Each entry gives the extent of one axis.
>
> **Learn it** — [[Python NumPy Arrays and Broadcasting#The pattern]]

### Q2 · easy · Which merge preserves unmatched jobs?

> [!success]- Answer
> **Short answer** — A left merge with jobs on the left.
>
> **Why** — Unmatched rows remain available for inspection.
>
> **Learn it** — [[Python pandas Join Checks#The pattern]]

### Q3 · easy · What denotes a missing Redis string key in this client?

> [!success]- Answer
> **Short answer** — None.
>
> **Why** — An empty string can be an actual cached value.
>
> **Learn it** — [[Python Redis Cache Expiry#The pattern]]

## Medium

### Q4 · medium · Why did editing the preview change the source array? #level/mid

> [!success]- Answer
> **Short answer** — Basic slicing returned a view.
>
> **Why** — Both objects refer to the same storage.
>
> **Learn it** — [[Python NumPy Arrays and Broadcasting#Run it]]

### Q5 · medium · How do you count vacancies lacking an employer match? #level/mid

> [!success]- Answer
> **Short answer** — Check the left_only indicator.
>
> **Why** — A left join preserves those unmatched vacancies.
>
> **Learn it** — [[Python pandas Join Checks#Run it]]

### Q6 · medium · How can a legitimate blank title cause repeated database reads? #level/mid

> [!success]- Answer
> **Short answer** — A truthiness check mistakes an empty value for absence.
>
> **Why** — Compare explicitly with None.
>
> **Learn it** — [[Python Redis Cache Expiry#Change one thing]]

## Hard

### Q7 · hard · How can a square fixture conceal a wrong-axis operation? #level/senior

> [!success]- Answer
> **Short answer** — Both dimensions have the same length.
>
> **Why** — A rectangular fixture can expose incorrect alignment.
>
> **Learn it** — [[Python NumPy Arrays and Broadcasting#Change one thing]]

### Q8 · hard · What stops a duplicate employer from doubling a report? #level/senior

> [!success]- Answer
> **Short answer** — Use many-to-one validation.
>
> **Why** — The right-hand key must be unique for that relationship.
>
> **Learn it** — [[Python pandas Join Checks#Change one thing]]

### Q9 · hard · Why can immediate invalidation still leave an old title visible? #level/senior

> [!success]- Answer
> **Short answer** — A reader can refill after invalidation.
>
> **Why** — It may already have fetched an older database value.
>
> **Learn it** — [[Python Redis Cache Expiry#Where it breaks]]

## Expert

### Q10 · expert · Why can broadcasting run out of memory without copying a small operand? #level/senior

> [!success]- Answer
> **Short answer** — The output can still be enormous.
>
> **Why** — Estimate the full result shape and element width.
>
> **Learn it** — [[Python NumPy Arrays and Broadcasting#Where it breaks]]

### Q11 · expert · Why can null employer IDs produce surprising matches? #level/senior

> [!success]- Answer
> **Short answer** — pandas may match null keys to each other.
>
> **Why** — Exclude unknown identifiers before matching.
>
> **Learn it** — [[Python pandas Join Checks#Where it breaks]]

### Q12 · expert · When should a private listing bypass caching entirely? #level/senior

> [!success]- Answer
> **Short answer** — When stale reads cannot be tolerated.
>
> **Why** — Expiry alone cannot enforce immediate consistency.
>
> **Learn it** — [[Python Redis Cache Expiry#Where it breaks]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 10 of 10
> [[Python Interview - HTTP and Automation|← Previous]] · [[_Python Interview|Interview map]] · [[_Web Scraping|Next → Web Scraping]]
