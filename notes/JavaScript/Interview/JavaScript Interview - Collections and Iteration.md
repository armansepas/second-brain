---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Collections and Immutability]]", "[[JavaScript Iterators and Generators]]", "[[JavaScript Memory and Resource Lifetimes]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Collections and Iteration

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · Why do two equal-looking objects survive a Set?

> [!success]- Answer
> Objects compare by identity. Different allocations remain distinct even when all fields match.
>
> **Learn it** · [[JavaScript Collections and Immutability#Review exercise]]

### Q2 · easy · What distinguishes an iterable from an iterator?

> [!success]- Answer
> An iterable supplies an iterator through its protocol method. An iterator exposes next and returns value/done records.
>
> **Learn it** · [[JavaScript Iterators and Generators#Review exercise]]

### Q3 · easy · Can a cycle be collected?

> [!success]- Answer
> Reachability matters. A cycle with no path from a live root can be reclaimed.
>
> **Learn it** · [[JavaScript Memory and Resource Lifetimes#Design and behavior]]

## Medium

### Q4 · medium · How does overwriting affect Map order? #level/mid

> [!success]- Answer
> Setting an existing key replaces the value in its original position. Delete then reinsert to move it to the end.
>
> **Learn it** · [[JavaScript Collections and Immutability#How does overwriting affect Map order?]]

### Q5 · medium · Why can a second traversal be empty? #level/mid

> [!success]- Answer
> A generator object is a one-shot cursor. Call the generator function again to start an independent traversal.
>
> **Learn it** · [[JavaScript Iterators and Generators#Why can a second traversal be empty?]]

### Q6 · medium · Why can’t you count WeakMap entries? #level/mid

> [!success]- Answer
> Enumeration would expose garbage collection timing. Use a normal Map with explicit eviction when counts matter.
>
> **Learn it** · [[JavaScript Memory and Resource Lifetimes#Why can’t you count WeakMap entries?]]

## Hard

### Q7 · hard · What two cases can Map.get(key) returning undefined represent? #level/senior

> [!success]- Answer
> A missing key and an explicitly stored undefined both read as undefined. Use has when presence matters.
>
> **Learn it** · [[JavaScript Collections and Immutability#What can break]]

### Q8 · hard · Does a synchronous take helper apply to async pages? #level/senior

> [!success]- Answer
> Synchronous Iterator helpers consume synchronous iterators. Count results and break in a for-await loop for an async generator.
>
> **Learn it** · [[JavaScript Iterators and Generators#What can break]]

### Q9 · hard · Will weak metadata fix a leaking listener? #level/senior

> [!success]- Answer
> A separate strong path through the listener can keep the key alive. Remove the registration and release the cleanup handle.
>
> **Learn it** · [[JavaScript Memory and Resource Lifetimes#What can break]]

## Expert

### Q10 · expert · Does JavaScript guarantee constant-time Map lookup? #level/senior

> [!success]- Answer
> The specification requires sublinear access on average. Expected constant-time hashing is a useful analysis assumption, not a portable worst-case guarantee.
>
> **Learn it** · [[JavaScript Collections and Immutability#What can break]]

### Q11 · expert · Can stopping the consumer interrupt a fetch already being awaited? #level/senior

> [!success]- Answer
> An async generator’s return request can wait behind an outstanding next. Pass a cancellation signal into the underlying request to interrupt that work.
>
> **Learn it** · [[JavaScript Iterators and Generators#What can break]]

### Q12 · expert · Why avoid relying on finalizers for shutdown? #level/senior

> [!success]- Answer
> Finalization may be delayed or never occur. Release deterministic resources in finally, using or an explicit close operation.
>
> **Learn it** · [[JavaScript Memory and Resource Lifetimes#What can break]]

## Related

[[JavaScript Collections and Immutability]] · [[JavaScript Iterators and Generators]] · [[JavaScript Memory and Resource Lifetimes]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 6 of 17
> [[JavaScript Interview - Array Methods|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Text and Localization|Next → Text and Localization]]
