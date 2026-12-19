---
type: interview
status: draft
sources: ["[[src 2026-11-30 python docs]]", "[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python, interview]
topics: ["[[_Python]]"]
lessons: ["[[Python Iterators and Generators]]", "[[Python Sorting and Ranking]]", "[[Python Queues and Dependency Graphs]]", "[[Python Heaps and Binary Search]]"]
questions: 12
---

# Python Interview - Iteration and Algorithms

> [!abstract] Iteration and Algorithms in the Job Board. Start with [[Python Iterators and Generators]]. Answer aloud, then check the explanation.

> [!ai] Verification
> The questions use the linked lessons’ examples and recorded versions. The design prompts are hypothetical.


## Easy

### Q1 · easy · How does a generator pause between results?

> [!success]- Answer
> **Short answer** — It yields a value.
>
> **Why** — Execution resumes when the consumer requests another.
>
> **Learn it** — [[Python Iterators and Generators#How it works]]

### Q2 · easy · What does stability preserve?

> [!success]- Answer
> **Short answer** — The input order of equal keys.
>
> **Why** — Ties inherit the previous sequence.
>
> **Learn it** — [[Python Sorting and Ranking#The pattern]]

### Q3 · easy · What makes a task ready?

> [!success]- Answer
> **Short answer** — All its predecessors have completed.
>
> **Why** — Tasks without prerequisites start eligible.
>
> **Learn it** — [[Python Queues and Dependency Graphs#The pattern]]

## Medium

### Q4 · medium · What does the difference between right and left insertion indices count? #level/mid

> [!success]- Answer
> **Short answer** — Equal elements.
>
> **Why** — The two boundaries enclose the full tie interval.
>
> **Learn it** — [[Python Heaps and Binary Search#Run it]]

### Q5 · medium · How do you order by descending score then ascending ID? #level/mid

> [!success]- Answer
> **Short answer** — Negate the numeric score only.
>
> **Why** — Tuple comparison then uses ascending ID for ties.
>
> **Learn it** — [[Python Sorting and Ranking#Run it]]

### Q6 · medium · A count succeeds and an export produces no records. Why? #level/mid

> [!success]- Answer
> **Short answer** — The count consumed a one-shot iterator.
>
> **Why** — Count while writing or deliberately materialize a bounded input.
>
> **Learn it** — [[Python Iterators and Generators#Diagnose it in the Job Board]]

## Hard

### Q7 · hard · What should happen when fetching depends on its own report? #level/senior

> [!success]- Answer
> **Short answer** — Detect a cycle before running tasks.
>
> **Why** — No valid order satisfies that chain.
>
> **Learn it** — [[Python Queues and Dependency Graphs#Change one thing]]

### Q8 · hard · How can a stream retain only its best k items? #level/senior

> [!success]- Answer
> **Short answer** — Keep a bounded min-heap.
>
> **Why** — The smallest retained value is the threshold for replacing a winner.
>
> **Learn it** — [[Python Heaps and Binary Search#Where it breaks]]

### Q9 · hard · Can stable sorting alone guarantee identical pages on repeated queries? #level/senior

> [!success]- Answer
> **Short answer** — No.
>
> **Why** — Equal scores retain any instability in incoming ordering.
>
> **Learn it** — [[Python Sorting and Ranking#Where it breaks]]

## Expert

### Q10 · expert · Why is repeatedly inserting into a sorted list expensive despite binary search? #level/senior

> [!success]- Answer
> **Short answer** — The insertion position is cheap to find.
>
> **Why** — Moving the suffix can still take linear work.
>
> **Learn it** — [[Python Heaps and Binary Search#Where it breaks]]

### Q11 · expert · Why is acknowledging a scheduled task immediately unsafe? #level/senior

> [!success]- Answer
> **Short answer** — The output may still be incomplete.
>
> **Why** — Downstream jobs can become eligible too early.
>
> **Learn it** — [[Python Queues and Dependency Graphs#Where it breaks]]

### Q12 · expert · How can an absent score yield a valid position in the middle? #level/senior

> [!success]- Answer
> **Short answer** — Bisect returns a boundary.
>
> **Why** — Test equality after checking the returned index is in bounds.
>
> **Learn it** — [[Python Heaps and Binary Search#Change one thing]]

## Related

[[_Python Interview]] · [[_Python]]

> [!lesson-nav] Python Interview · 5 of 10
> [[Python Interview - Text Money and Time|← Previous]] · [[_Python Interview|Interview map]] · [[Python Interview - Files and Failures|Next → Files and Failures]]
