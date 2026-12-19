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
lessons: ["[[TypeScript Functions and Overloads]]", "[[TypeScript Tuples and Rest Parameters]]"]
questions: 12
---

# TypeScript Interview - Functions and Tuples

> [!abstract] Practice aloud
> A wrapper forwards a search query and an optional page to another function. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · What does an overload signature describe?

> [!success]- Answer
> One public call shape and its promised return type.
>
> **Learn it** · [[TypeScript Functions and Overloads#Connect call shapes to results]]

### Q2 · easy · What does a tuple add to an array of strings and numbers?

> [!success]- Answer
> It constrains individual positions and the allowed lengths.
>
> **Learn it** · [[TypeScript Tuples and Rest Parameters#Keep each argument in its position]]

### Q3 · easy · Which part of an overload contains executable code?

> [!success]- Answer
> Only the implementation has a body. The preceding signatures describe calls.
>
> **Learn it** · [[TypeScript Functions and Overloads#Connect call shapes to results]]

## Medium

### Q4 · medium · Do tuple labels become object keys? #level/mid

> [!success]- Answer
> No. They document positions. Runtime access still uses indexes.
>
> **Learn it** · [[TypeScript Tuples and Rest Parameters#Keep each argument in its position]]

### Q5 · medium · Why prefer a union when all calls return the same type? #level/mid

> [!success]- Answer
> It accepts both individual cases and union-valued callers without duplicating signatures.
>
> **Learn it** · [[TypeScript Functions and Overloads#Connect call shapes to results]]

### Q6 · medium · Why does a page argument sometimes get the default value? #level/mid

> [!success]- Answer
> The optional trailing slot can be absent. The destructuring default handles undefined.
>
> **Learn it** · [[TypeScript Tuples and Rest Parameters#Keep each argument in its position]]

## Hard

### Q7 · hard · What does index? in a callback actually permit? #level/senior

> [!success]- Answer
> The invoker may omit the index. Callbacks that ignore a supplied index already work without making it optional.
>
> **Learn it** · [[TypeScript Functions and Overloads#Connect call shapes to results]]

### Q8 · hard · Why might spreading a normal array into a fixed call fail? #level/senior

> [!success]- Answer
> The array does not establish the required length or order. Give the arguments a tuple type.
>
> **Learn it** · [[TypeScript Tuples and Rest Parameters#Keep each argument in its position]]

### Q9 · hard · Why can a string-or-array argument fail when the body accepts it? #level/senior

> [!success]- Answer
> Call resolution sees only public overloads. Narrow the input or expose the union signature.
>
> **Learn it** · [[TypeScript Functions and Overloads#Connect call shapes to results]]

## Expert

### Q10 · expert · How does a generic wrapper retain trailing argument types? #level/senior

> [!success]- Answer
> Capture the argument tuple as T and spread it in the resulting variadic tuple.
>
> **Learn it** · [[TypeScript Tuples and Rest Parameters#Keep each argument in its position]]

### Q11 · expert · Does the TypeScript this parameter consume the first JavaScript argument? #level/senior

> [!success]- Answer
> No. It describes the required receiver and is erased. Supply the receiver through the call form.
>
> **Learn it** · [[TypeScript Functions and Overloads#Connect call shapes to results]]

### Q12 · expert · Why prefer a readonly tuple at an input boundary? #level/senior

> [!success]- Answer
> It accepts const tuples and prevents mutation through that reference. It cannot guarantee other aliases never mutate.
>
> **Follow-up** · What should happen when a caller supplies only the query? The optional slot may be omitted. Exercise the default page and an explicit second page separately.
>
> **Learn it** · [[TypeScript Tuples and Rest Parameters#Keep each argument in its position]] · [[TypeScript Functions and Overloads#Connect call shapes to results]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 3 of 12
> [[TypeScript Interview - Narrowing and Trust|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Generic API Design|Next → Generic API Design]]
