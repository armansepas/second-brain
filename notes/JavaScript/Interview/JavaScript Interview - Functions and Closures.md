---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Scope and Closures]]", "[[JavaScript this Keyword]]", "[[JavaScript Function Composition and Memoization]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Functions and Closures

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · What does a closure preserve?

> [!success]- Answer
> A closure keeps access to surrounding bindings after the outer call returns. Later reads see their current values.
>
> **Learn it** · [[JavaScript Scope and Closures#Review exercise]]

### Q2 · easy · What determines this in a normal method call?

> [!success]- Answer
> The call expression supplies the receiver. Extracting the function loses that relationship.
>
> **Learn it** · [[JavaScript this Keyword#Review exercise]]

### Q3 · easy · What makes filter higher-order?

> [!success]- Answer
> It takes a predicate as an argument. A predicate factory can capture configuration once and return the callback.
>
> **Learn it** · [[JavaScript Function Composition and Memoization#Design and behavior]]

## Medium

### Q4 · medium · Why return a function from mount? #level/mid

> [!success]- Answer
> The caller can release one subscription without exposing the callback or keeping a global registry.
>
> **Learn it** · [[JavaScript Scope and Closures#Why return a function from mount?]]

### Q5 · medium · Can call redirect a bound callback? #level/mid

> [!success]- Answer
> Calling a bound method with call uses the original bound receiver. Bound arguments precede new arguments.
>
> **Learn it** · [[JavaScript this Keyword#Can call redirect a bound callback?]]

### Q6 · medium · What is the difference between composition and currying? #level/mid

> [!success]- Answer
> Composition connects outputs to inputs. Currying lets you supply one parameter now and another later.
>
> **Learn it** · [[JavaScript Function Composition and Memoization#What is the difference between composition and currying?]]

## Hard

### Q7 · hard · Why does an identical inline arrow fail to unsubscribe? #level/senior

> [!success]- Answer
> Each evaluation creates a distinct function. Removal matches event type, callback identity and capture setting.
>
> **Learn it** · [[JavaScript Scope and Closures#What can break]]

### Q8 · hard · Why can binding during cleanup leak listeners? #level/senior

> [!success]- Answer
> Each bind creates a new wrapper. Passing another wrapper to removeEventListener leaves the original registration active.
>
> **Learn it** · [[JavaScript this Keyword#What can break]]

### Q9 · hard · How can a cache serve stale jobs? #level/senior

> [!success]- Answer
> The list revision, locale or permissions may influence results. Include relevant scope in the key and bound retention.
>
> **Learn it** · [[JavaScript Function Composition and Memoization#What can break]]

## Expert

### Q10 · expert · How could a closed tab stay reachable? #level/senior

> [!success]- Answer
> A live event target can retain a listener that captures the tab. Remove the listener and inspect other references before blaming garbage collection.
>
> **Learn it** · [[JavaScript Scope and Closures#What can break]]

### Q11 · expert · Does new respect a bound receiver? #level/senior

> [!success]- Answer
> When the target is constructible, construction supplies the new instance as receiver. Bound arguments still apply and binding cannot make an arrow constructible.
>
> **Learn it** · [[JavaScript this Keyword#What can break]]

### Q12 · expert · Can a copied result still corrupt a cache? #level/senior

> [!success]- Answer
> A shallow copy protects the container. Nested objects remain shared. Cache immutable data or copy the mutable paths at the boundary.
>
> **Learn it** · [[JavaScript Function Composition and Memoization#What can break]]

## Related

[[JavaScript Scope and Closures]] · [[JavaScript this Keyword]] · [[JavaScript Function Composition and Memoization]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 3 of 17
> [[JavaScript Interview - Values and Coercion|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Objects and Prototypes|Next → Objects and Prototypes]]
