---
type: interview
status: draft
sources: ["[[src 2026-12-15 javascript language and runtimes]]", "[[src 2026-12-15 javascript algorithms]]", "[[src 2026-12-15 javascript libraries]]"]
created: 2026-12-15
updated: 2026-12-15
verified:
review_after: 2027-06-15
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
topics: ["[[JavaScript Array Method Selection]]", "[[JavaScript Implementing Map Filter and Find]]", "[[JavaScript Implementing Array Methods]]"]
levels: [junior, mid, senior]
aliases: []
tags: [javascript, enriched, interview]
---

# JavaScript Interview - Array Methods

> [!abstract] Practice aloud
> Give a direct answer, explain the behavior and offer one test that would expose a mistake. Open the answer only after committing to a prediction.

> [!ai] Verified on 2026-12-15
> The linked lesson exercises ran on Node 26.15.0 and passed strict JavaScript checks with TypeScript 7.0.2. Browser compatibility is documented separately in [[JavaScript What Is New]].

## Easy

### Q1 · easy · Which method answers whether any job is open?

> [!success]- Answer
> some stops at the first truthy predicate. Use find to retrieve the actual row.
>
> **Learn it** · [[JavaScript Array Method Selection#Design and behavior]]

### Q2 · easy · Where should a mapped value be written?

> [!success]- Answer
> Write at the same source index. Appending each result would compact the input when holes exist.
>
> **Learn it** · [[JavaScript Implementing Map Filter and Find#Design and behavior]]

### Q3 · easy · What does the accumulator hold in reduce?

> [!success]- Answer
> It carries the previous result into the next callback. With no seed the first present element initializes it.
>
> **Learn it** · [[JavaScript Implementing Array Methods#Design and behavior]]

## Medium

### Q4 · medium · What does every return on an empty array, and why? #level/mid

> [!success]- Answer
> It returns `true` because no element violates the condition. Require positive length separately when at least one match must exist.
>
> **Learn it** · [[JavaScript Array Method Selection#What does every return on an empty array, and why?]]

### Q5 · medium · What separates find from a full filter pass? #level/mid

> [!success]- Answer
> find stops at the first match and returns that value. filter finishes the traversal and builds a collection of all matches.
>
> **Learn it** · [[JavaScript Implementing Map Filter and Find#What separates find from a full filter pass?]]

### Q6 · medium · Does mapping a sparse array fill its holes? #level/mid

> [!success]- Answer
> map skips absent positions and preserves holes. filter packs matches. find visits missing positions as undefined on an ordinary array.
>
> **Learn it** · [[JavaScript Implementing Array Methods#Does mapping a sparse array fill its holes?]]

## Hard

### Q7 · hard · Why does an async filter keep closed jobs? #level/senior

> [!success]- Answer
> A promise is truthy. filter checks the immediate result. Await the flags first and filter by index, bounding concurrency for large inputs.
>
> **Learn it** · [[JavaScript Array Method Selection#What can break]]

### Q8 · hard · Why can a missing position matter to a predicate? #level/senior

> [!success]- Answer
> find reads every position until a match. An absent property can produce undefined and satisfy the predicate. Check findIndex if the matching index matters.
>
> **Learn it** · [[JavaScript Implementing Map Filter and Find#What can break]]

### Q9 · hard · Why distinguish reduce(fn) from reduce(fn, undefined)? #level/senior

> [!success]- Answer
> An explicitly supplied undefined is still a seed in native reduce. Omitting the argument follows a different initialization rule.
>
> **Learn it** · [[JavaScript Implementing Array Methods#What can break]]

## Expert

### Q10 · expert · Predict ["10","10","10"].map(parseInt). Why does it produce 10, NaN and 2? #level/senior

> [!success]- Answer
> map passes the index as the second argument. parseInt interprets it as the radix. Wrap it in a one-argument callback with an explicit base.
>
> **Learn it** · [[JavaScript Array Method Selection#What can break]]

### Q11 · expert · Can you fuse map followed by filter without changing observable behavior? #level/senior

> [!success]- Answer
> Fusion interleaves callbacks that originally ran in separate passes. Side effects, index expectations and inspection of the intermediate array can change the result. Establish purity and the callback contract first.
>
> **Learn it** · [[JavaScript Implementing Map Filter and Find#What can break]]

### Q12 · expert · How does spreading the accumulator affect complexity? #level/senior

> [!success]- Answer
> Copying a growing prefix on every step copies a triangular number of elements. A locally owned output with amortized appends avoids quadratic copying.
>
> **Learn it** · [[JavaScript Implementing Array Methods#What can break]]

## Related

[[JavaScript Array Method Selection]] · [[JavaScript Implementing Map Filter and Find]] · [[JavaScript Implementing Array Methods]] · [[_JavaScript Interview|Interview bank]]

> [!lesson-nav] JavaScript Interview · 5 of 17
> [[JavaScript Interview - Objects and Prototypes|← Previous]] · [[_JavaScript Interview|Interview map]] · [[JavaScript Interview - Collections and Iteration|Next → Collections and Iteration]]
