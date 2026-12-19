---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Stable Merge Sort]]", "[[JavaScript Heaps and Top K]]", "[[JavaScript Two Pointers and Sliding Windows]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Ordering and Selection

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · What is stability?

> [!success]- Answer
> Equal comparison keys retain their input order. Check the identities of tied records to observe it.
>
> **Learn it** · [[JavaScript Stable Merge Sort#Design and behavior]]

### Q2 · easy · Why a min heap for the largest scores?

> [!success]- Answer
> The smallest retained score is the admission threshold. Inspecting the root immediately tells whether a new candidate can improve the set.
>
> **Learn it** · [[JavaScript Heaps and Top K#Design and behavior]]

### Q3 · easy · How does a window differ from a subsequence?

> [!success]- Answer
> A window is contiguous. A subsequence may skip positions, so a window algorithm cannot explore every subsequence.
>
> **Learn it** · [[JavaScript Two Pointers and Sliding Windows#Design and behavior]]

## Medium

### Q4 · medium · Why use cursors instead of repeated shift? #level/mid

> [!success]- Answer
> A cursor advances without asking the array to move its remaining indexed properties. Repeated front deletions can undermine linear merging.
>
> **Learn it** · [[JavaScript Stable Merge Sort#Why use cursors instead of repeated shift?]]

### Q5 · medium · Is the heap array sorted? #level/mid

> [!success]- Answer
> Only parent-child order is guaranteed. Siblings and other subtrees need not be globally ordered.
>
> **Learn it** · [[JavaScript Heaps and Top K#Is the heap array sorted?]]

### Q6 · medium · Why store frequencies instead of just a Set? #level/mid

> [!success]- Answer
> Removing the left copy of an employer must preserve membership if another copy remains inside.
>
> **Learn it** · [[JavaScript Two Pointers and Sliding Windows#Why store frequencies instead of just a Set?]]

## Hard

### Q7 · hard · When is the native sort preferable? #level/senior

> [!success]- Answer
> For ordinary in-memory work use a consistent comparator and native stable sort or toSorted. The standard does not prescribe a particular sorting algorithm or complexity.
>
> **Learn it** · [[JavaScript Stable Merge Sort#What can break]]

### Q8 · hard · Why descend toward the smaller child? #level/senior

> [!success]- Answer
> Moving the larger child up can leave a smaller sibling below it, violating the minimum invariant.
>
> **Learn it** · [[JavaScript Heaps and Top K#What can break]]

### Q9 · hard · Why can a shrinking-window loop nested inside a scan still be linear? #level/senior

> [!success]- Answer
> The left cursor never retreats. Charge each removal to the unique index that leaves. Across the entire run there are at most n removals.
>
> **Learn it** · [[JavaScript Two Pointers and Sliding Windows#What can break]]

## Expert

### Q10 · expert · How does quicksort differ in the worst case? #level/senior

> [!success]- Answer
> A repeatedly extreme pivot gives partitions of sizes zero and n−1, producing quadratic work. Balanced merge sort keeps its split independent of input order.
>
> **Learn it** · [[JavaScript Stable Merge Sort#What can break]]

### Q11 · expert · When is a heap unnecessary? #level/senior

> [!success]- Answer
> For k equal to one a running maximum suffices. When k approaches n and ordered output is required, a full sort can be simpler with similar asymptotic work.
>
> **Learn it** · [[JavaScript Heaps and Top K#What can break]]

### Q12 · expert · When does the two-pointer proof fail? #level/senior

> [!success]- Answer
> Discarding a start requires a monotone reason it can never help again. A future negative value can repair an excessive sum, so that rule needs a different algorithm.
>
> **Learn it** · [[JavaScript Two Pointers and Sliding Windows#What can break]]

## Related

[[JavaScript Stable Merge Sort]] · [[JavaScript Heaps and Top K]] · [[JavaScript Two Pointers and Sliding Windows]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 15 of 17
> [[JavaScript Interview - Complexity and Searching|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Data Structures and Traversal|Next → Data Structures and Traversal]]
