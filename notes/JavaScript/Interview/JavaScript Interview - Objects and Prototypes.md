---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Prototypes and Classes]]", "[[JavaScript Property Descriptors and Symbols]]", "[[JavaScript Proxy and Reflect]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Objects and Prototypes

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · Where do ordinary class methods live?

> [!success]- Answer
> Instance methods are shared through the prototype. Public instance fields are created on each instance.
>
> **Learn it** · [[JavaScript Prototypes and Classes#Review exercise]]

### Q2 · easy · Are symbols private?

> [!success]- Answer
> A symbol avoids ordinary name collisions. Reflect.ownKeys can still reveal it.
>
> **Learn it** · [[JavaScript Property Descriptors and Symbols#Design and behavior]]

### Q3 · easy · Is a proxy with an empty handler identical to its target?

> [!success]- Answer
> Most operations forward to the target. The proxy still has a distinct identity.
>
> **Learn it** · [[JavaScript Proxy and Reflect#Design and behavior]]

## Medium

### Q4 · medium · Why does a fake instance pass instanceof? #level/mid

> [!success]- Answer
> The default check looks for the constructor’s prototype in the chain. Object.create can establish that chain without initialization.
>
> **Learn it** · [[JavaScript Prototypes and Classes#Why does a fake instance pass instanceof?]]

### Q5 · medium · Why can object spread preserve a symbol key that JSON drops? #level/mid

> [!success]- Answer
> Object spread copies own enumerable symbols and strings. Ordinary JSON serialization ignores symbol keys.
>
> **Learn it** · [[JavaScript Property Descriptors and Symbols#Why can object spread preserve a symbol key that JSON drops?]]

### Q6 · medium · Why pass the receiver to Reflect.get? #level/mid

> [!success]- Answer
> The receiver becomes this for an accessor. Passing it through preserves nested interception.
>
> **Learn it** · [[JavaScript Proxy and Reflect#Why pass the receiver to Reflect.get?]]

## Hard

### Q7 · hard · Can calling a private method on a lookalike work? #level/senior

> [!success]- Answer
> Reading a private field requires that class’s brand. A matching public property or prototype alone fails with TypeError.
>
> **Learn it** · [[JavaScript Prototypes and Classes#What can break]]

### Q8 · hard · How can spreading an object execute code? #level/senior

> [!success]- Answer
> Spread reads enumerable properties, so getters run. The result stores the returned values instead of preserving accessors.
>
> **Learn it** · [[JavaScript Property Descriptors and Symbols#What can break]]

### Q9 · hard · Can a trap lie about every field? #level/senior

> [!success]- Answer
> Proxy invariants protect the target. Returning a different value for a fixed non-writable, non-configurable own data property throws TypeError.
>
> **Learn it** · [[JavaScript Proxy and Reflect#What can break]]

## Expert

### Q10 · expert · Can an inherited method read a subclass field with the same private spelling? #level/senior

> [!success]- Answer
> Private names are scoped to the declaring class. A base method reads the base field even when a subclass declares its own identically spelled field.
>
> **Learn it** · [[JavaScript Prototypes and Classes#What can break]]

### Q11 · expert · Can a frozen object still change behavior? #level/senior

> [!success]- Answer
> Freezing fixes own property descriptors. An accessor may still update closed-over state and referenced nested objects can remain mutable.
>
> **Learn it** · [[JavaScript Property Descriptors and Symbols#What can break]]

### Q12 · expert · Why can a proxy break a private getter? #level/senior

> [!success]- Answer
> Private fields belong to the branded target. A getter running with the proxy as receiver can fail the private check. Explicit adapters can preserve the intended receiver.
>
> **Learn it** · [[JavaScript Proxy and Reflect#What can break]]

## Related

[[JavaScript Prototypes and Classes]] · [[JavaScript Property Descriptors and Symbols]] · [[JavaScript Proxy and Reflect]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 4 of 17
> [[JavaScript Interview - Functions and Closures|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Array Methods|Next → Array Methods]]
