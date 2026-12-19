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
lessons: ["[[TypeScript Utility Types]]", "[[TypeScript Mapped and Conditional Types]]"]
questions: 12
---

# TypeScript Interview - Deriving Types

> [!abstract] Practice aloud
> A public analytics event removes trace metadata while retaining the payload for each event kind. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · Which helper selects a list of public fields?

> [!success]- Answer
> Pick declares a shape containing only the named keys. Construct that output at runtime too.
>
> **Learn it** · [[TypeScript Utility Types#Preserve each variant in a public DTO]]

### Q2 · easy · What does a mapped type iterate over?

> [!success]- Answer
> A union of keys. It computes a property for each surviving key.
>
> **Learn it** · [[TypeScript Mapped and Conditional Types#Choose distribution deliberately]]

### Q3 · easy · Does Partial make an entire nested patch optional recursively?

> [!success]- Answer
> It operates on the outer properties. A supplied nested object still needs its required fields.
>
> **Learn it** · [[TypeScript Utility Types#Preserve each variant in a public DTO]]

## Medium

### Q4 · medium · What triggers distribution in a generic conditional? #level/mid

> [!success]- Answer
> A naked type parameter on the checked side is evaluated independently for each union member.
>
> **Learn it** · [[TypeScript Mapped and Conditional Types#Choose distribution deliberately]]

### Q5 · medium · Why might ordinary Omit lose a search-only query property? #level/mid

> [!success]- Answer
> It starts from keys available across the union. A field exclusive to one member can disappear.
>
> **Learn it** · [[TypeScript Utility Types#Preserve each variant in a public DTO]]

### Q6 · medium · How do you test an entire union at once? #level/mid

> [!success]- Answer
> Wrap the operands in singleton tuples so the checked type is no longer a bare parameter.
>
> **Learn it** · [[TypeScript Mapped and Conditional Types#Choose distribution deliberately]]

## Hard

### Q7 · hard · How can you remove trace while keeping variant payloads? #level/senior

> [!success]- Answer
> Distribute a conditional over the members and apply Omit separately inside each branch.
>
> **Learn it** · [[TypeScript Utility Types#Preserve each variant in a public DTO]]

### Q8 · hard · How does infer extract a row type? #level/senior

> [!success]- Answer
> Match an array-shaped type with an inferred element in the condition and use that binding in the true branch.
>
> **Learn it** · [[TypeScript Mapped and Conditional Types#Choose distribution deliberately]]

### Q9 · hard · How could a typo in an omitted key silently survive? #level/senior

> [!success]- Answer
> Omit accepts general property keys. Constrain a custom key parameter to keyof T when removal must be checked.
>
> **Learn it** · [[TypeScript Utility Types#Preserve each variant in a public DTO]]

## Expert

### Q10 · expert · Why can an empty union vanish instead of selecting the false branch? #level/senior

> [!success]- Answer
> A distributive conditional has no members over which to run when T is never.
>
> **Learn it** · [[TypeScript Mapped and Conditional Types#Choose distribution deliberately]]

### Q11 · expert · Why can a supposedly public DTO still expose trace in logs? #level/senior

> [!success]- Answer
> The static projection does not remove runtime fields. Serialize an explicit projection.
>
> **Learn it** · [[TypeScript Utility Types#Preserve each variant in a public DTO]]

### Q12 · expert · Why guard never before testing whether every state is open? #level/senior

> [!success]- Answer
> A wrapped never is assignable to the wrapped open type. An explicit guard encodes the intended empty policy.
>
> **Follow-up** · Which two properties would you test separately? Check that the view event keeps its id at compile time and that serialized data contains no private trace at runtime.
>
> **Learn it** · [[TypeScript Mapped and Conditional Types#Choose distribution deliberately]] · [[TypeScript Utility Types#Preserve each variant in a public DTO]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 5 of 12
> [[TypeScript Interview - Generic API Design|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Type Level Algorithms|Next → Type Level Algorithms]]
