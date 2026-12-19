---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Binary Data and Typed Arrays]]", "[[JavaScript Workers and Shared Memory]]", "[[JavaScript Measuring Performance]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Performance and Workers

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · How does a typed array view relate to its ArrayBuffer?

> [!success]- Answer
> A view interprets bytes owned by a buffer. Different views can expose the same storage.
>
> **Learn it** · [[JavaScript Binary Data and Typed Arrays#Design and behavior]]

### Q2 · easy · When is a worker useful?

> [!success]- Answer
> A worker can run CPU-heavy JavaScript independently. Routine asynchronous I/O already yields while waiting.
>
> **Learn it** · [[JavaScript Workers and Shared Memory#Design and behavior]]

### Q3 · easy · Why use a monotonic timer?

> [!success]- Answer
> Elapsed measurements need a clock unaffected by wall-clock corrections. performance.now provides that basis.
>
> **Learn it** · [[JavaScript Measuring Performance#Design and behavior]]

## Medium

### Q4 · medium · When should a parser choose DataView? #level/mid

> [!success]- Answer
> Use it for a specified byte order, mixed numeric fields or an offset that is misaligned for a typed array.
>
> **Learn it** · [[JavaScript Binary Data and Typed Arrays#When should a parser choose DataView?]]

### Q5 · medium · What happens to the sender’s ArrayBuffer after a worker transfer? #level/mid

> [!success]- Answer
> The receiving side owns the transferred storage. The original ArrayBuffer is detached and its old views cannot keep using the bytes.
>
> **Learn it** · [[JavaScript Workers and Shared Memory#What happens to the sender’s ArrayBuffer after a worker transfer?]]

### Q6 · medium · What belongs in an index benchmark? #level/mid

> [!success]- Answer
> Account for construction, lookup distribution, updates and storage. Confirm that duplicate-key and missing-key behavior agrees first.
>
> **Learn it** · [[JavaScript Measuring Performance#What belongs in an index benchmark?]]

## Hard

### Q7 · hard · Why might a packet parser read the previous record? #level/senior

> [!success]- Answer
> A subarray can start beyond byte zero. Constructing DataView from its buffer alone discards that offset and length.
>
> **Learn it** · [[JavaScript Binary Data and Typed Arrays#What can break]]

### Q8 · hard · Why can two increments lose a count? #level/senior

> [!success]- Answer
> Both workers can read the same old value and write the same successor. Atomics.add performs an indivisible read-modify-write.
>
> **Learn it** · [[JavaScript Workers and Shared Memory#What can break]]

### Q9 · hard · Why report more than a mean? #level/senior

> [!success]- Answer
> A mean can hide tail latency and outliers. Compare repeated runs and percentiles under equivalent load and inspect allocation pressure.
>
> **Learn it** · [[JavaScript Measuring Performance#What can break]]

## Expert

### Q10 · expert · How can a ten-byte subarray retain an entire import buffer? #level/senior

> [!success]- Answer
> A subarray keeps its backing buffer reachable. Copy the needed range with slice when independent lifetime matters.
>
> **Learn it** · [[JavaScript Binary Data and Typed Arrays#What can break]]

### Q11 · expert · Does one atomic counter make a queue correct? #level/senior

> [!success]- Answer
> A queue must also coordinate slot ownership and publication order. Avoid blocking the browser main thread and prefer messages unless measurements justify a shared protocol.
>
> **Learn it** · [[JavaScript Workers and Shared Memory#What can break]]

### Q12 · expert · Can converting find to Map change correctness? #level/senior

> [!success]- Answer
> find returns the first match. Repeated set calls keep the last value. Establish a duplicate policy before accepting the optimization.
>
> **Learn it** · [[JavaScript Measuring Performance#What can break]]

## Related

[[JavaScript Binary Data and Typed Arrays]] · [[JavaScript Workers and Shared Memory]] · [[JavaScript Measuring Performance]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 12 of 17
> [[JavaScript Interview - Concurrency Control|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Testing and Design|Next → Testing and Design]]
