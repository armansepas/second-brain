---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Designing Testable Modules]]", "[[JavaScript Zod and Runtime Validation]]", "[[JavaScript Vitest and Native Testing]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Testing and Design

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · What makes a ranking function pure?

> [!success]- Answer
> Its result depends only on its inputs and it has no externally observable side effects.
>
> **Learn it** · [[JavaScript Designing Testable Modules#Design and behavior]]

### Q2 · easy · Why validate after response.json?

> [!success]- Answer
> A parsed JSON value can have any JSON shape. A schema checks application-level constraints.
>
> **Learn it** · [[JavaScript Zod and Runtime Validation#Design and behavior]]

### Q3 · easy · What should a trailing debounce test assert for two quick keystrokes?

> [!success]- Answer
> Nothing is published before the quiet period. Exactly the final query is published at the deadline.
>
> **Learn it** · [[JavaScript Vitest and Native Testing#Design and behavior]]

## Medium

### Q4 · medium · Where should a clock enter a scoring rule? #level/mid

> [!success]- Answer
> Pass a fixed timestamp into the calculation. Let the caller obtain the real time once per ranking operation.
>
> **Learn it** · [[JavaScript Designing Testable Modules#Where should a clock enter a scoring rule?]]

### Q5 · medium · When is safeParse helpful? #level/mid

> [!success]- Answer
> It returns a discriminated result. Inspect success before accessing data or the structured error.
>
> **Learn it** · [[JavaScript Zod and Runtime Validation#When is safeParse helpful?]]

### Q6 · medium · Why test a 100 ms debounce at 99 ms as well as 100 ms? #level/mid

> [!success]- Answer
> A test that checks only eventual output can pass even if the implementation fires too soon.
>
> **Learn it** · [[JavaScript Vitest and Native Testing#Why test a 100 ms debounce at 99 ms as well as 100 ms?]]

## Hard

### Q7 · hard · Why require a tie-breaker when sort is stable? #level/senior

> [!success]- Answer
> Stability preserves incoming order among equals. Different page arrival orders can still move tied jobs. A unique secondary key makes ordering reproducible.
>
> **Learn it** · [[JavaScript Designing Testable Modules#What can break]]

### Q8 · hard · Should one invalid row discard a page? #level/senior

> [!success]- Answer
> Whole-array validation makes the page atomic. Per-row validation allows partial display but requires reporting omissions and considering pagination consistency.
>
> **Learn it** · [[JavaScript Zod and Runtime Validation#What can break]]

### Q9 · hard · What do fake timers fail to simulate? #level/senior

> [!success]- Answer
> Advancing a simulated clock does not exercise real network scheduling, browser rendering or CPU contention. Keep focused integration tests.
>
> **Learn it** · [[JavaScript Vitest and Native Testing#What can break]]

## Expert

### Q10 · expert · When is a new abstraction justified? #level/senior

> [!success]- Answer
> A boundary earns its cost when a real dependency varies or an invariant needs one owner. A wrapper that forwards everything can hide useful behavior without isolating change.
>
> **Learn it** · [[JavaScript Designing Testable Modules#What can break]]

### Q11 · expert · Why use Zod’s parsed output instead of the original object? #level/senior

> [!success]- Answer
> Transforms, defaults and unknown-key handling may change values. Passing the original onward bypasses the schema’s output contract.
>
> **Learn it** · [[JavaScript Zod and Runtime Validation#What can break]]

### Q12 · expert · Why restore timers after failures too? #level/senior

> [!success]- Answer
> Fake clocks and spies affect other tests in the same environment. An afterEach hook restores shared state even when an assertion fails.
>
> **Learn it** · [[JavaScript Vitest and Native Testing#What can break]]

## Related

[[JavaScript Designing Testable Modules]] · [[JavaScript Zod and Runtime Validation]] · [[JavaScript Vitest and Native Testing]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 13 of 17
> [[JavaScript Interview - Performance and Workers|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Complexity and Searching|Next → Complexity and Searching]]
