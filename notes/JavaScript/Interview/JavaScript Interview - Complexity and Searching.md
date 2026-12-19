---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Complexity and Correctness Proofs]]", "[[JavaScript Hashing and Two Sum]]", "[[JavaScript Binary Search and Boundaries]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Complexity and Searching

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · What does Big O tell you?

> [!success]- Answer
> It bounds growth from above for sufficiently large inputs. Theta gives matching upper and lower bounds. State the input size and cost model.
>
> **Learn it** · [[JavaScript Complexity and Correctness Proofs#Design and behavior]]

### Q2 · easy · In two-sum, what value should you look up for each score?

> [!success]- Answer
> For a target t and value x the partner must equal t minus x. Indexing earlier values replaces a nested search.
>
> **Learn it** · [[JavaScript Hashing and Two Sum#Design and behavior]]

### Q3 · easy · Why does lower-bound binary search need ordered input?

> [!success]- Answer
> Discarding half requires a monotone predicate. Sorted values make the test of being at least the threshold switch from false to true at most once.
>
> **Learn it** · [[JavaScript Binary Search and Boundaries#Design and behavior]]

## Medium

### Q4 · medium · Why is zero an unsafe initial maximum for a list of scores? #level/mid

> [!success]- Answer
> When every score is negative, zero beats every real candidate. Use a sentinel index or initialize from a validated first element.
>
> **Learn it** · [[JavaScript Complexity and Correctness Proofs#Why is zero an unsafe initial maximum for a list of scores?]]

### Q5 · medium · For two-sum with target 8 and one 4, why check before inserting? #level/mid

> [!success]- Answer
> A half-target value would otherwise find itself. A second copy is a valid distinct partner.
>
> **Learn it** · [[JavaScript Hashing and Two Sum#For two-sum with target 8 and one 4, why check before inserting?]]

### Q6 · medium · Where should lower-bound search insert a value larger than every element? #level/mid

> [!success]- Answer
> It is the insertion position after the final value and represents an empty eligible suffix.
>
> **Learn it** · [[JavaScript Binary Search and Boundaries#Where should lower-bound search insert a value larger than every element?]]

## Hard

### Q7 · hard · How do you prove a loop correct? #level/senior

> [!success]- Answer
> State what must hold at each iteration, establish it initially, preserve it through a step, and connect the exit condition to the result. Prove progress separately.
>
> **Learn it** · [[JavaScript Complexity and Correctness Proofs#What can break]]

### Q8 · hard · Why can a successful lookup still fail a truthiness check? #level/senior

> [!success]- Answer
> Index zero is falsy. Compare with undefined when indices are the only stored values or check has separately.
>
> **Learn it** · [[JavaScript Hashing and Two Sum#What can break]]

### Q9 · hard · In half-open binary search, why can setting lo to mid stall on one item? #level/senior

> [!success]- Answer
> Assigning lo to mid on the too-small branch can leave lo unchanged. Eliminate mid with mid plus one.
>
> **Learn it** · [[JavaScript Binary Search and Boundaries#What can break]]

## Expert

### Q10 · expert · How can a resize be linear yet append amortized constant? #level/senior

> [!success]- Answer
> With geometric growth, copies across capacities 1, 2, 4 through n sum to less than twice the final capacity. Divide total work across appends. This models dynamic arrays, not a mandated JS growth strategy.
>
> **Learn it** · [[JavaScript Complexity and Correctness Proofs#What can break]]

### Q11 · expert · When would you solve two-sum with sorted values instead of a Map? #level/senior

> [!success]- Answer
> A sorted input allows two inward pointers with constant extra scan space. Sorting first costs additional work and original indices must travel with values if required.
>
> **Learn it** · [[JavaScript Hashing and Two Sum#What can break]]

### Q12 · expert · Why avoid a bitwise midpoint? #level/senior

> [!success]- Answer
> Number bitwise operations coerce to 32-bit integers. Large valid indices can wrap or become negative. Use arithmetic and Math.floor.
>
> **Learn it** · [[JavaScript Binary Search and Boundaries#What can break]]

## Related

[[JavaScript Complexity and Correctness Proofs]] · [[JavaScript Hashing and Two Sum]] · [[JavaScript Binary Search and Boundaries]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 14 of 17
> [[JavaScript Interview - Testing and Design|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Ordering and Selection|Next → Ordering and Selection]]
