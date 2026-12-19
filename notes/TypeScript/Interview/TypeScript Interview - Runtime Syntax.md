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
lessons: ["[[TypeScript Enums and Namespaces]]", "[[TypeScript JSX and Component Props]]"]
questions: 12
---

# TypeScript Interview - Runtime Syntax

> [!abstract] Practice aloud
> A team wants to run its code through a tool that erases types and a separate tool that transforms JSX. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · What does a normal enum provide besides a type?

> [!success]- Answer
> An emitted runtime object with members accessible to JavaScript.
>
> **Learn it** · [[TypeScript Enums and Namespaces#Choose a runtime representation]]

### Q2 · easy · Which file extension enables TypeScript JSX syntax?

> [!success]- Answer
> Use .tsx and select a JSX compiler mode.
>
> **Learn it** · [[TypeScript JSX and Component Props#Separate prop checks from rendering]]

### Q3 · easy · What does a numeric enum reverse map return?

> [!success]- Answer
> The corresponding member name for a numeric value. String enum members lack that automatic reverse map.
>
> **Learn it** · [[TypeScript Enums and Namespaces#Choose a runtime representation]]

## Medium

### Q4 · medium · Why is JobCard resolved differently from a lowercase tag? #level/mid

> [!success]- Answer
> Uppercase selects a value-based component. Lowercase selects an intrinsic element.
>
> **Learn it** · [[TypeScript JSX and Component Props#Separate prop checks from rendering]]

### Q5 · medium · How can a dropdown share one definition with a status union? #level/mid

> [!success]- Answer
> Use a const object for runtime values and derive its value union by indexed access.
>
> **Learn it** · [[TypeScript Enums and Namespaces#Choose a runtime representation]]

### Q6 · medium · Where does a function component get its required props? #level/mid

> [!success]- Answer
> Its parameter type describes the attributes. Missing a required property fails the call check.
>
> **Learn it** · [[TypeScript JSX and Component Props#Separate prop checks from rendering]]

## Hard

### Q7 · hard · Why prefer module exports for a multi-file feature? #level/senior

> [!success]- Answer
> Dependencies become explicit at imports and the code avoids relying on a shared global namespace.
>
> **Learn it** · [[TypeScript Enums and Namespaces#Choose a runtime representation]]

### Q8 · hard · What does preserve mode leave for the next tool? #level/senior

> [!success]- Answer
> It retains JSX for a later transformation step. The downstream tool must supply the actual runtime call.
>
> **Learn it** · [[TypeScript JSX and Component Props#Separate prop checks from rendering]]

### Q9 · hard · Why does an erasure-only build object to a namespace containing functions? #level/senior

> [!success]- Answer
> Removing the namespace syntax would lose the runtime object that holds those functions. Use normal modules or full emit.
>
> **Learn it** · [[TypeScript Enums and Namespaces#Choose a runtime representation]]

## Expert

### Q10 · expert · How can a JSX project check correctly and still fail at startup? #level/senior

> [!success]- Answer
> Declarations can describe helpers even when the emitted runtime import cannot resolve. Run emitted code in its real host.
>
> **Learn it** · [[TypeScript JSX and Component Props#Separate prop checks from rendering]]

### Q11 · expert · What is a version risk of published ambient const enums? #level/senior

> [!success]- Answer
> A consumer may inline a value from one release and run against another with different member values.
>
> **Learn it** · [[TypeScript Enums and Namespaces#Choose a runtime representation]]

### Q12 · expert · Why is an angle-bracket assertion ambiguous in TSX? #level/senior

> [!success]- Answer
> The parser reserves that syntax for markup. Use an as assertion when an assertion is justified.
>
> **Follow-up** · Which runtime dependency can survive correct JSX checking? The emitted factory or automatic runtime must actually exist in the target environment.
>
> **Learn it** · [[TypeScript JSX and Component Props#Separate prop checks from rendering]] · [[TypeScript Enums and Namespaces#Choose a runtime representation]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 9 of 12
> [[TypeScript Interview - Classes and Decorators|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Modules and Packages|Next → Modules and Packages]]
