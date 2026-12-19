---
type: interview
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, pydantic, interview]
topics: ["[[_Pydantic]]"]
lessons: ["[[Pydantic Models and Constraints]]", "[[Pydantic Validators and Strictness]]", "[[Pydantic Settings and Environment]]", "[[Pydantic Partial Updates and Serialization]]"]
questions: 12
---

# Pydantic Interview - Validation and Settings

> [!abstract] Validation and Settings in the Job Board. Start with [[Pydantic Models and Constraints]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · What does a BaseModel declare?

> [!success]- Answer
> **Short answer** — A set of fields with validation rules.
>
> **Why** — Successful construction produces a model with the declared shape.
>
> **Learn it** — [[Pydantic Models and Constraints#The pattern]]

### Q2 · easy · What does a nonnegative field constraint guarantee?

> [!success]- Answer
> **Short answer** — The accepted value is at least zero.
>
> **Why** — A relationship between two fields requires another check.
>
> **Learn it** — [[Pydantic Validators and Strictness#The pattern]]

### Q3 · easy · Which environment key supplies the database URL?

> [!success]- Answer
> **Short answer** — BOARD_DATABASE_URL.
>
> **Why** — The configured prefix combines with the field name.
>
> **Learn it** — [[Pydantic Settings and Environment#The pattern]]

## Medium

### Q4 · medium · How do you validate a JSON array without an envelope model? #level/mid

> [!success]- Answer
> **Short answer** — Use a TypeAdapter for a list of CreateJob.
>
> **Why** — Each element passes through its own validation.
>
> **Learn it** — [[Pydantic Models and Constraints#In the Job Board]]

### Q5 · medium · Which failure does a numeric string cause in the strict salary example? #level/mid

> [!success]- Answer
> **Short answer** — An integer type error.
>
> **Why** — Strict field validation rejects the string before the order check.
>
> **Learn it** — [[Pydantic Validators and Strictness#In the Job Board]]

### Q6 · medium · How can two descriptions both equal None but request different actions? #level/mid

> [!success]- Answer
> **Short answer** — One field may have been omitted.
>
> **Why** — Inspect the supplied fields before applying changes.
>
> **Learn it** — [[Pydantic Partial Updates and Serialization#In the Job Board]]

## Hard

### Q7 · hard · Why is accepting an organization field unsafe even when it is a valid integer? #level/senior

> [!success]- Answer
> **Short answer** — Type correctness cannot establish ownership.
>
> **Why** — Derive the tenant from authenticated membership.
>
> **Learn it** — [[Pydantic Models and Constraints#Design review]]

### Q8 · hard · Why avoid querying the database from each field validator? #level/senior

> [!success]- Answer
> **Short answer** — Batch validation can turn into many lookups.
>
> **Why** — Keep typed rules local and coordinate external checks explicitly.
>
> **Learn it** — [[Pydantic Validators and Strictness#Design review]]

### Q9 · hard · Can a hidden principal mapping safely appear in every diagnostic dump? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — A representation setting does not exclude every serialization or error path.
>
> **Learn it** — [[Pydantic Settings and Environment#Design review]]

## Expert

### Q10 · expert · Why does a JSON response sometimes contain escaped JSON as a string? #level/senior

> [!success]- Answer
> **Short answer** — Encoded JSON text went through another encoder.
>
> **Why** — Supply the expected Python values or own the raw response.
>
> **Learn it** — [[Pydantic Partial Updates and Serialization#Design review]]

### Q11 · expert · Does strict mode guarantee identical behavior for Python and JSON inputs? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — Conversion rules depend on the source and target type.
>
> **Learn it** — [[Pydantic Validators and Strictness#Try a change]]

### Q12 · expert · Why can dropping nulls make a clearing operation impossible? #level/senior

> [!success]- Answer
> **Short answer** — It erases the caller’s explicit instruction.
>
> **Why** — Drop unset fields while preserving supplied nulls.
>
> **Learn it** — [[Pydantic Partial Updates and Serialization#Try a change]]

## Related

[[_Pydantic Interview]] · [[_Pydantic]]

> [!lesson-nav] Pydantic Interview · 1 of 1
> [[_Pydantic Interview|← Previous]] · [[_Pydantic Interview|Interview map]] · [[_SQLAlchemy|Next → SQLAlchemy]]
