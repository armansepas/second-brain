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
lessons: ["[[TypeScript Overview]]", "[[TypeScript Types and Interfaces]]", "[[TypeScript Inference and Literal Types]]"]
questions: 12
---

# TypeScript Interview - Modeling Job Data

> [!abstract] Practice aloud
> A candidate sees an unexpected salary in a public response. The serializer received a value typed as a job card. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · What survives a type annotation at runtime?

> [!success]- Answer
> The JavaScript value survives. An ordinary type annotation is erased.
>
> **Learn it** · [[TypeScript Overview#Separate the checker from the program]]

### Q2 · easy · Which keyword stops assignment through the panel property?

> [!success]- Answer
> readonly restricts writes through that reference during checking.
>
> **Learn it** · [[TypeScript Types and Interfaces#Read access and shared ownership]]

### Q3 · easy · What type does the callback parameter receive?

> [!success]- Answer
> State flows from the annotated function type into the callback.
>
> **Learn it** · [[TypeScript Inference and Literal Types#Preserve the intended result type]]

## Medium

### Q4 · medium · Why can a record with salary satisfy a type asking only for id? #level/mid

> [!success]- Answer
> Structural compatibility requires the specified members. An existing value can carry additional fields.
>
> **Learn it** · [[TypeScript Overview#Separate the checker from the program]]

### Q5 · medium · Why can a typo fail in a fresh object but pass after assignment to a variable? #level/mid

> [!success]- Answer
> Fresh literals get an additional excess-property check. A variable is compared structurally when it supplies the required members.
>
> **Learn it** · [[TypeScript Types and Interfaces#Read access and shared ownership]]

### Q6 · medium · Why can a const object’s status widen to string? #level/mid

> [!success]- Answer
> The binding cannot be replaced, but the field can be reassigned. Inference allows compatible future writes.
>
> **Learn it** · [[TypeScript Inference and Literal Types#Preserve the intended result type]]

## Hard

### Q7 · hard · Can a public return type prevent a private salary from being serialized? #level/senior

> [!success]- Answer
> No. Build the permitted output explicitly because the annotation leaves the original keys intact.
>
> **Learn it** · [[TypeScript Overview#Separate the checker from the program]]

### Q8 · hard · Would Readonly on the outer job stop tags.push? #level/senior

> [!success]- Answer
> Only the property becomes readonly. Use a readonly array type to restrict array operations too.
>
> **Learn it** · [[TypeScript Types and Interfaces#Read access and shared ownership]]

### Q9 · hard · Where would you catch an accidental third return case early? #level/senior

> [!success]- Answer
> Annotate the exported return union so the unexpected case fails at its source.
>
> **Learn it** · [[TypeScript Inference and Literal Types#Preserve the intended result type]]

## Expert

### Q10 · expert · Would a successful compiler run prove a remote payload is valid? #level/senior

> [!success]- Answer
> No. Check the received value at runtime before giving it a trusted type.
>
> **Learn it** · [[TypeScript Overview#Separate the checker from the program]]

### Q11 · expert · Why could copied job objects still change inside a new array? #level/senior

> [!success]- Answer
> Spreading the array copies references to its elements. Copy mutable nested records when the snapshot must be independent.
>
> **Learn it** · [[TypeScript Types and Interfaces#Read access and shared ownership]]

### Q12 · expert · What trade-off comes with annotating every local as string? #level/senior

> [!success]- Answer
> It can lose literal information needed for later narrowing. Keep inference where it preserves useful precision.
>
> **Follow-up** · How would you prove the fix? Inspect the emitted JSON for a job containing extra internal fields. Verify the exact public keys after projection.
>
> **Learn it** · [[TypeScript Inference and Literal Types#Preserve the intended result type]] · [[TypeScript Overview#Separate the checker from the program]] · [[TypeScript Types and Interfaces#Read access and shared ownership]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 1 of 12
> [[_TypeScript Interview|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Narrowing and Trust|Next → Narrowing and Trust]]
