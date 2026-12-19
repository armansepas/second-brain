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
lessons: ["[[TypeScript satisfies and as const]]", "[[TypeScript Type Tests]]"]
questions: 12
---

# TypeScript Interview - Inference Contracts

> [!abstract] Practice aloud
> A status configuration must list every badge and preserve its literal labels. Explain each answer, then name one change that would invalidate it.

> [!ai] Verified on 2026-12-16
> Ran the linked lesson fixtures with TypeScript 7.0.2 and Node 24.22.3. Use the linked section to reproduce the behavior.

## Easy

### Q1 · easy · What does as const preserve for a badge label?

> [!success]- Answer
> It prevents widening to string and marks literal properties readonly.
>
> **Learn it** · [[TypeScript satisfies and as const#Check completeness without losing details]]

### Q2 · easy · What does a positive type test protect?

> [!success]- Answer
> It shows a supported use still compiles and can check the precision of a returned value.
>
> **Learn it** · [[TypeScript Type Tests#Test both sides of the contract]]

### Q3 · easy · What does satisfies Record check on the fresh badge object?

> [!success]- Answer
> The required keys and the compatibility of their values are checked at the definition.
>
> **Learn it** · [[TypeScript satisfies and as const#Check completeness without losing details]]

## Medium

### Q4 · medium · Why include an invalid call in a test suite? #level/mid

> [!success]- Answer
> A widened API can keep all valid uses working while accepting invalid inputs.
>
> **Learn it** · [[TypeScript Type Tests#Test both sides of the contract]]

### Q5 · medium · Why can a broad annotation lose the exact label? #level/mid

> [!success]- Answer
> The annotated property reads as string. A const literal checked with satisfies can retain Apply.
>
> **Learn it** · [[TypeScript satisfies and as const#Check completeness without losing details]]

### Q6 · medium · What should happen if the forbidden call starts compiling? #level/mid

> [!success]- Answer
> The ts-expect-error directive becomes unused and fails the check.
>
> **Learn it** · [[TypeScript Type Tests#Test both sides of the contract]]

## Hard

### Q7 · hard · Does a const assertion freeze a JavaScript object? #level/senior

> [!success]- Answer
> No. It changes checking and inference. Runtime mutation through another alias remains possible.
>
> **Learn it** · [[TypeScript satisfies and as const#Check completeness without losing details]]

### Q8 · hard · What does ts-ignore miss in this situation? #level/senior

> [!success]- Answer
> It can remain silent after the expected error disappears. The regression is then invisible.
>
> **Learn it** · [[TypeScript Type Tests#Test both sides of the contract]]

### Q9 · hard · Does satisfies always leave inference completely untouched? #level/senior

> [!success]- Answer
> The expression still receives contextual typing. Test the public result when exact inference matters.
>
> **Learn it** · [[TypeScript satisfies and as const#Check completeness without losing details]]

## Expert

### Q10 · expert · How can an unrelated typo make a negative test pass incorrectly? #level/senior

> [!success]- Answer
> The directive accepts an error on that line regardless of cause. Isolate the invalid expression and inspect the diagnostic.
>
> **Learn it** · [[TypeScript Type Tests#Test both sides of the contract]]

### Q11 · expert · Why can an existing object with extra keys satisfy a Record? #level/senior

> [!success]- Answer
> Structural compatibility permits additional data. Fresh literals receive a separate excess-property check.
>
> **Learn it** · [[TypeScript satisfies and as const#Check completeness without losing details]]

### Q12 · expert · Why avoid executing negative type tests in the application? #level/senior

> [!success]- Answer
> Suppressing a diagnostic does not remove the invalid call from emitted JavaScript. Use a separate no-emit suite or an unreachable test branch.
>
> **Follow-up** · Which change should make a negative test fail? Widening the public input until the forbidden case is legal must leave an unused error directive.
>
> **Learn it** · [[TypeScript Type Tests#Test both sides of the contract]] · [[TypeScript satisfies and as const#Check completeness without losing details]]

## Related

[[_TypeScript Interview|All TypeScript interviews]] · [[_TypeScript|Study path]]

> [!lesson-nav] TypeScript Interview · 7 of 12
> [[TypeScript Interview - Type Level Algorithms|← Previous]] · [[_TypeScript Interview|Interview map]] · [[TypeScript Interview - Classes and Decorators|Next → Classes and Decorators]]
