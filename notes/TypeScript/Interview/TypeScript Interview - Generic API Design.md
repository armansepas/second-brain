---
type: interview
status: draft
sources: ["[[src 2026-12-16 typescript language and compiler]]", "[[src 2026-12-16 typescript projects and releases]]", "[[src 2026-11-29 typescript docs]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [typescript, enriched, interview]
topics: ["[[_TypeScript]]"]
lessons: ["[[TypeScript Generics]]", "[[TypeScript Compatibility and Variance]]"]
questions: 12
---

# TypeScript Interview - Generic API Design

> [!abstract] Practice aloud
> A salary renderer is being registered for a stream of jobs, some without a salary. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · Why use a generic parameter for a job reader?

> [!success]- Answer
> It preserves a relationship between the caller’s input shape and the output.
>
> **Learn it** · [[TypeScript Generics#Keep keys tied to values]]

### Q2 · easy · What is structural compatibility?

> [!success]- Answer
> The destination’s required members determine assignability for ordinary object shapes, independent of their declared names.
>
> **Learn it** · [[TypeScript Compatibility and Variance#Check the direction of a callback]]

### Q3 · easy · What does keyof T represent?

> [!success]- Answer
> The union of property keys available on T. A key constraint excludes misspellings.
>
> **Learn it** · [[TypeScript Generics#Keep keys tied to values]]

## Medium

### Q4 · medium · Can a producer of paid jobs substitute for one producing jobs? #level/mid

> [!success]- Answer
> Yes. Every paid job supplies the requested base shape. This is covariance of the result.
>
> **Learn it** · [[TypeScript Compatibility and Variance#Check the direction of a callback]]

### Q5 · medium · Why return T[K] instead of T[keyof T]? #level/mid

> [!success]- Answer
> The selected key narrows the return type. All possible keys would merge unrelated field types.
>
> **Learn it** · [[TypeScript Generics#Keep keys tied to values]]

### Q6 · medium · Which handler can accept a stream of paid jobs? #level/mid

> [!success]- Answer
> A general job handler is safe because every paid job meets its requirements.
>
> **Learn it** · [[TypeScript Compatibility and Variance#Check the direction of a callback]]

## Hard

### Q7 · hard · What does a generic default do when inference succeeds? #level/senior

> [!success]- Answer
> The inferred candidate is used. The default supplies a type when inference has no candidate.
>
> **Learn it** · [[TypeScript Generics#Keep keys tied to values]]

### Q8 · hard · Why reject a salary-only callback at an all-jobs boundary? #level/senior

> [!success]- Answer
> The invoker could supply an unpaid job. The narrower callback cannot honor the full contract.
>
> **Learn it** · [[TypeScript Compatibility and Variance#Check the direction of a callback]]

### Q9 · hard · Can a function return a fresh object containing just its generic constraint as T? #level/senior

> [!success]- Answer
> No. The caller may have supplied a stricter subtype with additional required fields.
>
> **Learn it** · [[TypeScript Generics#Keep keys tied to values]]

## Expert

### Q10 · expert · Can changing a callback property to a method weaken strict checks? #level/senior

> [!success]- Answer
> Yes. Method parameters have a bivariant exception under strictFunctionTypes. A function property checks the unsafe direction.
>
> **Learn it** · [[TypeScript Compatibility and Variance#Check the direction of a callback]]

### Q11 · expert · What happens when the selected key might be title or views? #level/senior

> [!success]- Answer
> The result can be a string or number. Narrow the key before reading or narrow the resulting value.
>
> **Learn it** · [[TypeScript Generics#Keep keys tied to values]]

### Q12 · expert · Can an out annotation force arbitrary structurally different types to compare covariantly? #level/senior

> [!success]- Answer
> No. Annotations participate in instantiation comparisons. They must reflect actual use and cannot rewrite structural behavior.
>
> **Follow-up** · What would expose a reversed assignment? Try an unpaid job in a test. A renderer that requires a salary cannot serve the entire stream.
>
> **Learn it** · [[TypeScript Compatibility and Variance#Check the direction of a callback]] · [[TypeScript Generics#Keep keys tied to values]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 4 of 12
> [[TypeScript Interview - Functions and Tuples|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Deriving Types|Next → Deriving Types]]
