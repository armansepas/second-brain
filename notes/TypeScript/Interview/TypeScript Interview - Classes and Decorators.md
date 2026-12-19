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
lessons: ["[[TypeScript Classes and Mixins]]", "[[TypeScript Decorators]]"]
questions: 12
---

# TypeScript Interview - Classes and Decorators

> [!abstract] Practice aloud
> The service adds tracing and saved state to job cards. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · Which side of a class does implements check?

> [!success]- Answer
> The instance shape. The constructor and static side need a separate construct signature.
>
> **Learn it** · [[TypeScript Classes and Mixins#Compose a saved job]]

### Q2 · easy · What can a method decorator return?

> [!success]- Answer
> It can supply a replacement method or leave the original in place.
>
> **Learn it** · [[TypeScript Decorators#Wrap a method without losing its receiver]]

### Q3 · easy · What does a mixin return in this pattern?

> [!success]- Answer
> A new subclass extending the supplied constructor with additional instance behavior.
>
> **Learn it** · [[TypeScript Classes and Mixins#Compose a saved job]]

## Medium

### Q4 · medium · Where should a per-request log go? #level/mid

> [!success]- Answer
> Inside the returned wrapper so it runs on each call instead of once at class definition.
>
> **Learn it** · [[TypeScript Decorators#Wrap a method without losing its receiver]]

### Q5 · medium · Will implements fill in a missing save method? #level/mid

> [!success]- Answer
> No. It checks the class definition. The class must provide the implementation itself.
>
> **Learn it** · [[TypeScript Classes and Mixins#Compose a saved job]]

### Q6 · medium · Why forward the receiver explicitly? #level/mid

> [!success]- Answer
> An ordinary detached method call loses the original receiver. Passing this to call preserves instance field access.
>
> **Learn it** · [[TypeScript Decorators#Wrap a method without losing its receiver]]

## Hard

### Q7 · hard · How can a mixin require that the base has a title? #level/senior

> [!success]- Answer
> Constrain the constructor to produce instances with that member before using it inside the subclass.
>
> **Learn it** · [[TypeScript Classes and Mixins#Compose a saved job]]

### Q8 · hard · Why keep arguments as a generic tuple? #level/senior

> [!success]- Answer
> It preserves arity and the individual parameter types instead of widening the entire API to arbitrary arguments.
>
> **Learn it** · [[TypeScript Decorators#Wrap a method without losing its receiver]]

### Q9 · hard · What protects the saved flag from untyped JavaScript callers? #level/senior

> [!success]- Answer
> The JavaScript private field syntax enforces access at runtime. TypeScript private alone is a checking restriction.
>
> **Learn it** · [[TypeScript Classes and Mixins#Compose a saved job]]

## Expert

### Q10 · expert · In what order do two stacked method decorators apply? #level/senior

> [!success]- Answer
> The closest decorator transforms the method first. The outer decorator then receives that transformed result.
>
> **Learn it** · [[TypeScript Decorators#Wrap a method without losing its receiver]]

### Q11 · expert · When would you replace stacked mixins with explicit delegates? #level/senior

> [!success]- Answer
> When behavior depends on subtle application order or hidden dependencies. Named collaborators make calls and ownership easier to test.
>
> **Learn it** · [[TypeScript Classes and Mixins#Compose a saved job]]

### Q12 · expert · Can a legacy parameter decorator migrate unchanged to standard decorators? #level/senior

> [!success]- Answer
> No. Standard decorators lack parameter decoration and legacy metadata emit. Reconsider the dependency before changing flags.
>
> **Follow-up** · How would you spot a lost receiver? Call a decorated method that uses an instance field and compare its result with the undecorated implementation.
>
> **Learn it** · [[TypeScript Decorators#Wrap a method without losing its receiver]] · [[TypeScript Classes and Mixins#Compose a saved job]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 8 of 12
> [[TypeScript Interview - Inference Contracts|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Runtime Syntax|Next → Runtime Syntax]]
