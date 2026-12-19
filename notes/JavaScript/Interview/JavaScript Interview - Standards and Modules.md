---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Overview]]", "[[JavaScript What Is New]]", "[[JavaScript Modules]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Standards and Modules

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · Who supplies fetch?

> [!success]- Answer
> ECMAScript defines promises. The browser or Node supplies the network operation that returns one.
>
> **Learn it** · [[JavaScript Overview#Review exercise]]

### Q2 · easy · Does the year identify browser support?

> [!success]- Answer
> An edition tells you which features are standardized together. The engines that execute the application decide availability.
>
> **Learn it** · [[JavaScript What Is New#Design and behavior]]

### Q3 · easy · What does dynamic import resolve to?

> [!success]- Answer
> It resolves to the module namespace. A default export is available through its default property.
>
> **Learn it** · [[JavaScript Modules#Review exercise]]

## Medium

### Q4 · medium · Can a finished proposal be unavailable? #level/mid

> [!success]- Answer
> Stage 4 records standardization progress. A runtime may still lack an implementation.
>
> **Learn it** · [[JavaScript Overview#Can a finished proposal be unavailable?]]

### Q5 · medium · Why check the Node patch version too? #level/mid

> [!success]- Answer
> Release notes can change the deployment decision independently of syntax support. Record the exact runtime used in CI.
>
> **Learn it** · [[JavaScript What Is New#Why check the Node patch version too?]]

### Q6 · medium · Do two imports run initialization twice? #level/mid

> [!success]- Answer
> Repeated imports of the same resolved ESM URL in one loader normally reuse the module and its state.
>
> **Learn it** · [[JavaScript Modules#Do two imports run initialization twice?]]

## Hard

### Q7 · hard · Why can a feature check fail before it executes? #level/senior

> [!success]- Answer
> An older parser rejects unfamiliar syntax while loading the file. Deliver compatible syntax or isolate that module.
>
> **Learn it** · [[JavaScript Overview#What can break]]

### Q8 · hard · Why can an ES2026 feature fail in a newer runtime? #level/senior

> [!success]- Answer
> Implementations ship features on separate schedules. Math.sumPrecise is absent in the tested Node build even though other ES2026 features work.
>
> **Learn it** · [[JavaScript What Is New#What can break]]

### Q9 · hard · Why avoid adding timestamps to every import? #level/senior

> [!success]- Answer
> Node treats different query strings or fragments as distinct URLs. Unique identities can duplicate state and keep module records alive.
>
> **Learn it** · [[JavaScript Modules#What can break]]

## Expert

### Q10 · expert · Does copying an array before sorting protect nested records from an impure comparator? #level/senior

> [!success]- Answer
> Sorting a copy protects the array order, but it still shares objects. A comparator that edits a job can affect both views.
>
> **Learn it** · [[JavaScript Overview#What can break]]

### Q11 · expert · Can you substitute reduce for precise summation? #level/senior

> [!success]- Answer
> Ordinary left-to-right addition can lose low-order values through rounding. A fallback needs a numerical accuracy contract and cancellation tests such as a large positive value, one, then its negative.
>
> **Learn it** · [[JavaScript What Is New#What can break]]

### Q12 · expert · When does a circular import fail? #level/senior

> [!success]- Answer
> A cycle can link successfully. Reading a live lexical binding before its module initializes it throws ReferenceError. Defer the read or extract the shared dependency.
>
> **Learn it** · [[JavaScript Modules#What can break]]

## Related

[[JavaScript Overview]] · [[JavaScript What Is New]] · [[JavaScript Modules]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 1 of 17
> [[_JavaScript Interview|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Values and Coercion|Next → Values and Coercion]]
